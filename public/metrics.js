export function summarize(rows) {
  const sum = k => rows.reduce((n,r)=>n+r[k],0)
  const requests = sum('requests'), errors = sum('errors')
  const costs = rows.filter(r=>r.cost_usd!=null)
  const latency = rows.map(r=>r.p95_ms).filter(Number.isFinite)
  return {
    requests: rows.length ? requests : null,
    errors: rows.length ? errors : null,
    rate: requests ? errors*100/requests : null,
    cost: costs.length ? costs.reduce((n,r)=>n+Math.round(r.cost_usd*100),0)/100 : null,
    charges: costs.length,
    peak: latency.length ? Math.max(...latency) : null
  }
}

// Compare adjacent equal windows. A missing day suppresses the comparison.
export function change(rows,days) {
  const n = Math.min(7,Math.floor(days.length/2))
  if (!n) return null
  const recent = days.slice(-n), prior = days.slice(-2*n,-n)
  if (![...prior,...recent].every(d=>rows.some(r=>r.date===d))) return null
  const rate = dates => summarize(rows.filter(r=>dates.includes(r.date))).rate
  const before = rate(prior), after = rate(recent)
  return before==null || after==null ? null : {n,before,after,delta:after-before}
}
