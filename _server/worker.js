import {DurableObject} from 'cloudflare:workers';
import {randomBytes,randomInt,createHash} from 'node:crypto';
import {mail} from './smtp.js';
const digest=s=>createHash('sha256').update(s).digest('hex');
const random=()=>randomBytes(32).toString('hex');
const enabled=env=>!!(env.QQ_SENDER&&env.QQ_SMTP_KEY);
const cookie=(token,ttl)=>'__Host-studio='+token+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+ttl;
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
const problem=(error,status=400)=>json({error},status);
const paths=new Set(['me','send-code','verify','register','profile','export','logout','delete']);
const isEmail=email=>email.length<=254&&email.split('@')[0].length<=64&&!email.includes('..')&&!email.startsWith('.')&&!email.includes('.@')&&/^[a-z0-9_+.'%-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(email);
export default {
 async fetch(req,env){
  const url=new URL(req.url);
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req);
  const path=url.pathname.slice(5);
  if(!paths.has(path))return problem('接口不存在',404);
  if(!['shengxinlab.com','www.shengxinlab.com'].includes(url.hostname)||url.protocol!=='https:')return problem('请访问 https://shengxinlab.com/plot',403);
  if(path==='me'?req.method!=='GET':(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json'))return problem('请求无效',403);
  if(path!=='me'&&(!req.headers.has('content-length')||+req.headers.get('content-length')>2048))return problem('请求过长',413);
  if(!enabled(env))return path==='me'?json({mailEnabled:false}):problem('邮箱服务暂不可用，请稍后再试',503);
  const headers=new Headers();
  headers.set('session',digest(req.headers.get('cookie')?.match(/(?:^|; *)__Host-studio=([a-f0-9]{64})(?:;|$)/)?.[1]||''));
  headers.set('client',digest(env.QQ_SMTP_KEY+':'+(req.headers.get('cf-connecting-ip')||'unknown')));
  try{
   const store=env.ACCOUNTS.get(env.ACCOUNTS.idFromName('studio-v1'));
   return await store.fetch('https://account/'+path,{method:req.method,headers,body:path==='me'?undefined:await req.text()})
  }catch{return problem('服务繁忙，请稍后重试',503)}
 }
};
export class Accounts extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);
  this.sql=ctx.storage.sql;
  this.sql.exec(`
   CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE,wechat TEXT);
   CREATE TABLE IF NOT EXISTS ledger(uid TEXT REFERENCES users(id) ON DELETE CASCADE,ref TEXT,delta INTEGER,ts INTEGER,PRIMARY KEY(uid,ref));
   CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY,uid TEXT REFERENCES users(id) ON DELETE CASCADE,expires INTEGER);
   CREATE TABLE IF NOT EXISTS proof(key TEXT PRIMARY KEY,hash TEXT,attempts INTEGER,expires INTEGER);
   CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,n INTEGER,expires INTEGER);
   CREATE INDEX IF NOT EXISTS sessionExpiry ON sessions(expires);
   CREATE INDEX IF NOT EXISTS proofExpiry ON proof(expires);
   CREATE INDEX IF NOT EXISTS limitExpiry ON limits(expires)`)
 }
 run(query,...values){return this.sql.exec(query,...values).toArray()}
 one(query,...values){return this.run(query,...values)[0]}
 hit(key,n,ms){
  const now=Date.now();
  const row=this.one('SELECT n,expires FROM limits WHERE key=?',key);
  if(row?.expires>now&&row.n>=n)return false;
  this.run('INSERT OR REPLACE INTO limits VALUES (?,?,?)',key,row?.expires>now?row.n+1:1,row?.expires>now?row.expires:now+ms);
  return true
 }
 snapshot(user,headers){
  const events=this.run('SELECT ref,delta,ts FROM ledger WHERE uid=? ORDER BY rowid DESC LIMIT 30',user.id);
  return json({name:user.email,email:user.email,wechat:user.wechat,mailEnabled:true,
   balance:this.one('SELECT coalesce(sum(delta),0) AS n FROM ledger WHERE uid=?',user.id).n,
   events:events.map(e=>({...e,kind:e.delta>0?'新用户体验':'导出图片'}))},200,headers)
 }
 session(user){
  const token=random();
  this.run('INSERT INTO sessions VALUES(?,?,?)',digest(token),user.id,Date.now()+86400000);
  return this.snapshot(user,{'set-cookie':cookie(token,86400)})
 }
 async alarm(){
  const now=Date.now();
  for(const t of ['proof','limits','sessions'])this.run('DELETE FROM '+t+' WHERE expires<=?',now);
  if(this.one('SELECT 1 FROM proof UNION ALL SELECT 1 FROM limits UNION ALL SELECT 1 FROM sessions LIMIT 1'))await this.ctx.storage.setAlarm(now+300000)
 }
 async fetch(req){
  const path=new URL(req.url).pathname.slice(1),key=req.headers.get('session'),client=req.headers.get('client');
  let d={};
  if(path!=='me'){
   try{d=await req.json()}catch{return problem('请检查输入')}
   if(!d||typeof d!=='object'||Array.isArray(d))return problem('请检查输入');
   if(await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(Date.now()+300000);
  }
  const now=Date.now(),user=this.one('SELECT users.* FROM sessions JOIN users ON users.id=sessions.uid WHERE key=? AND expires>?',key,now);
  if(path==='me')return user?this.snapshot(user):json({mailEnabled:true});
  const email=typeof d.email==='string'?d.email.trim().toLowerCase():'',wechat=typeof d.wechat==='string'?d.wechat.trim():'';
  if(['register','profile'].includes(path)&&!(/^[a-zA-Z0-9_-]{0,32}$/.test(wechat)))return problem('请检查微信号格式');
  if(['send-code','verify','register'].includes(path)){
   if(user)return problem('已登录，请刷新页面');
   if(path!=='register'&&!isEmail(email))return problem('请填写有效的邮箱地址');
   const id=digest('mail:'+email);
   if(path==='send-code'){
    if(!this.hit('try'+client,15,600000)||!this.hit('cool'+id,1,60000)||!this.hit('day'+id,10,86400000)||!this.hit('ip'+client,6,600000)||!this.hit('global',30,60000)||!this.hit('daily',300,86400000))return problem('请求过于频繁，请稍后重试',429);
    const code=String(randomInt(1000000)).padStart(6,'0'),challenge=random();
    try{await mail(this.env,email,code)}catch{return problem('邮件暂未发出，请稍后再试',503)}
    this.run('INSERT OR REPLACE INTO proof VALUES (?,?,5,?)',id,digest(challenge+code),Date.now()+300000);
    return json({challenge})
   }
   if(path==='verify'){
    if(!this.hit('verify'+client,30,600000))return problem('请稍后重试',429);
    const row=this.one('SELECT * FROM proof WHERE key=? AND expires>? AND attempts>0',id,now);
    if(!row||typeof d.code!=='string'||!/^\d{6}$/.test(d.code)||typeof d.challenge!=='string'||!/^\w{64}$/.test(d.challenge)||row.hash!==digest(d.challenge+d.code)){
     if(row)this.run('UPDATE proof SET attempts=attempts-1 WHERE key=?',id);
     return problem('验证码不正确或已失效')
    }
    this.run('DELETE FROM proof WHERE key=?',id);
    const existing=this.one('SELECT * FROM users WHERE email=?',email);
    if(existing)return this.session(existing);
    const ticket=random();
    this.run('INSERT INTO proof VALUES(?,?,1,?)',digest('grant:'+ticket),email,now+300000);
    return json({ticket})
   }
   const grant=digest('grant:'+String(d.ticket));
   const verified=this.one('SELECT hash FROM proof WHERE key=? AND expires>?',grant,now)?.hash;
   if(!verified)return problem('请重新验证邮箱');
   this.run('DELETE FROM proof WHERE key=?',grant);
   if(this.one('SELECT id FROM users WHERE email=?',verified))return problem('已注册，请重新登录');
   const idNew=random();
   this.run('INSERT INTO users VALUES(?,?,?)',idNew,verified,wechat);
   this.run('INSERT INTO ledger VALUES(?,?,3,?)',idNew,'welcome',now);
   return this.session({id:idNew,email:verified,wechat})
  }
  if(!user)return problem('请先登录',401);
  if(path==='logout'||path==='delete'){
   if(path==='delete')this.run('DELETE FROM users WHERE id=?',user.id);
   this.run('DELETE FROM sessions WHERE key=?',key);
   return json({mailEnabled:true},200,{'set-cookie':cookie('',0)})
  }
  if(path==='profile'){
   this.run('UPDATE users SET wechat=? WHERE id=?',wechat,user.id);
   return this.snapshot({...user,wechat})
  }
  if(path!=='export'||typeof d.ref!=='string'||!/^[a-f0-9-]{36}$/.test(d.ref))return problem('无效请求');
  if(!this.one('SELECT 1 FROM ledger WHERE uid=? AND ref=?',user.id,d.ref)){
   if(this.one('SELECT sum(delta) AS n FROM ledger WHERE uid=?',user.id).n<1)return problem('免费导出次数已用完');
   this.run('INSERT INTO ledger VALUES(?,?,-1,?)',user.id,d.ref,now)
  }
  return this.snapshot(user)
 }
}
