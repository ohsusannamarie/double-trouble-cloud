import crypto from 'node:crypto';
import {get,put} from '@vercel/blob';
import {equal,validVolume,validSelection,grouped,chooseChanges,authentic,relevantEvent,validOrigin} from './logic.js';
export {equal,grouped,validSelection,escapeHtml} from './logic.js';
const E=process.env;
export function base(){
  const u=new URL(E.APP_URL);
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('invalid-app-url');
  return u.origin;
}
export function configured(){
  try{base();return !!(E.SONOS_CLIENT_ID&&E.SONOS_CLIENT_SECRET&&E.SETUP_CODE?.length>=24&&E.CRON_SECRET?.length>=24&&(E.BLOB_STORE_ID||E.BLOB_READ_WRITE_TOKEN))}catch{return false}
}
export const redirectUri=()=>base()+'/api/oauth/callback';
const storageKey=()=>crypto.createHash('sha256').update('DTC encryption v1:'+E.SONOS_CLIENT_SECRET).digest();
const sign=s=>crypto.createHmac('sha256',E.SETUP_CODE).update(s).digest('base64url');
export const random=()=>crypto.randomBytes(32).toString('hex');
export function makeSession(){const s=(Date.now()+8*3600000)+'.'+random();return s+'.'+sign(s)}
export function cookies(req){return Object.fromEntries((req.headers.cookie||'').split(';').map(s=>s.trim().split('=')).filter(a=>a.length===2))}
export function isAdmin(req){const [t,n,s]=String(cookies(req).dtc_admin||'').split('.');return !!(Number(t)>Date.now()&&n&&equal(s,sign(t+'.'+n)))}
export const cookie=(name,val,max=28800)=>name+'='+val+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+max;
export function headers(res){res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex,nofollow');res.setHeader('Referrer-Policy','no-referrer')}
export function body(req){if(typeof req.body==='string')return Object.fromEntries(new URLSearchParams(req.body));return req.body||{}}
export function sameOrigin(req){return validOrigin(req.headers,base())}
export function redirect(res,path){res.status(303).setHeader('Location',path);res.end()}
export function safeError(e){console.error('Double Trouble:',e?.code||'REQUEST_FAILED',e?.status||'')}
async function read(name){
  const result=await get(name+'.enc',{access:'private',useCache:false});
  if(!result||result.statusCode===404)return null;
  if(result.statusCode!==200)throw Error('storage-read');
  const p=JSON.parse(await new Response(result.stream).text());
  const d=crypto.createDecipheriv('aes-256-gcm',storageKey(),Buffer.from(p.iv,'base64'));
  d.setAuthTag(Buffer.from(p.tag,'base64'));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(p.data,'base64')),d.final()]).toString());
}
async function write(name,obj){
  const iv=crypto.randomBytes(12), c=crypto.createCipheriv('aes-256-gcm',storageKey(),iv);
  const data=Buffer.concat([c.update(JSON.stringify(obj),'utf8'),c.final()]);
  return put(name+'.enc',JSON.stringify({iv:iv.toString('base64'),tag:c.getAuthTag().toString('base64'),data:data.toString('base64')}),{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType:'application/json',cacheControlMaxAge:0});
}
export const getConfig=()=>read('configuration-v1');
export const saveConfig=c=>write('configuration-v1',c);
export const getToken=()=>read('sonos-token-v1');
export async function exchange(params){
  const r=await fetch('https://api.sonos.com/login/v3/oauth/access',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=utf-8','Authorization':'Basic '+Buffer.from(E.SONOS_CLIENT_ID+':'+E.SONOS_CLIENT_SECRET).toString('base64')},body:new URLSearchParams(params),signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Object.assign(Error('token-exchange'),{status:r.status,code:'TOKEN_EXCHANGE_FAILED'});
  const t=await r.json();
  if(!t.access_token||!t.refresh_token)throw Error('token-missing');
  const token={access:t.access_token,refresh:t.refresh_token,expiry:Date.now()+Number(t.expires_in||86400)*1000};
  await write('sonos-token-v1',token);return token;
}
let refreshing;
async function token(){
  const t=await getToken();if(!t)throw Error('not-connected');
  if(t.expiry>Date.now()+120000)return t;
  if(!refreshing)refreshing=exchange({grant_type:'refresh_token',refresh_token:t.refresh}).finally(()=>{refreshing=null});
  return refreshing;
}
async function api(path,method='GET',data){
  let t=await token();
  const send=t=>fetch('https://api.ws.sonos.com/control/api/v1'+path,{method,headers:{Authorization:'Bearer '+t.access,'X-Sonos-Api-Key':E.SONOS_CLIENT_ID,'Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)}),signal:AbortSignal.timeout(7000)});
  let r=await send(t);
  if(r.status===401){t=await exchange({grant_type:'refresh_token',refresh_token:t.refresh});r=await send(t)}
  if(!r.ok){
    const error=await r.json().catch(()=>({}));
    const code=error.errorCode||error.globalError||error.code;
    throw Object.assign(Error('sonos-api'),{status:r.status,code:typeof code==='string'&&/^[A-Z_0-9]+$/.test(code)?code:'SONOS_API'});
  }
  const content=await r.text();return content?JSON.parse(content):{};
}
export async function households(){const r=await api('/households');return Array.isArray(r)?r:r.households||[]}
export async function discover(household){return api('/households/'+encodeURIComponent(household)+'/groups')}
export async function getSelection(household,source,target){
  const c={household,source,target};
  if(!validSelection(c)||!(await households()).some(h=>h.id===household))throw Error('invalid-selection');
  const g=await discover(household);
  if(!g.players?.some(p=>p.id===source)||!g.players?.some(p=>p.id===target))throw Error('invalid-players');
  return {c,g};
}
export async function volume(id){
  const v=await api('/players/'+encodeURIComponent(id)+'/playerVolume');
  if(!validVolume(v))throw Error('unexpected-volume');return v;
}
const subPath=c=>'/players/'+encodeURIComponent(c.source)+'/playerVolume:1/subscription';
export async function subscribe(c){await api(subPath(c),'POST')}
export async function configure(c,max,offsetMode,manualOffset){
  if((await getConfig())?.enabled)throw Error('disable-first');
  const {g}=await getSelection(c.household,c.source,c.target);
  if(!grouped(g,c))throw Error('group-first');
  const [a,b]=await Promise.all([volume(c.source),volume(c.target)]);
  if(a.fixed||b.fixed)throw Error('fixed-volume');
  const cap=Number(max),offset=offsetMode==='manual'?Number(manualOffset):offsetMode==='equal'?0:b.volume-a.volume;
  if(!Number.isInteger(cap)||cap<1||cap>100||!Number.isInteger(offset)||offset< -100||offset>100)throw Error('invalid-volume-settings');
  await saveConfig({...c,cap,offset,enabled:false});
}
export async function enable(){
  const c=await getConfig();
  if(!validSelection(c))throw Error('configure-first');
  const {g}=await getSelection(c.household,c.source,c.target);
  if(!grouped(g,c))throw Error('group-first');
  // Subscribe first; the initial event cannot change volume while disabled.
  await subscribe(c);
  await saveConfig({...c,enabled:true});
}
export async function disable(){
  const c=await getConfig();if(!c)return;
  await saveConfig({...c,enabled:false});
  if(validSelection(c)){try{await api(subPath(c),'DELETE')}catch(e){safeError(e)}}
}
export async function renew(){
  const c=await getConfig();if(c?.enabled&&validSelection(c))await subscribe(c);
}
export const verifyEvent=req=>authentic(req.headers,E.SONOS_CLIENT_ID,E.SONOS_CLIENT_SECRET);
export async function sync(eventHeaders){
  const c=await getConfig();if(!relevantEvent(eventHeaders,c))return;
  const g=await discover(c.household);if(!grouped(g,c))return;
  const [a,b]=await Promise.all([volume(c.source),volume(c.target)]);
  const changes=chooseChanges(a,b,c);if(!changes)return;
  // Recheck live source and configuration to avoid replaying stale values.
  const current=await volume(c.source);
  if(current.volume!==a.volume||current.muted!==a.muted)return;
  const latest=await getConfig();
  if(!latest?.enabled||latest.source!==c.source||latest.target!==c.target||latest.household!==c.household||latest.offset!==c.offset||latest.cap!==c.cap)return;
  // Recheck membership before writing, so intentional ungrouping is normally respected.
  if(!grouped(await discover(c.household),c))return;
  await api('/players/'+encodeURIComponent(c.target)+'/playerVolume','POST',changes);
  console.log('Double Trouble: volume mirrored');
}
