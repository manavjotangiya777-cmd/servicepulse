import raw from './data/service-usage.json' with {type:'json'}
import {clean} from './usage.js'

const payload = JSON.stringify(clean(raw))

export default {
  fetch(request) {
    if (new URL(request.url).pathname !== '/api/usage')
      return new Response('Not found', {status:404})
    return new Response(payload, {headers:{'Content-Type':'application/json; charset=utf-8'}})
  }
}
