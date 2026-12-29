import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createCounter } from '../counter/server.js'

test('the public counter counts distinct completions across clients, including retries',async t => {
  const origin = 'https://example.org'
  const server = createCounter(':memory:',origin)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:'+server.address().port+'/count'
  const read = async () => (await fetch(url)).json()
  const post = (body,site = origin) => fetch(url,{method:'POST',headers:{origin:site},body})
  assert.deepEqual(await read(),{count:0})
  assert.equal((await post('10000')).status,400)
  assert.equal((await post(crypto.randomUUID(),'https://example.com')).status,403)
  const id = crypto.randomUUID()
  await Promise.all([post(id),post(id),post(crypto.randomUUID())])
  assert.deepEqual(await read(),{count:2})
  assert.equal((await post(crypto.randomUUID()+',25')).status,400)
  const batch = crypto.randomUUID()+',24'
  await post(batch)
  await post(batch)
  assert.deepEqual(await read(),{count:26})
})
