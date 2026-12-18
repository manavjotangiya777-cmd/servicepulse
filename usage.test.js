import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clean} from './usage.js'
import worker from './worker.js'
test('Cloudflare API matches the local dataset',async()=>{
  const response=await worker.fetch(new Request('https://example.org/api/usage'))
  assert.deepEqual(await response.json(),clean(raw))
})
import {summarize,change} from './public/metrics.js'

const raw = JSON.parse(readFileSync(new URL('data/service-usage.json',import.meta.url)))
const {rows,services,days,notes}=clean(raw)
test('duplicate and ambiguous variant do not inflate usage',()=>{
  assert.equal(rows.length,239)
  assert.equal(services.length,8)
  assert.equal(notes.length,6)
  assert.equal(summarize(rows).requests,44229319)
  assert.equal(summarize(rows).errors,167518)
  assert.equal(clean([...raw].reverse()).rows.find(r=>r.service==='payments-api'&&r.date==='2026-10-19').requests,95398)
})
test('missing p95 and disputed cost leave other fields intact',()=>{
  assert.equal(rows.filter(r=>r.p95_ms==null).length,2)
  const s=summarize(rows)
  assert.equal(s.charges,238)
  assert.equal(s.cost,16713.25)
  const record=rows.find(r=>r.cost_usd==null)
  assert.equal(record.requests,273809)
  assert.equal(summarize([record]).cost,null)
})
test('error rates use weighted counts and guard zero traffic',()=>{
  assert.equal(summarize([{requests:1,errors:1},{requests:99,errors:0}]).rate,1)
  assert.equal(summarize([{requests:0,errors:0}]).rate,null)
  assert.equal(summarize([]).requests,null)
})
test('search deteriorates while incomplete gateway comparison stays unknown',()=>{
  const t=change(rows.filter(r=>r.service==='search'),days)
  assert.equal(t.before.toFixed(2),'0.84')
  assert.equal(t.after.toFixed(2),'2.70')
  assert.equal(change(rows.filter(r=>r.service==='web-gateway'),days),null)
  assert.equal(change(rows,days.slice(0,1)),null)
})
