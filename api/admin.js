import {configured,equal,headers,body,sameOrigin,isAdmin,makeSession,cookie,redirect,getConfig,getToken,households,discover,grouped,volume,enable,disable,configure,random,redirectUri,safeError,escapeHtml as esc} from '../lib/core.js';
import {page} from '../lib/page.js';
const option=(value,label,selected=false)=>'<option value="'+esc(value)+'"'+(selected?' selected':'')+'>'+esc(label)+'</option>';
export default async function(req,res){
  headers(res);
  if(!configured())return page(res,'Setup pending','<p>Configure the required Production environment variables and private storage, then redeploy.</p>',503);
  try{
    if(req.method==='POST'){
      if(!sameOrigin(req))return res.status(403).end();
      const b=body(req);
      if('code' in b){
        if(!equal(b.code,process.env.SETUP_CODE))return page(res,'Access denied','<p>Check the setup code.</p><a href="/">Try again</a>',401);
        res.setHeader('Set-Cookie',cookie('dtc_admin',makeSession()));return redirect(res,'/api/admin');
      }
      if(!isAdmin(req))return res.status(401).end();
      if(b.action==='connect'){
        if((await getConfig())?.enabled)throw Error('disable-first');
        const state=random();res.setHeader('Set-Cookie',cookie('dtc_state',state,600));
        const q=new URLSearchParams({client_id:process.env.SONOS_CLIENT_ID,response_type:'code',scope:'playback-control-all',state,redirect_uri:redirectUri()});
        return redirect(res,'https://api.sonos.com/login/v3/oauth?'+q);
      }
      if(b.action==='configure')await configure({household:b.household,source:b.source,target:b.target},b.cap,b.offsetMode,b.offset);
      else if(b.action==='enable')await enable();
      else if(b.action==='disable')await disable();
      else if(b.action==='logout'){res.setHeader('Set-Cookie',cookie('dtc_admin','',0));return redirect(res,'/')}
      else return res.status(400).end();
      return redirect(res,'/api/admin');
    }
    if(req.method!=='GET')return res.status(405).end();
    if(!isAdmin(req))return redirect(res,'/');
    const t=await getToken(),c=await getConfig();
    let html='<p>Sonos account: '+(t?'Connected':'Not connected')+'</p>';
    if(!t)html+='<form method="post"><button name="action" value="connect">Authorize Sonos</button></form><p>Sonos requires its full playback-control scope; this app uses it to discover devices, subscribe, and adjust only the selected target volume and mute.</p>';
    else {
      const hs=await households();
      const household=hs.some(h=>h.id===req.query?.household)?req.query.household:hs.some(h=>h.id===c?.household)?c.household:hs[0]?.id;
      if(!household)return page(res,'No households found','<p>Check the authorized Sonos account.</p><form method="post"><button name="action" value="connect">Reconnect</button></form>');
      const g=await discover(household);const players=g.players||[];
      html+='<p>Volume sync: <strong>'+(c?.enabled?'Enabled':'Disabled')+'</strong></p>';
      if(c?.household===household&&players.some(p=>p.id===c.source)&&players.some(p=>p.id===c.target)){
        const [a,b]=await Promise.all([volume(c.source),volume(c.target)]);
        html+='<p>'+esc(players.find(p=>p.id===c.source)?.name)+': '+a.volume+'% · '+(a.muted?'muted':'unmuted')+'<br>'+esc(players.find(p=>p.id===c.target)?.name)+': '+b.volume+'% · '+(b.muted?'muted':'unmuted')+'</p><p>Grouped: '+(grouped(g,c)?'Yes':'No')+' · Offset: '+esc(c.offset)+' · Target ceiling: '+esc(c.cap)+'%</p>';
        if(!c.enabled&&grouped(g,c))html+='<form method="post"><button name="action" value="enable">Enable sync</button></form>';
      }
      if(c?.enabled){html+='<form method="post"><button name="action" value="disable">Disable sync</button></form>'}
      else {
        html+='<form method="get"><label>Household <select name="household">'+hs.map((h,i)=>option(h.id,h.name||'Household '+(i+1),h.id===household)).join('')+'</select></label><button>Show speakers</button></form>';
        if(players.length>=2){
          const choices=selected=>players.map(p=>option(p.id,p.name||'Unnamed speaker',p.id===selected)).join('');
          html+='<form method="post"><fieldset><legend>Choose two already-grouped speakers</legend><input type="hidden" name="household" value="'+esc(household)+'"><label>Source (remote-controlled speaker)<br><select name="source" required><option value="">Choose source</option>'+choices(c?.source)+'</select></label><label>Target (following speaker)<br><select name="target" required><option value="">Choose target</option>'+choices(c?.target)+'</select></label><label>Volume balance<br><select name="offsetMode"><option value="current">Preserve current difference</option><option value="equal">Match source level</option><option value="manual">Use manual offset</option></select></label><label>Manual offset (-100 to +100 points, used only if selected)<br><input type="number" name="offset" min="-100" max="100" value="'+esc(c?.offset??0)+'"></label><label>Target volume ceiling (1–100)<br><input type="number" name="cap" min="1" max="100" required value="'+esc(c?.cap??50)+'"></label><p><small>Choose comfortable levels before saving. No volume changes occur when saving; enable and test separately.</small></p><button name="action" value="configure">Save speaker selection</button></fieldset></form>';
        }else html+='<p>At least two independently controllable speakers are required.</p>';
        html+='<form method="post"><button name="action" value="connect">Reconnect Sonos account</button></form>';
      }
      html+='<p>Only the selected target volume and mute are adjusted, and only while both devices remain grouped. Any source volume change can trigger sync, including from the Sonos app. TV audio delay and automatic grouping are not controlled.</p><a href="/api/admin">Refresh status</a>';
    }
    html+='<form method="post"><button name="action" value="logout">Sign out of controls</button></form>';
    return page(res,'Double Trouble Cloud',html);
  }catch(e){safeError(e);return page(res,'Setup needs attention','<p>Confirm both speakers are online and grouped. For subscription failures, verify the callback URL is saved in the Sonos developer portal, then check your Vercel runtime logs.</p>'+ (isAdmin(req)?'<form method="post"><button name="action" value="disable">Emergency disable sync</button></form>':'') +'<a href="/api/admin">Return to controls</a>',502)}
}
