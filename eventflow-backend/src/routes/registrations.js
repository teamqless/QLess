const express   = require('express')
const supabase  = require('../lib/supabase')
const { requireAuth } = require('../middleware/auth')
const { sendQREmail } = require('../services/email')
const { generateQRCode } = require('../services/qr')
const socketLib = require('../lib/socket')

const { reference, readReceipt } = require('../services/payments')
const router = express.Router()

router.post('/submit/:slug', async (req, res) => {
  try {
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('*, clubs(name, logo_url, smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from_name, smtp_from_email)')
      .eq('slug', req.params.slug).eq('status', 'published').single()
    if (eventError || !event) return res.status(404).json({ error: 'Event not found' })
    if (event.registration_type !== 'native') return res.status(400).json({ error: 'Use the linked registration form' })
    if (event.registration_deadline && new Date(event.registration_deadline) < new Date()) return res.status(410).json({ error: 'Registration deadline has passed' })
    if (event.capacity) {
      const { count } = await supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('event_id', event.id).eq('status', 'approved')
      if (count >= event.capacity) return res.status(410).json({ error: 'This event is fully booked' })
    }
    const { form_data, payment_screenshot_url } = req.body
    if (!form_data || typeof form_data !== 'object') return res.status(400).json({ error: 'form_data is required' })
    const missingFields = event.form_fields.filter(f => f.required && !form_data[f.id]).map(f => f.label)
    if (missingFields.length > 0) return res.status(400).json({ error: 'Missing required fields', missing: missingFields })
    const emailField = event.form_fields.find(f => f.type === 'email')
    const attendee_email = String(form_data.attendee_email || form_data.email || form_data[emailField?.id] || '').trim().toLowerCase()
    if (!require('zod').z.string().email().safeParse(attendee_email).success) return res.status(400).json({ error: 'A valid email is required for your pass' })
    const attendee_name  = form_data['attendee_name']  || form_data['name']  || Object.values(form_data)[0]
    if (attendee_email) {
      const { data: dup } = await supabase.from('registrations').select('id').eq('event_id', event.id).eq('attendee_email', attendee_email).single()
      if (dup) return res.status(409).json({ error: 'This email is already registered for this event' })
    }
    if (event.entry_fee > 0 && !payment_screenshot_url) return res.status(400).json({ error: `This event requires a payment of Rs.${event.entry_fee}. Please upload your payment screenshot.` })
    let payment_ref = null, proof_matches = null
    if (event.entry_fee > 0) {
      payment_ref = reference(req.body.payment_ref)
      if (!payment_ref || typeof payment_screenshot_url !== 'string' || !/^[a-f0-9-]{36}\.(jpg|png)$/.test(payment_screenshot_url)) {
        return res.status(400).json({ error: 'Provide a valid transaction ID and uploaded screenshot' })
      }
      const { data: proof } = await supabase.storage.from('payment-proofs').download(payment_screenshot_url)
      if (!proof) return res.status(400).json({ error: 'Please upload the screenshot again' })
      proof_matches = await readReceipt(Buffer.from(await proof.arrayBuffer()), payment_ref, event.entry_fee)
    }
    const payment_status = event.entry_fee === 0 ? 'free' : 'pending'
    const { data: registration, error: regError } = await supabase.from('registrations').insert({
      event_id: event.id, club_id: event.club_id, form_data,
      attendee_name: attendee_name || 'Unknown', attendee_email: attendee_email || null,
      payment_screenshot_url: payment_ref ? payment_screenshot_url : null, payment_ref, proof_matches, payment_status,
      status: payment_ref ? 'pending' : 'approved', approved_at: payment_ref ? null : new Date().toISOString(),
    }).select().single()
    if (regError) { console.error('Registration insert error:', regError); return res.status(500).json({ error: 'Failed to submit registration' }) }
    socketLib.broadcastNewRegistration(event.id, { id: registration.id, attendee_name: registration.attendee_name, attendee_email: registration.attendee_email, status: registration.status, payment_status: registration.payment_status, created_at: registration.created_at })
    if (event.entry_fee === 0) {
      return res.status(201).json({ message: 'Registration successful! Your QR code will be emailed shortly.', registration_id: registration.id, auto_approved: true })
    }
    return res.status(201).json({ message: 'Registration submitted! The club will review your payment and send your QR code.', registration_id: registration.id, auto_approved: false })
  } catch (err) { console.error('Submit error:', err); return res.status(500).json({ error: 'Internal server error' }) }
})

