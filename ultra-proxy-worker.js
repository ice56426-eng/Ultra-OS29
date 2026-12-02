// ULTRA Proxy — Cloudflare Worker. Deploy at dash.cloudflare.com > Workers > Create > paste > Deploy.
// Use: https://YOUR-WORKER.workers.dev/?url=https://example.com
const BLOCK_HEADERS=['x-frame-options','content-security-policy','content-security-policy-report-only','content-encoding','content-length','set-cookie'];
const PRIVATE=/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1)/i;
const CORS={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*'};
export default{async fetch(req){
 if(req.method==='OPTIONS')return new Response(null,{headers:CORS});
 const self=new URL(req.url);let target=self.searchParams.get('url');
 if(!target)return new Response('ULTRA Proxy online. Add ?url=https://site.com',{headers:CORS});
 if(!/^https?:\/\//i.test(target))target='https://'+target;
 let u;try{u=new URL(target)}catch{return new Response('Bad URL',{status:400,headers:CORS})}
 if(PRIVATE.test(u.hostname))return new Response('Blocked address',{status:403,headers:CORS});
 const init={method:req.method,redirect:'follow',headers:{'user-agent':req.headers.get('user-agent')||'Mozilla/5.0','accept':req.headers.get('accept')||'*/*','accept-language':req.headers.get('accept-language')||'en'}};
 if(req.method==='POST')init.body=await req.arrayBuffer();
 let r;try{r=await fetch(u.href,init)}catch(e){return new Response('Upstream error: '+e.message,{status:502,headers:CORS})}
 const h=new Headers(r.headers);BLOCK_HEADERS.forEach(k=>h.delete(k));Object.entries(CORS).forEach(([k,v])=>h.set(k,v));
 const ct=h.get('content-type')||'';
 const prox=x=>{try{return self.origin+'/?url='+encodeURIComponent(new URL(x,r.url).href)}catch{return x}};
 if(ct.includes('text/html')){
  let t=await r.text();
  t=t.replace(/(<(?:a|link|form)\b[^>]*?\s(?:href|action)=)(["'])(?!#|javascript:|mailto:|data:)(.*?)\2/gi,(m,a,q,v)=>a+q+prox(v)+q)
     .replace(/(<(?:img|script|iframe|source|video|audio)\b[^>]*?\ssrc=)(["'])(?!data:|blob:)(.*?)\2/gi,(m,a,q,v)=>a+q+prox(v)+q);
  return new Response(t,{status:r.status,headers:h});
 }
 return new Response(r.body,{status:r.status,headers:h});
}};
