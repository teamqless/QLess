const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { PGlite } = require('@electric-sql/pglite')
const { parseStatement, matchesReceipt } = require('./src/services/payments')

test('credits preserve leading zeros, exclude debits and flag repeated references', () => {
  const credits = parseStatement('UTR,Credit,Debit\n012345678901,"1,000.50",\n12345678,,500\n87654321,500,\n87654321,500,')
  assert.equal(credits['012345678901'], 100050)
  assert.equal(credits['12345678'], null)
  assert.equal(credits['87654321'], null)
  assert.throws(() => parseStatement('UTR,Amount\n012345678901,100'))
})

test('receipt requires whole reference, matching amount and no failure flag', () => {
  const match = text => matchesReceipt(text,'123456789012',100)
  assert.ok(match('Paid INR 100.00\nUTR 123456789012'))
  for (const s of ['Failed INR 100 123456789012','INR 100 1234567890123','INR 1000 123456789012','123456789012']) assert.ok(!match(s))
})

test('database reconciliation, mail leases, entry logs, completion and feedback', async t => {
  const db = new PGlite()
  t.after(() => db.close())
  const sql = path => fs.readFileSync(__dirname + '/' + path,'utf8')
  await db.exec('create role anon; create role authenticated; create role service_role;')
  await db.exec(sql('schema.sql').replace(/CREATE EXTENSION.*;/i,'').replaceAll('uuid_generate_v4()', 'gen_random_uuid()'))
  await db.exec(sql('automation.sql'))
  const scalar = async (query, args=[]) => Object.values((await db.query(query,args)).rows[0])[0]
  const club = await scalar("insert into clubs(name,email,password_hash) values('Club','test@example.org','x') returning id")
  const event = await scalar("insert into events(club_id,title,status,entry_fee) values($1,'Test','published',100) returning id",[club])
  const vol = await scalar("insert into volunteers(club_id,event_id,name,access_code) values($1,$2,'Gate','1234') returning id",[club,event])
  for (const ref of ['11111111','22222222','33333333','44444444','44444444','55555555']) {
    await db.query('insert into registrations(event_id,club_id,payment_ref,proof_matches) values($1,$2,$3,$4)',[event,club,ref,ref !== '33333333'])
  }
  const reconcile = () => scalar('select reconcile_event($1,$2,$3)',[event,club,JSON.stringify({11111111:10000,22222222:1000,33333333:10000,44444444:10000,55555555:10000})])
  assert.equal(await reconcile(),2)
  assert.equal(await reconcile(),0)
  assert.equal(await scalar("select count(*)::int from registrations where status='pending' and review_note is not null"),4)
  assert.equal(await scalar("select count(*)::int from event_mail where kind='pass'"),2)
  const rid = await scalar('select registration_id from claim_mail()')
  assert.notEqual(await scalar('select registration_id from claim_mail()'),rid)
  assert.equal(await scalar('select count(*)::int from claim_mail()'),0)
  await db.query("insert into qr_codes(registration_id,event_id,token) values($1,$2,'pass')",[rid,event])
  const scan = pass => scalar('select admit_pass($1,$2,$3,$4,$5)',[event,club,rid,vol,pass])
  assert.equal((await scan('wrong')).result,'invalid')
  await db.exec('update volunteers set is_active=false')
  assert.equal((await scan('pass')).result,'invalid')
  await db.exec('update volunteers set is_active=true')
  const first = await scan('pass')
  assert.equal(first.result,'success')
  const second = await scan('pass')
  assert.equal(second.result,'already_scanned')
  assert.equal(first.scanned_at,second.scanned_at)
  assert.equal(await scalar("select count(*)::int from scan_logs where result='success'"),1)
  assert.equal(await scalar("select finish_event($1,$2,'https://example.org/form')",[event,club]),1)
  assert.equal(await scalar("select registration_id from event_mail where kind='feedback'"),rid)
  assert.equal((await scan('pass')).result,'invalid')
})

test('SMTP pass contains the saved token as a PNG, feedback has no pass', async t => {
  const mailer = require('nodemailer')
  const messages = []
  t.mock.method(mailer, 'createTransport', () => ({
    sendMail: async message => { messages.push(message); return { messageId: 'local' } },
  }))
  process.env.SUPABASE_URL = 'https://example.org'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy'
  process.env.JWT_SECRET = 'local-test'
  const db = require('./src/lib/supabase')
  let stored
  t.mock.method(db,'from', () => ({
    insert: row => ({ select: () => ({ single: async () => ({ data: stored = { id: 'qr', ...row } }) }) }),
    update: () => ({ eq: async () => ({ error: null }) }),
  }))
  const { sendQREmail, sendEmail } = require('./src/services/email')
  const club = { smtp_user: 'club@example.org', smtp_host: 'local', smtp_pass: 'test' }
  const qrCode = await require('./src/services/qr').generateQRCode('registration','event')
  const to = 'student@example.org'
  await sendQREmail({ registration: { id: 'registration', attendee_email: to }, event: { title: 'Test', clubs: club }, qrCode })
  assert.equal(require('jsonwebtoken').verify(stored.token,process.env.JWT_SECRET).registrationId, 'registration')
  assert.deepEqual(messages[0].attachments[0].content, await require('qrcode').toBuffer(stored.token,{width:512,margin:4}))
  await sendEmail({ club, to, subject: 'Test', html: 'Feedback' })
  assert.equal(messages[1].attachments, undefined)
})
