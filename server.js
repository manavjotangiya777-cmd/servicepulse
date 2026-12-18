import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {clean} from './usage.js'

const read = file => readFileSync(new URL(file, import.meta.url))
const data = clean(JSON.parse(read('data/service-usage.json')))
const routes = new Map([
  ['/api/usage',['application/json', JSON.stringify(data)]],
  ['/', ['text/html',read('public/index.html')]],
  ['/style.css',['text/css',read('public/style.css')]],
  ['/app.js',['text/javascript',read('public/app.js')]],
  ['/metrics.js',['text/javascript',read('public/metrics.js')]]
])
const port = process.env.PORT || 3000
createServer((req,res)=>{
  const route = routes.get(req.url.split('?')[0])
  if (!route) return res.writeHead(404).end('Not found')
  res.writeHead(200,{'Content-Type':route[0]+'; charset=utf-8'})
  res.end(route[1])
}).listen(port,process.env.HOST || '127.0.0.1',()=>console.log('ServicePulse at http://localhost:'+port))
