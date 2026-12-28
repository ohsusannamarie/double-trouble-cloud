import {configured,equal,renew,safeError} from '../lib/core.js';
export default async function(req,res){
  if(req.method!=='GET'||!configured()||!equal(req.headers.authorization,'Bearer '+process.env.CRON_SECRET))return res.status(401).end();
  try{await renew();return res.status(200).json({ok:true})}catch(e){safeError(e);return res.status(503).json({ok:false})}
}
