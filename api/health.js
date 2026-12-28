import {configured,headers} from '../lib/core.js';
export default function(req,res){headers(res);return res.status(configured()?200:503).json({configured:configured(),version:'0.1.0'})}
