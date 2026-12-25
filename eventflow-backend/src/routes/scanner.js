const express   = require('express')
const jwt       = require('jsonwebtoken')
const supabase  = require('../lib/supabase')
const { requireAuth, requireVolunteer } = require('../middleware/auth')
const socketLib = require('../lib/socket')

const router = express.Router()
const gateLimit = require('express-rate-limit')({
  windowMs: 60000, max: 120, keyGenerator: req => req.volunteer.volunteerId,
  message: { error: 'Volunteer scan limit reached' },
})

// ─── POST /scanner/volunteers — create ───────────────────────────────────────

router.post('/volunteers', requireAuth, async (req, res) => {
  try {
    const { name, access_code, event_id } = req.body

    if (!name || !access_code) {
      return res.status(400).json({ error: 'name and access_code are required' })
    }
    if (access_code.length < 4) {
      return res.status(400).json({ error: 'Access code must be at least 4 characters' })
    }

    if (event_id) {
      const { data } = await supabase.from('events').select('id').eq('id',event_id).eq('club_id',req.club.clubId).single()
      if (!data) return res.status(404).json({ error: 'Event not found' })
    }
    // Check uniqueness within this club only
    const { data: existing } = await supabase
      .from('volunteers')
      .select('id')
      .eq('club_id', req.club.clubId)
      .eq('access_code', access_code.toUpperCase())
      .maybeSingle()

    if (existing) {
      return res.status(409).json({ error: 'This access code is already in use by another volunteer' })
    }

    const { data: volunteer, error } = await supabase
      .from('volunteers')
      .insert({
        club_id:     req.club.clubId,
        event_id:    event_id || null,
        name,
        access_code: access_code.toUpperCase(),
        is_active:   true,
      })
      .select()
      .single()

    if (error) {
      console.error('Create volunteer error:', error)
      return res.status(500).json({ error: 'Failed to create volunteer' })
    }

    return res.status(201).json({ volunteer })
  } catch (err) {
    console.error('Create volunteer error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// ─── GET /scanner/volunteers ──────────────────────────────────────────────────

router.get('/volunteers', requireAuth, async (req, res) => {
  try {
    const { data: volunteers, error } = await supabase
      .from('volunteers')
      .select('id, name, access_code, event_id, is_active, created_at')
      .eq('club_id', req.club.clubId)
      .order('created_at', { ascending: false })

    if (error) return res.status(500).json({ error: 'Failed to fetch volunteers' })
    return res.json({ volunteers })
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// ─── PATCH /scanner/volunteers/:id — toggle active ───────────────────────────

router.patch('/volunteers/:id', requireAuth, async (req, res) => {
  try {
    const { is_active } = req.body
    const { data: volunteer, error } = await supabase
      .from('volunteers')
      .update({ is_active: Boolean(is_active) })
      .eq('id', req.params.id)
      .eq('club_id', req.club.clubId)
      .select('id, name, access_code, is_active')
      .single()

    if (error || !volunteer) return res.status(404).json({ error: 'Volunteer not found' })
    return res.json({ volunteer })
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// ─── DELETE /scanner/volunteers/:id ──────────────────────────────────────────

router.delete('/volunteers/:id', requireAuth, async (req, res) => {
  try {
    await supabase
      .from('volunteers')
      .delete()
      .eq('id', req.params.id)
      .eq('club_id', req.club.clubId)
    return res.json({ message: 'Volunteer removed' })
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// ─── POST /scanner/login ──────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { access_code, event_id } = req.body

    if (!access_code) {
      return res.status(400).json({ error: 'access_code is required' })
    }

    if (!event_id) return res.status(400).json({ error: 'Open the event scanner link' })
    const { data: event } = await supabase.from('events').select('id, title, club_id, theme_color')
      .eq('id',event_id).in('status',['published','closed']).single()
    if (!event) return res.status(403).json({ error: 'Event unavailable' })
    const { data: volunteer } = await supabase.from('volunteers').select('*, clubs(name)')
      .eq('club_id',event.club_id).eq('access_code',access_code.toUpperCase()).eq('is_active',true)
      .or('event_id.is.null,event_id.eq.' + event.id).single()
    if (!volunteer) return res.status(401).json({ error: 'Invalid access code' })

    const token = jwt.sign(
      {
        role:        'volunteer',
        volunteerId: volunteer.id,
        clubId:      volunteer.club_id,
        eventId:     event.id,
        name:        volunteer.name,
        iat:         Math.floor(Date.now() / 1000),  // unique per login
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    )

    return res.json({
      token,
      volunteer: { id: volunteer.id, name: volunteer.name },
      event:     event ? { id: event.id, title: event.title, theme_color: event.theme_color } : null,
      club:      { name: volunteer.clubs?.name || 'Your Club' },
    })
  } catch (err) {
    console.error('Volunteer login error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// ─── POST /scanner/scan ───────────────────────────────────────────────────────

router.post('/scan', requireVolunteer, gateLimit, async (req, res) => {
  try {
    const { token } = req.body
    if (!token) return res.status(400).json({ error: 'QR token is required' })

    const volunteerId = req.volunteer.volunteerId
    const clubId      = req.volunteer.clubId
    const volunteerEventId = req.volunteer.eventId  // may be null for club-wide

    // Decode QR token
    let decoded
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      const payload = { result: 'invalid', message: 'This QR code is not valid' }
      if (volunteerEventId) socketLib.broadcastScan(volunteerEventId, payload)
      return res.status(400).json(payload)
    }

    const { registrationId, eventId: qrEventId } = decoded

    // If volunteer is event-specific, ensure QR matches their event
    if (volunteerEventId && qrEventId !== volunteerEventId) {
      const payload = { result: 'invalid', message: 'This QR is for a different event' }
      socketLib.broadcastScan(volunteerEventId, payload)
      return res.status(403).json(payload)
    }

    if (decoded.type !== 'eventflow_qr' || !registrationId || !qrEventId || !volunteerEventId) {
      return res.status(400).json({ result: 'invalid', message: 'Invalid entry pass' })
    }
    const { data, error } = await supabase.rpc('admit_pass', {
      eid: qrEventId, cid: clubId, rid: registrationId, vid: volunteerId, pass: token,
    })
    if (error) throw error
    socketLib.broadcastScan(qrEventId, data)
    if (data.result !== 'success') return res.status(data.result === 'already_scanned' ? 409 : 403).json(data)
    res.json(data)
    const [scanned, approved] = await Promise.all([
      supabase.from('qr_codes').select('id', { count: 'exact', head: true }).eq('event_id', qrEventId).not('scanned_at','is',null),
      supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('event_id', qrEventId).eq('status','approved'),
    ])
    if (!scanned.error && !approved.error) socketLib.broadcastStats(qrEventId, { scanned_in: scanned.count, total_approved: approved.count })
  } catch (err) {
    console.error('Scan error:', err.message)
    if (res.headersSent) return
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// ─── GET /scanner/live/:eventId ───────────────────────────────────────────────

router.get('/live/:eventId', requireVolunteer, gateLimit, async (req, res) => {
  try {
    const eid = req.params.eventId

    if (req.volunteer.eventId !== eid) {
      return res.status(403).json({ error: 'Access denied for this event' })
    }

    const { data: active } = await supabase.from('volunteers').select('id').eq('id',req.volunteer.volunteerId).eq('is_active',true).single()
    if (!active) return res.status(403).json({ error: 'Volunteer inactive' })
    const { count: totalApproved } = await supabase
      .from('registrations').select('id', { count: 'exact', head: true })
      .eq('event_id', eid).eq('status', 'approved')

    const { count: scannedIn } = await supabase
      .from('qr_codes').select('id', { count: 'exact', head: true })
      .eq('event_id', eid).not('scanned_at', 'is', null)

    const { data: recent } = await supabase
      .from('scan_logs')
      .select('scanned_at, result, registrations(attendee_name, attendee_email)')
      .eq('event_id', eid)
      .eq('result', 'success')
      .order('scanned_at', { ascending: false })
      .limit(20)

    return res.json({
      stats: { total_approved: totalApproved, scanned_in: scannedIn, remaining: totalApproved - scannedIn },
      recent_entries: recent,
    })
  } catch (err) {
    console.error('Live dashboard error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// ─── GET /scanner/event-stats/:eventId ───────────────────────────────────────

router.get('/event-stats/:eventId', requireAuth, async (req, res) => {
  try {
    const { data: event } = await supabase.from('events').select('id, club_id').eq('id', req.params.eventId).eq('club_id', req.club.clubId).single()
    if (!event) return res.status(404).json({ error: 'Event not found' })

    const eid = req.params.eventId
    const [
      { count: total }, { count: approved }, { count: pending }, { count: scanned },
    ] = await Promise.all([
      supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('event_id', eid),
      supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('event_id', eid).eq('status', 'approved'),
      supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('event_id', eid).eq('status', 'pending'),
      supabase.from('qr_codes').select('id', { count: 'exact', head: true }).eq('event_id', eid).not('scanned_at', 'is', null),
    ])

    return res.json({ total, approved, pending, scanned, remaining: approved - scanned })
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' })
  }
})

module.exports = router
