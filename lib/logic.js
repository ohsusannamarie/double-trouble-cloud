import crypto from 'node:crypto';

export function equal(a,b) {
  if(typeof a !== 'string' || typeof b !== 'string') return false;
  const x=Buffer.from(a), y=Buffer.from(b);
  return x.length>0 && x.length===y.length && crypto.timingSafeEqual(x,y);
}
export function validVolume(x) {
  return Number.isInteger(x?.volume) && x.volume>=0 && x.volume<=100 && typeof x.muted==='boolean';
}
export function validSelection(c) {
  return typeof c?.household==='string' && !!c.household &&
    typeof c.source==='string' && !!c.source && typeof c.target==='string' &&
    !!c.target && c.source!==c.target;
}
export function grouped(g,c) {
  return validSelection(c) && !!g?.groups?.some(x=>Array.isArray(x.playerIds) &&
    x.playerIds.includes(c.source) && x.playerIds.includes(c.target));
}
export function chooseChanges(source,target,config) {
  if(!config?.enabled || !validVolume(source) || !validVolume(target) || target.fixed ||
    !Number.isInteger(config.offset) || config.offset< -100 || config.offset>100 ||
    !Number.isInteger(config.cap) || config.cap<1 || config.cap>100) return null;
  const volume=source.volume===0 ? 0 : Math.min(config.cap,Math.max(0,source.volume+config.offset));
  const changes={};
  if(target.volume!==volume) changes.volume=volume;
  if(target.muted!==source.muted) changes.muted=source.muted;
  return Object.keys(changes).length ? changes : null;
}
export function authentic(headers,key,secret) {
  if(!key||!secret) return false;
  const names=['x-sonos-event-seq-id','x-sonos-namespace','x-sonos-type','x-sonos-target-type','x-sonos-target-value'];
  const vals=names.map(n=>headers[n]);
  if(vals.some(v=>typeof v!=='string'||!v))return false;
  const expected=crypto.createHash('sha256').update(vals.join('')+key+secret).digest('base64url');
  return equal(expected,headers['x-sonos-event-signature']);
}
export function relevantEvent(headers,config) {
  return !!config?.enabled && validSelection(config) &&
    headers['x-sonos-namespace']==='playerVolume' &&
    headers['x-sonos-type']==='playerVolume' &&
    headers['x-sonos-target-type']==='playerId' &&
    headers['x-sonos-target-value']===config.source &&
    headers['x-sonos-household-id']===config.household;
}
export function escapeHtml(s='') {
  return String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
export function validOrigin(headers,base) {
  return headers.origin===base ||
    ((!headers.origin||headers.origin==='null') && headers['sec-fetch-site']==='same-origin');
}
