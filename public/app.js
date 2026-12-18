import {summarize,change} from './metrics.js'
const $ = id=>document.getElementById(id)
const service=$('service'), start=$('start'), end=$('end'), metric=$('metric')
const num = x=>x==null?'—':x.toLocaleString('en-US')
const fmt = (x,k)=>x==null?'—':k==='rate'?x.toFixed(2)+'%':k==='cost'?'$'+x.toLocaleString('en-US',{minimumFractionDigits:2}):num(x)
const date = d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
let data, groups

function selectService(s){
  service.value=s
  $('query').value=''
  render()
  window.scrollTo(0,0)
}

function table(){
  const q=$('query').value.trim().toLowerCase()
  const list=groups.filter(g=>(g.name+' '+g.region).includes(q))
  document.querySelector('tbody').innerHTML=list.map(g=>`
    <tr><td><button class="link" data-name="${g.name}">${g.name}</button></td>
    <td>${g.region}</td><td>${g.count}/${g.days}</td><td>${num(g.requests)}</td>
    <td>${num(g.errors)}</td><td>${fmt(g.rate,'rate')}</td>
    <td>${g.peak==null?'—':g.peak+' ms'}</td><td>${fmt(g.cost,'cost')}</td></tr>`).join('') ||
    '<tr><td colspan="8">No matching services. Clear the search to see all rows.</td></tr>'
}

function insight(){
  const worst=groups.filter(g=>g.trend).sort((a,b)=>b.trend.delta-a.trend.delta)[0]
  const t=worst?.trend
  const warn=t && t.delta>=0.5
  $('alert').className=warn?'':'quiet'
  $('alert').innerHTML=warn ?
    `<b>Investigate ${worst.name}</b><span>Error rate rose from ${fmt(t.before,'rate')} to ${fmt(t.after,'rate')} in the last ${t.n} days vs. the previous ${t.n}.</span>
    ${service.value?'':`<button data-name="${worst.name}">View service →</button>`}` :
    t ? `No error rate rose by 0.5 percentage points or more across complete ${t.n}-day windows.` :
    'Trend unavailable. Select at least two days with complete traffic data.'
}

function chart(series,key,mini=false){
  const vals=series.map(d=>d[key])
  const max=Math.max(0,...vals)*1.12 || 1
  const w=mini?110:Math.max(300,$('plot').clientWidth), h=mini?38:184
  const left=mini?3:60, right=w-(mini?3:23)
  const x=i=>vals.length===1?w/2:left+i*(right-left)/(vals.length-1)
  const y=v=>5+h*(1-v/max)
  const color=key==='rate'?'#6758c8':key==='cost'?'#3177c0':'#008679'
  let svg=`<svg viewBox="0 0 ${w} ${h+(mini?9:34)}" aria-hidden="true" font-size="11" fill="#607680">`
  if(!mini){
    for(let i=0;i<=4;i++){
      const v=max*i/4
      const label=key==='rate'?fmt(v,key):(key==='cost'?'$':'')+v.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:1})
      svg+=`<path d="M${left} ${y(v)}H${right}" stroke="#e4ecee"/><text x="${left-10}" y="${y(v)+4}" text-anchor="end">${label}</text>`
    }
  }
  let points=[]
  vals.forEach((v,i)=>{
    if(v!=null) points.push([x(i),y(v)])
    if(points.length && vals[i+1]==null){
      const line=points.join(' ')
      if(!mini) svg+=`<polygon points="${points[0][0]},${h+5} ${line} ${x(i)},${h+5}" fill="${color}" opacity=".08"/>`
      svg+=`<polyline points="${line}" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" fill="none"/><circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${color}"/>`
      points=[]
    }
  })
  if(!mini){
    const ticks=Math.min(vals.length,Math.floor((right-left)/62)+1)
    for(let i=0;i<ticks;i++){
      const j=Math.round(i*(vals.length-1)/Math.max(1,ticks-1))
      svg+=`<text text-anchor="middle" x="${x(j)}" y="${h+27}">${date(series[j].date)}</text>`
    }
    const step=(right-left)/Math.max(1,vals.length-1)
    vals.forEach((v,i)=>{
      svg+=`<rect data-index="${i}" x="${x(i)-step/2}" width="${step}" height="${h+8}" fill="transparent"><title>${date(series[i].date)} · ${fmt(v,key)}</title></rect>`
    })
  }
  return svg+'</svg>'
}

