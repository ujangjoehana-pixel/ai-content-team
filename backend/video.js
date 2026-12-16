// Guarded Gemini Omni video routes for Cloudflare Workers.
// Requires Cloudflare Access + server-side billing approval before enabling.
function reply(body,status,headers){return Response.json(body,{status,headers:{...headers,"Cache-Control":"no-store"}})}
function b64url(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")}
function pemBytes(pem){const s=pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"");return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}

function decodePart(value){const s=value.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(s+"=".repeat((4-s.length%4)%4)),x=>x.charCodeAt(0))}
async function verifyAccess(request,env){
 const jwt=request.headers.get("Cf-Access-Jwt-Assertion");
 if(!jwt||!env.CF_ACCESS_ISSUER||!env.CF_ACCESS_AUD)return false;
 const parts=jwt.split(".");if(parts.length!==3)return false;
 let header,claims;try{header=JSON.parse(new TextDecoder().decode(decodePart(parts[0])));claims=JSON.parse(new TextDecoder().decode(decodePart(parts[1])))}catch{return false}
 if(header.alg!=="RS256"||!header.kid)return false;
 const issuer=String(env.CF_ACCESS_ISSUER).replace(/\/$/,"");
 if(claims.iss!==issuer||!Number.isFinite(claims.exp)||claims.exp<=Date.now()/1000)return false;
 if(claims.nbf&&claims.nbf>Date.now()/1000)return false;
 const aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(!aud.includes(env.CF_ACCESS_AUD))return false;
 const certs=await fetch(issuer+"/cdn-cgi/access/certs");
 if(!certs.ok)return false;
 const data=await certs.json().catch(()=>({}));
 const jwk=(data.keys||[]).find(k=>k.kid===header.kid);
 if(!jwk)return false;
 try{
  const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decodePart(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1]));
 }catch{return false}
}

async function token(env){
 const a=JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON||"{}");
 if(!a.client_email||!a.private_key)throw Error("GOOGLE_SERVICE_ACCOUNT_JSON belum lengkap");
 const now=Math.floor(Date.now()/1000),aud=a.token_uri||"https://oauth2.googleapis.com/token";
 const h=b64url(new TextEncoder().encode(JSON.stringify({alg:"RS256",typ:"JWT"})));
 const p=b64url(new TextEncoder().encode(JSON.stringify({iss:a.client_email,scope:"https://www.googleapis.com/auth/cloud-platform",aud,iat:now,exp:now+3600})));
 const unsigned=h+"."+p;
 const key=await crypto.subtle.importKey("pkcs8",pemBytes(a.private_key),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(unsigned));
 const assertion=unsigned+"."+b64url(sig);
 const r=await fetch(aud,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
 const d=await r.json().catch(()=>({}));
 if(!r.ok||!d.access_token)throw Error(d.error_description||d.error||"Google OAuth gagal");
 return d.access_token;
}
export async function handleGeminiVideo(request,env,headers){
 const path=new URL(request.url).pathname;
 const send=(d,s=200)=>reply(d,s,headers);
 if(env.VIDEO_API_ENABLED!=="true")return send({error:"Video API masih dikunci; belum ada render atau biaya.",code:"VIDEO_DISABLED"},503);
 if(env.CF_ACCESS_REQUIRED!=="true"||!(await verifyAccess(request,env)))return send({error:"Token Cloudflare Access tidak valid. Pastikan aplikasi Access, issuer, dan audience sudah dikonfigurasi.",code:"ACCESS_REQUIRED"},403);
 if(env.POINTS_LEDGER_READY!=="true"||env.RENDER_APPROVAL_READY!=="true")return send({error:"Render ditahan sampai ledger poin dan persetujuan biaya tersedia.",code:"BILLING_GUARD"},503);
 if(!env.GOOGLE_CLOUD_PROJECT||!env.GOOGLE_SERVICE_ACCOUNT_JSON)return send({error:"Konfigurasi Google Cloud belum lengkap."},503);
 let access;try{access=await token(env)}catch(e){return send({error:"Autentikasi Google Cloud gagal: "+e.message},502)}
 const base="https://aiplatform.googleapis.com/v1beta1/projects/"+encodeURIComponent(env.GOOGLE_CLOUD_PROJECT)+"/locations/global/interactions";
 if(path==="/video/start"&&request.method==="POST"){
  let b;try{b=await request.json()}catch{return send({error:"JSON tidak valid."},400)}
  const prompt=String(b.prompt||"").trim(),duration=Number(b.duration||8),resolution=String(b.resolution||"720p"),ratio=String(b.aspect_ratio||"9:16");
  if(!prompt||prompt.length>5000)return send({error:"Prompt wajib diisi (maksimum 5.000 karakter)."},400);
  if(!Number.isInteger(duration)||duration<3||duration>15)return send({error:"Durasi harus 3–15 detik."},400);
  if(!["360p","720p","1080p","4k"].includes(resolution))return send({error:"Resolusi tidak didukung."},400);
  if(!["9:16","16:9"].includes(ratio))return send({error:"Rasio tidak didukung."},400);
  if(b.reference_uri)return send({error:"Referensi file belum didukung oleh endpoint ini."},501);
  const payload={model:env.GEMINI_VIDEO_MODEL||"gemini-omni-1.2-flash",background:true,store:true,input:[{type:"text",text:prompt}],response_format:[{type:"video",delivery:"inline",aspect_ratio:ratio,resolution,duration:duration+"s"}],generation_config:{video_config:{task:"text_to_video"}}};
  const r=await fetch(base,{method:"POST",headers:{Authorization:"Bearer "+access,"Content-Type":"application/json"},body:JSON.stringify(payload)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)return send({error:"Google Video API menolak permintaan.",provider_status:r.status,detail:d.error?.message||d},502);
  return send({status:d.status||"submitted",interaction_id:d.id||d.interaction?.id||null,model:payload.model},202);
 }
 if(path==="/video/status"&&request.method==="GET"){
  const id=new URL(request.url).searchParams.get("id");
  if(!id||!/^[A-Za-z0-9_-]{5,200}$/.test(id))return send({error:"Interaction ID tidak valid."},400);
  const r=await fetch(base+"/"+encodeURIComponent(id),{headers:{Authorization:"Bearer "+access}});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)return send({error:"Gagal membaca status video.",provider_status:r.status,detail:d.error?.message||d},502);
  const video=(d.steps||[]).flatMap(x=>x.content||[]).find(x=>x.type==="video");
  return send({status:d.status||d.interaction?.status||"unknown",interaction_id:id,video_ready:!!video,video_mime_type:video?.mime_type||null,video_data:video?.data||null,video_uri:video?.uri||null});
 }
 return send({error:"Endpoint video tidak dikenal."},404);
}
