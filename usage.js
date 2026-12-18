export function clean(input) {
  const notes = [], seen = new Map()
  // Prefer canonical lowercase rows over case variants on a collision.
  const variant = r => Number(r.service !== r.service.trim().toLowerCase())
  for (const raw of [...input].sort((a,b)=>variant(a)-variant(b))) {
    const service = raw.service.trim().toLowerCase()
    const row = {...raw, service}
    const key = [row.date,service,row.region].join(' / ')
    const previous = seen.get(key)
    if (previous) {
      const same = Object.keys(row).every(k=>row[k]===previous[k])
      notes.push(key + (same ? ' — removed exact duplicate.' :
        ' — excluded conflicting '+raw.service+' record ('+raw.requests+' requests). Kept the first canonical row.'))
      continue
    }
    if (row.cost_usd < 0) {
      notes.push(key+' — excluded $'+row.cost_usd+' pending confirmation of a possible credit.')
      row.cost_usd = null
    }
    if (row.p95_ms == null) notes.push(key+' — latency unavailable.')
    seen.set(key,row)
  }
  const rows = [...seen.values()].sort((a,b)=>a.date.localeCompare(b.date))
  const days = []
  for(let d=Date.parse(rows[0].date); d<=Date.parse(rows.at(-1).date); d+=86400000)
    days.push(new Date(d).toISOString().slice(0,10))
  const services = [...new Set(rows.map(r=>r.service))].sort()
  for(const s of services) for(const day of days)
    if(!rows.some(r=>r.service===s && r.date===day))
      notes.push(day+' / '+s+' — missing day. No traffic inferred.')
  return {rows,services,days,notes:notes.sort()}
}
