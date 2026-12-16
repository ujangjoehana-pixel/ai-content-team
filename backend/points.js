// Read-only daily points foundation. No purchase, charge, or render is performed here.
function json(body,status=200,headers={}) {
  return Response.json(body,{status,headers:{...headers,"Cache-Control":"no-store"}});
}
function decodePart(value) {
  const s=value.replace(/-/g,"+").replace(/_/g,"/");
  return Uint8Array.from(atob(s+"=".repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
}
async function accessClaims(request,env) {
  const jwt=request.headers.get("Cf-Access-Jwt-Assertion");
  if(!jwt||!env.CF_ACCESS_ISSUER||!env.CF_ACCESS_AUD) return null;
  const parts=jwt.split(".");
  if(parts.length!==3) return null;
  let header,claims;
  try {
    header=JSON.parse(new TextDecoder().decode(decodePart(parts[0])));
    claims=JSON.parse(new TextDecoder().decode(decodePart(parts[1])));
  } catch { return null; }
  const issuer=String(env.CF_ACCESS_ISSUER).replace(/\/$/,"");
  const now=Date.now()/1000;
  const aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
  if(header.alg!=="RS256"||!header.kid||claims.iss!==issuer||
     !Number.isFinite(claims.exp)||claims.exp<=now||
     (claims.nbf&&claims.nbf>now)||!aud.includes(env.CF_ACCESS_AUD)||
     typeof claims.sub!=="string"||!claims.sub) return null;
  try {
    const response=await fetch(issuer+"/cdn-cgi/access/certs");
    if(!response.ok) return null;
    const data=await response.json();
    const jwk=(data.keys||[]).find(k=>k.kid===header.kid);
    if(!jwk) return null;
    const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    const valid=await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decodePart(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1]));
    return valid?claims:null;
  } catch { return null; }
}
function jakartaDate() {
  return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
}
export async function handlePoints(request,env,headers) {
  const send=(body,status=200)=>json(body,status,headers);
  if(request.method!=="GET"||new URL(request.url).pathname!=="/points/balance")
    return send({error:"Endpoint poin hanya menyediakan GET /points/balance."},404);
  if(env.CF_ACCESS_REQUIRED!=="true") return send({error:"Cloudflare Access belum diwajibkan."},503);
  const claims=await accessClaims(request,env);
  if(!claims) return send({error:"Autentikasi Cloudflare Access tidak valid."},403);
  if(!env.DB) return send({error:"D1 belum terhubung ke Worker dengan binding DB."},503);
  const allowance=Number(env.DAILY_POINTS_ALLOWANCE);
  if(!Number.isSafeInteger(allowance)||allowance<0)
    return send({error:"Atur DAILY_POINTS_ALLOWANCE sebagai bilangan bulat non-negatif sebelum fitur poin digunakan."},503);
  const userId="access:"+claims.sub;
  const date=jakartaDate();
  const email=typeof claims.email==="string"?claims.email.slice(0,320):null;
  try {
    await env.DB.prepare(
      "INSERT INTO app_users (id,access_subject,email) VALUES (?,?,?) ON CONFLICT(access_subject) DO UPDATE SET email=COALESCE(excluded.email,app_users.email)"
    ).bind(userId,claims.sub,email).run();
    const user=await env.DB.prepare("SELECT status FROM app_users WHERE id=?").bind(userId).first();
    if(!user||user.status!=="active") return send({error:"Akun tidak aktif."},403);
    const grantId="daily:"+userId+":"+date;
    const exists=await env.DB.prepare("SELECT 1 AS ok FROM daily_allowances WHERE user_id=? AND allowance_date=?").bind(userId,date).first();
    if(!exists) {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO daily_allowances (user_id,allowance_date,granted_points) VALUES (?,?,?) ON CONFLICT(user_id,allowance_date) DO NOTHING").bind(userId,date,allowance),
        env.DB.prepare("INSERT INTO point_ledger (id,user_id,delta,transaction_type,reference_id,description) SELECT ?,?,?, 'daily_grant', ?, ? WHERE changes()=1 AND ? > 0 ON CONFLICT(transaction_type,reference_id) DO NOTHING").bind(grantId,userId,allowance,grantId,"Jatah harian "+date,allowance)
      ]);
    }
    const daily=await env.DB.prepare("SELECT granted_points FROM daily_allowances WHERE user_id=? AND allowance_date=?").bind(userId,date).first();
    const sums=await env.DB.prepare("SELECT COALESCE(SUM(delta),0) AS ledger_balance FROM point_ledger WHERE user_id=?").bind(userId).first();
    const total=Number(sums?.ledger_balance||0);
    const granted=Number(daily?.granted_points||0);
    return send({
      status:"points_foundation_read_only",
      date_wib:date,
      daily_allowance:granted,
      ledger_balance:total,
      note:"Saldo ini belum dapat dipakai untuk render. Pembelian, reservasi, pemotongan, refund, dan persetujuan biaya belum diaktifkan."
    });
  } catch(error) {
    return send({error:"Gagal membaca saldo poin.",detail:String(error?.message||error)},500);
  }
}
