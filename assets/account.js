'use strict';
function login(){accountPanel.open()}
const accountPanel=(()=>{
 const dialog=$('auth'),email=$('emailAddress'),code=$('emailCode'),send=$('sendCode');
 const forms=[$('identity'),$('signup')];
 let stage=0,request=null,ticket='',timer,busy=false;
 const emailValue=()=>email.value.trim().toLowerCase();
 function update(){
  if(request&&Date.now()>=request.expiry){
   if(request.email===emailValue()&&stage===0&&dialog.open)$('authError').textContent='验证码已过期，请重新获取';
   request=null
  }
  const active=request&&request.email===emailValue();
  const left=active?Math.max(0,Math.ceil((request.until-Date.now())/1000)):0;
  send.disabled=busy||left>0;
  send.textContent=left?left+' 秒后重发':active?'重新获取':'获取验证码';
  $('verifyCode').disabled=busy||!active;
  $('codeMessage').textContent=active?request.message:''
 }
 function lock(value){
  busy=value;
  dialog.querySelectorAll('input,button').forEach(el=>el.disabled=value);
  update()
 }
 function view(i){
  stage=i;
  forms.forEach((form,j)=>form.hidden=j!==i);
  $('authHeading').textContent=['邮箱登录 / 注册','完成注册'][i];
  $('authIntro').textContent=['验证邮箱后继续，新用户可获 3 次免费导出。','首次注册赠送 3 次导出，预览和调参免费。'][i];
  $('changeAuth').hidden=i===0;
  lock(false);
  if(dialog.open)forms[i].querySelector('input').focus()
 }
 function open(){
  view(0);dialog.showModal();timer=setInterval(update,1000);email.focus()
 }
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 dialog.addEventListener('close',()=>{
  clearInterval(timer);
  forms.forEach(f=>f.reset());
  $('verifiedAddress').textContent='';
  // Keep the challenge for accidental closes. Real codes stay in the inbox.
  ticket='';update()
 });
 $('changeAuth').onclick=()=>{
  ticket='';$('verifiedAddress').textContent='';
  $('signup').reset();
  view(0)
 };
 email.oninput=()=>{code.value='';$('authError').textContent='';update()};
 async function act(fn){
  if(busy)return;
  $('authError').textContent='';lock(true);
  try{await fn()}catch(e){$('authError').textContent=e instanceof TypeError?'连接失败，请稍后再试':e.message}
  finally{lock(false)}
 }
 send.onclick=async()=>{
  if(!email.reportValidity()||send.disabled)return;
  if(!$('agreement').checked){$('authError').textContent='请先阅读并同意资料使用说明';$('agreement').focus();return}
  const address=emailValue();
  await act(async()=>{
   send.textContent='发送中…';
   const result=await requestAccount('send-code',{email:address});
   code.value='';
   request={challenge:result.challenge,email:address,until:Date.now()+60000,expiry:Date.now()+300000,
    message:'验证码已发送，5 分钟内有效。请查收邮件。'}
  });
  if(request?.email===address){code.focus();code.select()}
 };
 email.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(send.disabled)code.focus();else send.click()}
 };
 function complete(account){
  request=null;
  refresh(account);dialog.close();toast('已登录，剩余 '+account.balance+' 次导出')
 }
 $('identity').onsubmit=e=>{
  e.preventDefault();
  if(!request||request.email!==emailValue())return;
  if(!$('agreement').checked){$('authError').textContent='请先确认资料使用说明';return}
  if(!/^\d{6}$/.test(code.value)){code.focus();$('authError').textContent='请填写 6 位邮箱验证码';return}
  act(async()=>{
   const result=await requestAccount('verify',{email:request.email,challenge:request.challenge,code:code.value});
   request=null;code.value='';
   if(!result.ticket)return complete(result);
   ticket=result.ticket;
   $('verifiedAddress').textContent=emailValue();
   view(1)
  })
 };
 $('signup').onsubmit=e=>{
  e.preventDefault();
  act(async()=>complete(await requestAccount('register',{ticket,wechat:$('signupWechat').value.trim()})))
 };
 return {open}
})();
$('account').onclick=()=>me.name?$('wallet').showModal():login();
$('wallet').addEventListener('close',()=>{
 $('profileInfo').textContent='';$('contactWechat').value=me.wechat||'';
 if($('redeemInfo'))$('redeemInfo').textContent='';
 if($('redeemCode'))$('redeemCode').value=''
});
$('profile').onsubmit=async e=>{
 e.preventDefault();
 const btn=e.target.querySelector('button'),info=$('profileInfo');
 if(btn.disabled)return;
 btn.disabled=true;
 try{
  await api('profile',{wechat:$('contactWechat').value.trim()});
  $('contactWechat').value=me.wechat;info.dataset.error='false';
  info.textContent=me.wechat?'微信号已保存':'微信号已清空'
 }catch(err){info.dataset.error='true';info.textContent=err.message}
 finally{btn.disabled=false}
};
if($('redeemForm'))$('redeemForm').onsubmit=async e=>{
 e.preventDefault();
 const btn=e.target.querySelector('button'),info=$('redeemInfo'),input=$('redeemCode');
 const code=input.value.trim().toUpperCase();
 if(!code){info.dataset.error='true';info.textContent='请先输入活动口令';input.focus();return}
 if(btn.disabled)return;
 btn.disabled=true;info.textContent='';
 try{
  const result=await requestAccount('redeem',{code});
  refresh(result);input.value='';info.dataset.error='false';
  info.textContent='兑换成功，已增加 '+(result.added||'')+' 次导出额度';
  toast('口令兑换成功，当前剩余 '+result.balance+' 次')
 }catch(err){info.dataset.error='true';info.textContent=err.message}
 finally{btn.disabled=false}
};
if($('copyWechat'))$('copyWechat').onclick=async()=>{
 const wx='Luckiness2026y';
 try{await navigator.clipboard.writeText(wx);toast('已复制微信号：'+wx)}
 catch{const a=document.createElement('textarea');a.value=wx;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();try{document.execCommand('copy');toast('已复制微信号：'+wx)}catch{toast('请手动添加微信：'+wx)}finally{a.remove()}}
};
