const { parse } = require('csv-parse/sync')
const { createWorker } = require('tesseract.js')
const { langPath } = require('@tesseract.js-data/eng')

function reference(value) {
  const ref = String(value ?? '').trim().toUpperCase()
  return /^[A-Z0-9]{8,35}$/.test(ref) && /\d/.test(ref) ? ref : null
}

function paise(value) {
  const amount = value.trim().replace(/^(?:₹|INR|Rs\.?)\s*/i, '')
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?$/.test(amount)) return null
  const [whole, fraction = ''] = amount.replaceAll(',', '').split('.')
  const n = Number(whole + fraction.padEnd(2, '0'))
  return Number.isSafeInteger(n) ? n : null
}

// Only dedicated incoming credit columns are accepted. Never infer direction from a balance.
function parseStatement(csv) {
  const [headers, ...rows] = parse(csv, { bom: true, trim: true, skip_empty_lines: true })
  const names = headers?.map(h => h.toLowerCase().replace(/[^a-z0-9]/g, '')) || []
  const index = options => {
    const matches = names.flatMap((name, i) => options.includes(name) ? [i] : [])
    if (matches.length !== 1) throw Error('Expected one reference and one credit column')
    return matches[0]
  }
  const id = index(['utr','transactionid','upitransactionid','referenceno','referencenumber','rrn'])
  const credit = index(['credit','creditamount','deposit','depositamount','creditinr','creditamountrs'])
  const credits = Object.create(null)
  for (const row of rows) {
    const ref = reference(row[id])
    if (!ref) continue
    const amount = paise(row[credit])
    credits[ref] = Object.hasOwn(credits, ref) || !amount ? null : amount
  }
  if (!Object.values(credits).some(Boolean)) throw Error('No unambiguous credits')
  return credits
}

function matchesReceipt(text, ref, fee) {
  if (!reference(ref) || /\b(failed|pending|refunded|reversed|processing)\b/i.test(text)) return false
  const ids = text.toUpperCase().match(/[A-Z0-9]+/g) || []
  const amounts = [...text.matchAll(/(?:₹|\bINR|\bRs\.?|\bamount\s*:?)\s*([\d,.]+)/gi)]
  return ids.includes(ref) && amounts.length > 0 && amounts.every(m => paise(m[1]) === fee * 100)
}

// Serialize CPU-heavy reads. Unreadable images stay available for manual review.
let tail = Promise.resolve()
let queued = 0
async function readReceipt(bytes, ref, fee) {
  if (queued >= 8) return false
  queued++
  const task = tail.then(async () => {
    const worker = await createWorker('eng', 1, { langPath, cacheMethod: 'none', errorHandler: () => {} })
    let timeout
    try {
      const { data } = await Promise.race([
        worker.recognize(bytes),
        new Promise((_, reject) => { timeout = setTimeout(() => reject(Error('OCR timed out')), 20000) }),
      ])
      return matchesReceipt(data.text, ref, fee)
    } finally {
      clearTimeout(timeout)
      await worker.terminate()
    }
  }).catch(() => false).finally(() => { queued-- })
  tail = task
  return task
}
module.exports = { reference, parseStatement, matchesReceipt, readReceipt }