router.get('/:eventId', requireAuth, async (req, res) => {
  try {
    const { data: event } = await supabase.from('events').select('id').eq('id', req.params.eventId).eq('club_id', req.club.clubId).single()
    if (!event) return res.status(404).json({ error: 'Event not found' })
    const { status, search } = req.query
    let query = supabase.from('registrations').select('id, attendee_name, attendee_email, form_data, payment_ref, review_note, payment_screenshot_url, payment_status, status, approved_at, rejection_reason, created_at, qr_codes(id, scanned_at, email_sent)').eq('event_id', req.params.eventId).order('created_at', { ascending: false })
    if (status) query = query.eq('status', status)
    if (search) query = query.or(`attendee_name.ilike.%${search}%,attendee_email.ilike.%${search}%`)
    const { data: registrations, error } = await query
    if (error) return res.status(500).json({ error: 'Failed to fetch registrations' })
    for (const reg of registrations) {
      if (!Array.isArray(reg.qr_codes)) reg.qr_codes = reg.qr_codes ? [reg.qr_codes] : []
    }
    const proofs = registrations.filter(r => r.payment_screenshot_url && !r.payment_screenshot_url.startsWith('https://'))
    if (proofs.length) {
      const { data } = await supabase.storage.from('payment-proofs').createSignedUrls(proofs.map(r => r.payment_screenshot_url), 3600)
      const urls = new Map(data?.map(row => [row.path, row.signedUrl]))
      for (const reg of proofs) reg.payment_screenshot_url = urls.get(reg.payment_screenshot_url) || null
    }
    return res.json({ registrations })
  } catch (err) { return res.status(500).json({ error: 'Internal server error' }) }
})

router.post('/:id/approve', requireAuth, async (req, res) => {
  try {
    const { data: reg, error } = await supabase.from('registrations').select('*, events(*, clubs(*))').eq('id', req.params.id).eq('club_id', req.club.clubId).single()
    if (error || !reg) return res.status(404).json({ error: 'Registration not found' })
    if (reg.events.status === 'completed') return res.status(409).json({ error: 'Event already completed' })
    if (reg.status === 'approved') return res.status(400).json({ error: 'Already approved' })
    const { data: approved, error: updateError } = await supabase.from('registrations')
      .update({ status: 'approved', payment_status: reg.events.entry_fee > 0 ? 'paid' : 'free',
        approved_at: new Date().toISOString(), review_note: 'Manually approved' })
      .eq('id', reg.id).eq('status', 'pending').select('id').single()
    if (!approved || updateError) return res.status(409).json({ error: 'Already processed or transaction already used' })
    if (reg.events.registration_type === 'native') {
      return res.json({ message: 'Approved. QR email queued.', registration_id: reg.id })
    }
    const event = reg.events
    const { data: existingQR } = await supabase.from('qr_codes').select('*').eq('registration_id', reg.id).single()
    let qrCode = existingQR
    if (!qrCode) {
      try {
        qrCode = await generateQRCode(reg.id, event.id)
      } catch (qrErr) {
        console.error('QR generation failed:', qrErr)
        return res.status(500).json({ error: 'Registration approved but QR generation failed. Try resending QR.' })
      }
    }
    try {
      await sendQREmail({ registration: reg, event, qrCode })
    } catch (emailErr) {
      console.error('QR email failed:', emailErr.message)
      // Don't fail the approval — QR was generated, admin can resend
      return res.json({
        message: 'Registration approved and QR generated, but email delivery failed. Use "Resend QR" to retry.',
        registration_id: reg.id,
        email_error: emailErr.message,
      })
    }
    return res.json({ message: 'Registration approved and QR code sent', registration_id: reg.id })
  } catch (err) { console.error('Approve error:', err); return res.status(500).json({ error: 'Failed to approve registration' }) }
})

router.post('/:id/reject', requireAuth, async (req, res) => {
  try {
    const { reason } = req.body
    const { data: reg } = await supabase.from('registrations').select('id, club_id, status').eq('id', req.params.id).eq('club_id', req.club.clubId).single()
    if (!reg) return res.status(404).json({ error: 'Registration not found' })
    if (reg.status === 'approved') return res.status(400).json({ error: 'Cannot reject an approved registration' })
    const { data: rejected } = await supabase.from('registrations').update({ status: 'rejected', rejection_reason: reason || 'Payment not verified' }).eq('id', reg.id).eq('status','pending').select('id').single()
    if (!rejected) return res.status(409).json({ error: 'Registration already processed' })
    return res.json({ message: 'Registration rejected' })
  } catch (err) { return res.status(500).json({ error: 'Internal server error' }) }
})

router.post('/:id/resend-qr', requireAuth, async (req, res) => {
  try {
    const { data: reg } = await supabase.from('registrations').select('*, events(*, clubs(*))').eq('id', req.params.id).eq('club_id', req.club.clubId).single()
    if (!reg) return res.status(404).json({ error: 'Registration not found' })
    if (reg.status !== 'approved') return res.status(400).json({ error: 'Registration must be approved first' })
    const { data: qrCode } = await supabase.from('qr_codes').select('*').eq('registration_id', reg.id).single()
    if (!qrCode) return res.status(404).json({ error: 'QR code not found' })
    await sendQREmail({ registration: reg, event: reg.events, qrCode })
    return res.json({ message: 'QR code resent successfully' })
  } catch (err) { return res.status(500).json({ error: 'Internal server error' }) }
})

module.exports = router
