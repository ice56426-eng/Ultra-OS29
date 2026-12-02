// ULTRA Proxy — Netlify Function. Put this file at netlify/functions/proxy.js in your Netlify site.
// Use: https://YOUR-SITE.netlify.app/.netlify/functions/proxy?url=https://example.com
const PRIVATE=/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1)/i;
exports.handler=async(event)=>{
 const cors={'access-control-allow-origin':'*'};
 let target=(event.queryStringParameters||{}).url;
 if(!target)return{statusCode:200,headers:cors,body:'ULTRA Proxy online. Add ?url=https://site.com'};
 if(!/^https?:\/\//i.test(target))target='https://'+target;
 let u;try{u=new URL(target)}catch{return{statusCode:400,headers:cors,body:'Bad URL'}}
 if(PRIVATE.test(u.hostname))return{statusCode:403,headers:cors,body:'Blocked address'};
 try{
  const r=await fetch(u.href,{redirect:'follow',headers:{'user-agent':'Mozilla/5.0','accept':'*/*'}});
  const ct=r.headers.get('content-type')||'text/html';
  const base='/.netlify/functions/proxy?url=';
  const prox=x=>{try{return base+encodeURIComponent(new URL(x,r.url).href)}catch{return x}};
  if(ct.includes('text/html')){
   let t=await r.text();
   t=t.replace(/(<(?:a|link|form)\b[^>]*?\s(?:href|action)=)(["'])(?!#|javascript:|mailto:|data:)(.*?)\2/gi,(m,a,q,v)=>a+q+prox(v)+q)
      .replace(/(<(?:img|script|iframe|source)\b[^>]*?\ssrc=)(["'])(?!data:|blob:)(.*?)\2/gi,(m,a,q,v)=>a+q+prox(v)+q);
   return{statusCode:r.status,headers:{...cors,'content-type':ct},body:t};
  }
  const buf=Buffer.from(await r.arrayBuffer());
  return{statusCode:r.status,headers:{...cors,'content-type':ct},body:buf.toString('base64'),isBase64Encoded:true};
 }catch(e){return{statusCode:502,headers:cors,body:'Upstream error: '+e.message}}
};
