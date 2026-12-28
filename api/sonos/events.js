import {waitUntil} from '@vercel/functions';
import {configured,verifyEvent,sync,safeError} from '../../lib/core.js';
export default function(req,res){
  if(req.method!=='POST')return res.status(405).end();
  if(!configured()||!verifyEvent(req))return res.status(401).end();
  if(req.headers['x-sonos-namespace']==='playerVolume')waitUntil(sync(req.headers).catch(safeError));
  return res.status(200).end();
}
