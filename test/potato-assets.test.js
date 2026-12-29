import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('compact potato uses every second vertex and stays below 500 KB with both maps',()=>{
  const read=name=>readFileSync(new URL('../public/'+name,import.meta.url))
  const full=read('tuber.bin')
  const compact=read('tuber-lite.bin')
  assert.equal(compact.length,129*193*6)
  const expected=Buffer.alloc(compact.length)
  for(let y=0;y<193;y++)for(let x=0;x<129;x++){
    const offset=(y*2*257+x*2)*6
    full.copy(expected,(y*129+x)*6,offset,offset+6)
  }
  assert.ok(expected.equals(compact))
  assert.ok(compact.length+read('skin-lite.webp').length+read('relief-lite.webp').length<500000)
})
