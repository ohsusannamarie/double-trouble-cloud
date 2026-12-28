import {headers} from './core.js';
export function page(res,title,content,status=200){
  headers(res);
  res.status(status).setHeader('Content-Type','text/html; charset=utf-8');
  res.end('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+title+'</title><style>body{background:#131725;color:#f4f4fa;font:16px system-ui;padding:24px}main{max-width:660px;margin:6vh auto}p{color:#c2c6d5;line-height:1.55}button,input,select{font:inherit;padding:11px;border-radius:8px;border:1px solid #657087;margin:6px 0;max-width:100%;box-sizing:border-box}input,select{background:#1e2638;color:#fff}button{background:#b7d9ff;color:#131725;cursor:pointer;font-weight:650}button:disabled{opacity:.55}a{color:#b7d9ff}label{display:block;margin-top:12px}form{margin:15px 0}fieldset{border:1px solid #657087;border-radius:9px;padding:16px}h1{font-size:32px}small{color:#c2c6d5}</style><main><h1>'+title+'</h1>'+content+'</main></html>');
}
