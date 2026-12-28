import {headers,isAdmin,cookies,equal,exchange,households,redirectUri,cookie,redirect,saveConfig,safeError,configured} from '../../lib/core.js';
import {page} from '../../lib/page.js';
export default async function(req,res){
  headers(res);if(!configured()||req.method!=='GET')return res.status(405).end();
  const q=req.query||{};
  if(!isAdmin(req)||!equal(q.state,cookies(req).dtc_state)||typeof q.code!=='string')return page(res,'Authorization incomplete','<p>Return to setup and try again.</p><a href="/">Return</a>',400);
  res.setHeader('Set-Cookie',cookie('dtc_state','',0));
  try{await saveConfig({enabled:false});await exchange({grant_type:'authorization_code',code:q.code,redirect_uri:redirectUri()});await households();return redirect(res,'/api/admin')}
  catch(e){safeError(e);return page(res,'Connection could not be verified','<p>Check the Sonos authorization and your settings.</p><a href="/api/admin">Return to controls</a>',502)}
}
