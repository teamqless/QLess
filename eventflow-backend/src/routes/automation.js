const router = require('express').Router()
const db = require('../lib/supabase')
const { requireAuth } = require('../middleware/auth')
const { parseStatement } = require('../services/payments')

router.use(requireAuth)
router.post('/:id/reconcile', async (req, res) => {
  let credits
  try {
    if (typeof req.body.csv !== 'string' || req.body.csv.length > 3000000) throw Error()
    credits = parseStatement(req.body.csv)
  } catch {
    return res.status(400).json({ error: 'Use a CSV under 3 MB with UTR and Credit headers and at least one unique incoming payment.' })
  }
  try {
    const { data, error } = await db.rpc('reconcile_event', { eid: req.params.id, cid: req.club.clubId, credits })
    if (error) throw error
    res.json({ queued: data })
  } catch {
    res.status(409).json({ error: 'Could not reconcile. Check that the paid event is active and the database migration is installed.' })
  }
})

router.post('/:id/complete', async (req, res) => {
  let url
  try {
    url = new URL(req.body.link)
    if (url.protocol !== 'https:' || url.username || url.password) throw Error()
  } catch {
    return res.status(400).json({ error: 'Enter an HTTPS feedback form link.' })
  }
  try {
    const { data, error } = await db.rpc('finish_event', { eid: req.params.id, cid: req.club.clubId, link: url.href })
    if (error) throw error
    res.json({ queued: data })
  } catch {
    res.status(409).json({ error: 'Unable to finish event. Refresh and check event status.' })
  }
})
router.get('/:id/mail', async (req, res) => {
  try {
    const count = () => db.from('event_mail')
      .select('registration_id, registrations!inner(event_id,club_id)', { head: true, count: 'exact' })
      .eq('registrations.event_id', req.params.id).eq('registrations.club_id', req.club.clubId)
    const [passes, feedback, pending, failed] = await Promise.all([
      count().eq('kind','pass').not('sent_at','is',null),
      count().eq('kind','feedback').not('sent_at','is',null),
      count().is('sent_at',null),
      count().is('sent_at',null).gte('attempts',5).lte('available_at',new Date().toISOString()),
    ])
    if ([passes, feedback, pending, failed].some(x => x.error)) throw Error()
    res.json({ passes: passes.count, feedback: feedback.count, pending: pending.count - failed.count, failed: failed.count })
  } catch {
    res.status(500).json({ error: 'Mail status unavailable' })
  }
})

router.post('/:id/retry', async (req, res) => {
  try {
    const now = new Date().toISOString()
    const { data, error } = await db.from('event_mail').select('registration_id, registrations!inner(event_id,club_id)')
      .eq('registrations.event_id',req.params.id).eq('registrations.club_id',req.club.clubId)
      .is('sent_at',null).gte('attempts',5).lte('available_at',now).limit(100)
    if (error) throw error
    if (data.length) {
      const retry = await db.from('event_mail').update({ attempts: 0, available_at: now })
        .in('registration_id', data.map(row => row.registration_id))
        .is('sent_at',null).gte('attempts',5).lte('available_at',now)
      if (retry.error) throw retry.error
    }
    res.json({ queued: data.length })
  } catch {
    res.status(500).json({ error: 'Retry failed' })
  }
})
module.exports = router
