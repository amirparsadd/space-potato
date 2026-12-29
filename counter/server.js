import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'

const eventId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export function createCounter(file, origin) {
  const db = new DatabaseSync(file)
  // Append-only. Duplicate delivery of the same completion never adds a row.
  db.exec('CREATE TABLE IF NOT EXISTS completions (id INTEGER PRIMARY KEY, event TEXT UNIQUE NOT NULL)')
  if (!db.prepare('PRAGMA table_info(completions)').all().some(col => col.name === 'amount')) {
    db.exec('ALTER TABLE completions ADD COLUMN amount INTEGER NOT NULL DEFAULT 1')
  }
  const add = db.prepare('INSERT INTO completions(event,amount) VALUES (?,?) ON CONFLICT(event) DO NOTHING')
  const total = db.prepare('SELECT coalesce(sum(amount),0) AS count FROM completions')
  const server = createServer(async (req,res) => {
    res.setHeader('Access-Control-Allow-Origin',origin)
    res.setHeader('Cache-Control','no-store')
    function fail(code) { res.writeHead(code).end() }
    if (req.url !== '/count') return fail(404)
    if (req.method !== 'GET' && req.method !== 'POST') return fail(405)
    try {
      if (req.method === 'POST') {
        if (req.headers.origin !== origin) return fail(403)
        let body = ''
        for await (const chunk of req) {
          if (body.length + chunk.length > 39) return fail(413)
          body += chunk
        }
        const [id,amount = '1',extra] = body.split(',')
        if (!eventId.test(id) || extra !== undefined || !/^(?:[1-9]|1[0-9]|2[0-4])$/.test(amount)) return fail(400)
        add.run(id,Number(amount))
      }
      res.writeHead(200,{'Content-Type':'application/json'})
      res.end(JSON.stringify(total.get()))
    } catch (error) {
      console.error(error)
      if (!res.headersSent) fail(500)
      else res.destroy()
    }
  })
  server.on('close',() => db.close())
  return server
}

if (import.meta.main) {
  const origin = process.env.SITE_ORIGIN || 'https://amirparsadd.github.io'
  const server = createCounter(process.env.COUNTER_DB || 'potatoes.sqlite',origin)
  server.listen(Number(process.env.PORT || 8787),process.env.HOST || '127.0.0.1')
}
