const db = require('../lib/supabase')
const { sendEmail, sendQREmail } = require('./email')
const { generateQRCode } = require('./qr')

async function deliver(job) {
  const { data: reg, error } = await db.from('registrations')
    .select('*, events(*, clubs(*)), qr_codes(*)').eq('id', job.registration_id).single()
  if (error || !reg.attendee_email || reg.status !== 'approved') throw Error('Registration unavailable')
  const event = reg.events
  const qr = Array.isArray(reg.qr_codes) ? reg.qr_codes[0] : reg.qr_codes
  if (job.kind === 'pass') {
    if (event.status === 'completed' && !qr?.email_sent) throw Error('Event has ended')
    if (!qr?.email_sent) {
      await sendQREmail({ registration: reg, event, qrCode: qr || await generateQRCode(reg.id, event.id) })
    }
  } else {
    if (!qr?.scanned_at || !event.feedback_url) throw Error('Feedback unavailable')
    const link = event.feedback_url.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    await sendEmail({
      club: event.clubs, to: reg.attendee_email, subject: 'How was ' + event.title + '?',
      html: '<p>Thanks for joining us! What did you enjoy, and what could we improve next time?</p><p><a href="' + link + '">Share your event feedback</a></p>',
    })
  }
  const result = await db.from('event_mail').update({ sent_at: new Date().toISOString() })
    .eq('registration_id', reg.id).eq('kind', job.kind)
  if (result.error) throw result.error
}

async function poll() {
  let delay = 15000
  try {
    const { data, error } = await db.rpc('claim_mail')
    if (error) throw error
    if (data.length) {
      delay = 600
      await deliver(data[0])
    }
  } catch (err) { console.warn('Event mail worker:', err.message) }
  setTimeout(poll, delay).unref()
}
module.exports = { poll, deliver }
