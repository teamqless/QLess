require('dotenv').config()
const express   = require('express')
const http      = require('http')
const cors      = require('cors')
const helmet    = require('helmet')
const rateLimit = require('express-rate-limit')
const supabase  = require('./lib/supabase')
const socketLib = require('./lib/socket')

const app    = express()
const server = http.createServer(app)

app.use(helmet())
app.use(cors({
  origin: [process.env.FRONTEND_URL || 'http://localhost:5173', /\.vercel\.app$/, 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

const globalLimiter = rateLimit({ windowMs: 15*60*1000, max: 300, message: { error: 'Too many requests' } })
const authLimiter   = rateLimit({ windowMs: 15*60*1000, max: 20,  message: { error: 'Too many login attempts' } })

app.use('/scanner/login', authLimiter)
app.use('/scanner', require('./routes/scanner'))
app.use(globalLimiter)

app.use('/auth',          authLimiter, require('./routes/auth'))
app.use('/admin',                      require('./routes/admin'))
app.use('/events',                     require('./routes/events'))
app.use('/registrations',              require('./routes/registrations'))
app.use('/automation', require('./routes/automation'))
app.use('/upload',                     require('./routes/upload'))
app.use('/dashboard',                  require('./routes/dashboard'))
app.use('/billing',                    require('./routes/billing'))
app.use('/sheets',                     require('./routes/sheets'))

app.get('/health', async (req, res) => {
  try {
    const { error } = await supabase.from('clubs').select('id').limit(1)
    return res.json({ status: 'ok', db: error ? 'error' : 'connected', ws: 'enabled', version: '3.0.0', service: 'EventFlow API' })
  } catch { return res.status(500).json({ status: 'error' }) }
})

app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.path} not found` }))
app.use((err, req, res, next) => { console.error('Unhandled:', err); res.status(500).json({ error: 'Something went wrong' }) })

const ensureStorageBucket = async () => {
  const BUCKET = 'eventflow-uploads'
  const { data: buckets } = await supabase.storage.listBuckets()
  if (!buckets?.some(b => b.name === 'payment-proofs')) {
    const { error } = await supabase.storage.createBucket('payment-proofs', {
      public: false, fileSizeLimit: 5242880, allowedMimeTypes: ['image/jpeg','image/png'],
    })
    if (error) console.warn('Private proof bucket:', error.message)
  }
  if (!buckets?.some(b => b.name === BUCKET)) {
    const { error } = await supabase.storage.createBucket(BUCKET, {
      public: true, fileSizeLimit: 5242880,
      allowedMimeTypes: ['image/jpeg','image/png','image/webp','image/gif','application/pdf'],
    })
    if (error) console.warn('Storage bucket warn:', error.message)
    else console.log('Storage bucket created')
  }
}

// Keep-alive function to prevent Render free-tier from sleeping
const startKeepAlive = (port) => {
  const url = process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`
  setInterval(() => {
    fetch(`${url}/health`)
      .then(res => console.log(`[Keep-Alive] Pinged ${url}/health - Status: ${res.status}`))
      .catch(err => console.error(`[Keep-Alive] Ping failed:`, err.message))
  }, 14 * 60 * 1000) // Ping every 14 minutes
}

const PORT = process.env.PORT || 5000
server.listen(PORT, async () => {
  console.log(`\n🚀 EventFlow API v3.0 on port ${PORT}`)
  socketLib.init(server)
  await ensureStorageBucket()
  require('./services/outbox').poll()
  startKeepAlive(PORT)
})

module.exports = { app, server }
