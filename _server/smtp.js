import {connect} from 'cloudflare:sockets';
import {message} from './template.js';
const encode=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s)));
function part(type,body){
 return ['Content-Type: text/'+type+'; charset=utf-8','Content-Transfer-Encoding: base64','',encode(body).match(/.{1,76}/g).join('\r\n')].join('\r\n')
}
export function envelope(from,to,code){
 const m=message(code),id=crypto.randomUUID();
 return ['From: ShengxinLab <'+from+'>','To: <'+to+'>','Date: '+new Date().toUTCString(),
  'Message-ID: <'+id+'@qq.com>','Subject: =?UTF-8?B?'+encode(m.subject)+'?=','MIME-Version: 1.0',
  'Content-Type: multipart/alternative; boundary="'+id+'"','','--'+id,part('plain',m.text),
  '--'+id,part('html',m.html),'--'+id+'--','.', ''].join('\r\n')
}
export async function mail(env,to,code){
 const {QQ_SENDER:from,QQ_SMTP_KEY:secret}=env;
 if(!/^[a-z0-9._+-]+@qq\.com$/i.test(from)||!secret||/[\r\n<>]/.test(to))throw Error('configuration');
 const socket=connect({hostname:'smtp.qq.com',port:465},{secureTransport:'on'});
 const writer=socket.writable.getWriter(),reader=socket.readable.getReader();
 const decoder=new TextDecoder(),encoder=new TextEncoder();
 let pending='';
 const timer=setTimeout(()=>socket.close().catch(()=>{}),17500);
 async function step(command,want){
  if(command!==null)await writer.write(encoder.encode(command+'\r\n'));
  while(true){
   while(!pending.includes('\n')){
    const chunk=await reader.read();
    if(chunk.done||pending.length>16384)throw Error('connection');
    pending+=decoder.decode(chunk.value,{stream:true});
   }
   const end=pending.indexOf('\n'),line=pending.slice(0,end);
   pending=pending.slice(end+1);
   if(+line.slice(0,3)!==want)throw Error('rejected');
   if(line[3]!=='-')break
  }
 }
 try{
  await step(null,220);await step('EHLO shengxinlab.com',250);
  await step('AUTH LOGIN',334);await step(encode(from),334);await step(encode(secret),235);
  await step('MAIL FROM:<'+from+'>',250);await step('RCPT TO:<'+to+'>',250);
  await step('DATA',354);
  await writer.write(encoder.encode(envelope(from,to,code)));
  await step(null,250);
  await writer.write(encoder.encode('QUIT\r\n')).catch(()=>{})
 }finally{
  clearTimeout(timer);reader.releaseLock();writer.releaseLock();socket.close().catch(()=>{})
 }
}
