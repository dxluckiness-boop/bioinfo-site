import {Buffer} from 'node:buffer';
import {DurableObject} from 'cloudflare:workers';
import {randomBytes,randomInt,createHash} from 'node:crypto';
import {mail} from './smtp.js';
const digest=s=>createHash('sha256').update(s).digest('hex');
const random=()=>randomBytes(32).toString('hex');
const enabled=env=>!!(env.QQ_SENDER&&env.QQ_SMTP_KEY);
const cookie=(token,ttl)=>'__Host-studio='+token+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+ttl;
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
const problem=(error,status=400)=>json({error},status);
const paths=new Set(['me','send-code','verify','register','profile','export','redeem','logout','delete']);
const isEmail=email=>email.length<=254&&email.split('@')[0].length<=64&&!email.includes('..')&&!email.startsWith('.')&&!email.includes('.@')&&/^[a-z0-9_+.'%-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(email);
export default {
 async fetch(req,env){
  const url=new URL(req.url);
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req);
  const path=url.pathname.slice(5);
  if(path==='studio-admin'){
   if(url.origin!=='https://shengxinlab.com'||req.method!=='POST'||req.headers.has('origin')||
      !req.headers.has('content-length')||+req.headers.get('content-length')>2048)return problem('请求无效',403);
   const sig=req.headers.get('x-studio-signature')||'';
   if(!/^[a-f0-9]{128}$/.test(sig))return problem('需要管理授权',403);
   try{
    const raw=await req.text();
    const pub=await crypto.subtle.importKey('raw',Buffer.from('c295c6433f030a155e4b3ded039841ef3198e0d68582ae84a83587fb3e0280fb','hex'),'Ed25519',false,['verify']);
    if(!await crypto.subtle.verify('Ed25519',pub,Buffer.from(sig,'hex'),new TextEncoder().encode(raw)))return problem('管理签名无效',403);
    const {at}=JSON.parse(raw);
    if(!Number.isSafeInteger(at)||Math.abs(Date.now()-at)>60000)return problem('请同步电脑时间',403);
    return await env.ACCOUNTS.get(env.ACCOUNTS.idFromName('studio-v1')).fetch('https://account/studio-admin',{method:'POST',body:raw})
   }catch{return problem('管理服务异常，请刷新核对',503)}
  }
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
   CREATE TABLE IF NOT EXISTS activity(uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,login INTEGER);
   CREATE TABLE IF NOT EXISTS details(uid TEXT,ref TEXT,chart TEXT,reason TEXT,PRIMARY KEY(uid,ref),FOREIGN KEY(uid,ref) REFERENCES ledger(uid,ref) ON DELETE CASCADE);
   CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY,uid TEXT REFERENCES users(id) ON DELETE CASCADE,expires INTEGER);
   CREATE TABLE IF NOT EXISTS proof(key TEXT PRIMARY KEY,hash TEXT,attempts INTEGER,expires INTEGER);
   CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,n INTEGER,expires INTEGER);
   CREATE TABLE IF NOT EXISTS promos(code TEXT PRIMARY KEY,credits INTEGER,max_uses INTEGER,used INTEGER DEFAULT 0,expires INTEGER,note TEXT,active INTEGER DEFAULT 1,created INTEGER);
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
 snapshot(user,headers,extra={}){
  const events=this.run('SELECT ref,delta,ts FROM ledger WHERE uid=? ORDER BY rowid DESC LIMIT 30',user.id);
  return json({name:user.email,email:user.email,wechat:user.wechat,mailEnabled:true,...extra,
   balance:this.one('SELECT coalesce(sum(delta),0) AS n FROM ledger WHERE uid=?',user.id).n,
   events:events.map(e=>({...e,kind:e.ref.startsWith('admin:')?'管理员调整':e.ref.startsWith('promo:')?'口令兑换':e.delta>0?'新用户体验':'导出图片'}))},200,headers)
 }
 session(user){
  this.run('INSERT OR REPLACE INTO activity VALUES(?,?)',user.id,Date.now());
  const token=random();
  this.run('INSERT INTO sessions VALUES(?,?,?)',digest(token),user.id,Date.now()+86400000);
  return this.snapshot(user,{'set-cookie':cookie(token,86400)})
 }
 admin(d){
  const debit="l.delta<0 AND l.ref NOT LIKE 'admin:%'";
  if(d.op==='overview'){
   const now=Date.now(),day=86400000,today=Math.floor((now+28800000)/day)*day-28800000;
   const stats=this.one(`SELECT count(*) total,count(CASE WHEN w.ts>=? THEN 1 END) today,
    count(CASE WHEN a.login>=? OR EXISTS(SELECT 1 FROM ledger l WHERE l.uid=u.id AND ${debit} AND l.ts>=?) THEN 1 END) active
    FROM users u LEFT JOIN ledger w ON w.uid=u.id AND w.ref='welcome' LEFT JOIN activity a ON a.uid=u.id`,today,now-7*day,now-7*day);
   const charts=this.run(`SELECT coalesce(chart,'未记录') label,count(*) n FROM ledger l LEFT JOIN details USING(uid,ref)
    WHERE ${debit} GROUP BY label ORDER BY n DESC,label`);
   return json({stats,charts,now})
  }
  if(d.op==='customers'&&Number.isSafeInteger(d.cursor)){
   return json({rows:this.run(`WITH page AS (SELECT rowid AS cursor,* FROM users WHERE rowid>? ORDER BY rowid LIMIT 500)
    SELECT u.*,a.login,max(CASE WHEN l.ref='welcome' THEN ts END) registered,coalesce(sum(delta),0) balance,
    count(CASE WHEN ${debit} THEN 1 END) exports,max(CASE WHEN ${debit} THEN ts END) lastExport
    FROM page u LEFT JOIN ledger l ON u.id=l.uid LEFT JOIN activity a ON u.id=a.uid GROUP BY u.id ORDER BY cursor`,d.cursor)})
  }
  if(d.op==='promos'){
   return json({promos:this.run('SELECT code,credits,max_uses,used,expires,note,active,created FROM promos ORDER BY created DESC LIMIT 100')})
  }
  if(d.op==='promo-create'){
   const code=typeof d.code==='string'?d.code.trim().toUpperCase():'';
   const note=typeof d.note==='string'?d.note.trim().slice(0,60):'';
   if(!/^[A-Z0-9_-]{3,24}$/.test(code)||!Number.isInteger(d.credits)||d.credits<1||d.credits>500||
      !Number.isInteger(d.maxUses)||d.maxUses<1||d.maxUses>10000||!Number.isInteger(d.days)||d.days<0||d.days>365)return problem('请检查口令格式与参数范围');
   if(this.one('SELECT 1 FROM promos WHERE code=?',code))return problem('该口令已存在，请更换名称');
   const now=Date.now(),expires=d.days>0?now+d.days*86400000:0;
   this.run('INSERT INTO promos(code,credits,max_uses,used,expires,note,active,created) VALUES(?,?,?,0,?,?,1,?)',code,d.credits,d.maxUses,expires,note,now);
   return json({ok:true,code})
  }
  if(d.op==='promo-toggle'){
   const code=typeof d.code==='string'?d.code.trim().toUpperCase():'';
   if(!code||!this.one('SELECT 1 FROM promos WHERE code=?',code)||(d.active!==0&&d.active!==1))return problem('口令不存在或状态无效');
   this.run('UPDATE promos SET active=? WHERE code=?',d.active,code);
   return json({ok:true})
  }
  if(typeof d.uid!=='string'||!this.one('SELECT 1 FROM users WHERE id=?',d.uid))return problem('客户不存在，请刷新');
  if(d.op==='history'){
   return json({events:this.run(`SELECT l.rowid cursor,ts,delta,reason,
    CASE WHEN l.ref='welcome' THEN '注册赠送' WHEN l.ref LIKE 'admin:%' THEN '管理员调整' WHEN l.ref LIKE 'promo:%' THEN '口令兑换' ELSE '导出 · '||coalesce(chart,'未记录') END kind
    FROM ledger l LEFT JOIN details USING(uid,ref) WHERE l.uid=? AND l.rowid<? ORDER BY l.rowid DESC LIMIT 50`,d.uid,d.before??Number.MAX_SAFE_INTEGER)})
  }
  if(d.op!=='adjust'||typeof d.ref!=='string'||!/^[a-f0-9-]{36}$/.test(d.ref)||!Number.isInteger(d.delta)||!d.delta||Math.abs(d.delta)>10000||
    typeof d.reason!=='string'||!d.reason.trim()||d.reason.length>100)return problem('请输入调整原因和 ±1 至 10000 的整数');
  const ref='admin:'+d.ref;
  return this.ctx.storage.transactionSync(()=>{
   if(this.one('SELECT 1 FROM ledger WHERE uid=? AND ref=?',d.uid,ref))return json({duplicate:true});
   const balance=this.one('SELECT coalesce(sum(delta),0) n FROM ledger WHERE uid=?',d.uid).n;
   if(balance!==d.expected)return problem('额度已变动，请刷新后重试',409);
   if(balance+d.delta<0)return problem('剩余额度不能为负');
   this.run('INSERT INTO ledger VALUES(?,?,?,?)',d.uid,ref,d.delta,Date.now());
   this.run('INSERT INTO details(uid,ref,reason) VALUES(?,?,?)',d.uid,ref,d.reason.trim());
   return json({balance:balance+d.delta})
  })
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
   if(path==='studio-admin')return this.admin(d);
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
  if(path==='redeem'){
   if(!this.hit('rdm'+client,20,600000)||!this.hit('rdmu'+user.id,10,600000))return problem('尝试过于频繁，请稍后再试',429);
   const code=typeof d.code==='string'?d.code.trim().toUpperCase():'';
   if(!/^[A-Z0-9_-]{3,24}$/.test(code))return problem('请输入有效的活动口令');
   return this.ctx.storage.transactionSync(()=>{
    const promo=this.one('SELECT * FROM promos WHERE code=?',code);
    if(!promo||!promo.active)return problem('口令无效或已停用');
    if(promo.expires&&promo.expires<=now)return problem('该活动口令已过期');
    if(promo.used>=promo.max_uses)return problem('该活动口令已被领完');
    const ref='promo:'+code;
    if(this.one('SELECT 1 FROM ledger WHERE uid=? AND ref=?',user.id,ref))return problem('你已兑换过该口令');
    this.run('INSERT INTO ledger VALUES(?,?,?,?)',user.id,ref,promo.credits,now);
    this.run('INSERT INTO details(uid,ref,reason) VALUES(?,?,?)',user.id,ref,'口令兑换 · '+code);
    this.run('UPDATE promos SET used=used+1 WHERE code=?',code);
    return this.snapshot(user,{},{added:promo.credits})
   })
  }
  if(path!=='export'||typeof d.ref!=='string'||!/^[a-f0-9-]{36}$/.test(d.ref))return problem('无效请求');
  if(!this.one('SELECT 1 FROM ledger WHERE uid=? AND ref=?',user.id,d.ref)){
   if(this.one('SELECT sum(delta) AS n FROM ledger WHERE uid=?',user.id).n<1)return problem('免费导出次数已用完');
   this.run('INSERT INTO ledger VALUES(?,?,-1,?)',user.id,d.ref,now);
   if(['GO 分面气泡图', 'KEGG 气泡图', '富集柱状图', '差异火山图', '多集合韦恩图', '表达热图', 'GO 三合一柱图', 'GO 分面柱图', '富集棒棒糖图', 'KEGG 分类柱图', '基因概念网络', '富集网络图', '通路基因热图', '基因通路弦图', '基因通路桑基图', '对接热图', '多指标 ROC 曲线', '临床森林图', '分组表达箱线图'].includes(d.chart))this.run('INSERT INTO details(uid,ref,chart) VALUES(?,?,?)',user.id,d.ref,d.chart)
  }
  return this.snapshot(user)
 }
}