function render(){
  const days=data.days.filter(d=>d>=start.value && d<=end.value)
  const names=data.services.filter(s=>!service.value||service.value===s)
  const rows=data.rows.filter(r=>days.includes(r.date)&&names.includes(r.service))
  $('message').textContent=!days.length||!start.validity.valid||!end.validity.valid?'Choose a valid date range within the dataset.':
    !rows.length?'No records for this selection. Try a wider date range.':''
  $('dashboard').hidden=!!$('message').textContent
  if($('dashboard').hidden)return
  const total=summarize(rows)
  const series=days.map(date=>({date,...summarize(rows.filter(r=>r.date===date))}))
  groups=names.map(name=>{
    const set=rows.filter(r=>r.service===name)
    return {name,region:set[0]?.region||'—',days:days.length,count:set.length,trend:change(set,days),...summarize(set)}
  }).sort((a,b)=>b.errors-a.errors)
  insight()
  const expected=days.length*names.length
  const cards=[
    ['requests','Total requests',rows.length+' of '+expected+' service days reported'],
    ['rate','Error rate',num(total.errors)+' failed requests'],
    ['cost','Recorded cost',total.charges+' of '+expected+' charges included']
  ]
  $('cards').innerHTML=cards.map(([k,title,note])=>`<article>${title}<strong>${fmt(total[k],k)}</strong><small>${note}</small>${chart(series,k,true)}</article>`).join('')
  const key=metric.value
  $('plot').innerHTML=chart(series,key)
  function detail(i){
    const point=series[i]
    $('detail').textContent=date(point.date)+' · '+metric.selectedOptions[0].text+' '+fmt(point[key],key)+' · '+point.charges+'/'+names.length+' costs reported · '+rows.filter(r=>r.date===point.date).length+'/'+names.length+' services reported'
  }
  detail(series.length-1)
  $('plot').onpointerover=e=>{if(e.target.hasAttribute('data-index'))detail(+e.target.dataset.index)}
  const single=names.length===1
  $('rankTitle').textContent=single?'Days with most errors':'Errors by service'
  const ranks=single?[...series].filter(d=>d.errors!=null).sort((a,b)=>b.errors-a.errors).slice(0,8):groups
  $('ranking').innerHTML=ranks.map(g=>`<div class="bar">${single?'<span>'+date(g.date)+'</span>':'<button class="link" data-name="'+g.name+'">'+g.name+'</button>'}<i><em style="width:${100*g.errors/(ranks[0].errors||1)}%"></em></i>${num(g.errors)}</div>`).join('')
  table()
}

try{
  const response=await fetch('/api/usage')
  if(!response.ok) throw Error(response.status)
  data=await response.json()
  for(const name of data.services) service.add(new Option(name,name))
  for(const field of [start,end]){
    field.min=data.days[0]
    field.max=data.days.at(-1)
    field.required=true
    field.onchange=render
  }
  $('quality').textContent='Data notes ('+data.notes.length+')'
  for(const note of data.notes){
    const li=document.createElement('li')
    li.textContent=note
    document.querySelector('ul').append(li)
  }
  $('quality').onclick=()=>document.querySelector('dialog').showModal()
  document.onclick=e=>{if(e.target.dataset.name)selectService(e.target.dataset.name)}
  $('query').oninput=table
  service.onchange=()=>selectService(service.value)
  metric.onchange=render
  $('reset').onclick=()=>{
    start.value=start.min
    end.value=end.max
    metric.value='rate'
    selectService('')
  }
  $('reset').click()
  window.addEventListener('resize',render)
}catch(error){
  console.error(error)
  $('message').textContent='Unable to load usage. Check the server and reload.'
}
