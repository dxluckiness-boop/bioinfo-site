export function message(code){
 if(!/^\d{6}$/.test(code))throw Error('验证码格式错误');
 return {
  subject:'ShengxinLab 登录验证码',
  text:'你的 ShengxinLab 验证码是 '+code+'，5 分钟内有效，仅可使用一次。\n\n请勿向他人透露验证码。如果你没有发起登录或注册，请忽略此邮件。',
  html:`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ShengxinLab 登录验证码</title></head>
<body style="margin:0;background:#f2f6fc;color:#152a48;font:15px/1.7 Arial,'Microsoft YaHei',sans-serif">
<table width="100%" role="presentation" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:40px 14px">
<table width="100%" role="presentation" cellspacing="0" cellpadding="0" style="max-width:510px;background:white;border-radius:16px;border:1px solid #e0e9f5">
<tr><td style="padding:28px 28px 20px;border-bottom:1px solid #e9eff7"><b style="font-size:22px;letter-spacing:-1px">Shengxin<span style="color:#1765e5">Lab</span></b> &nbsp; <span style="font-size:13px;color:#526a87">科研作图工作台</span></td></tr>
<tr><td style="padding:26px 28px 30px">
<h1 style="margin:0 0 10px;font-size:21px">验证你的邮箱</h1>
请在登录或注册页面输入以下验证码。
<div style="padding:15px 0 15px 6px;letter-spacing:6px;border-radius:10px;margin:20px 0;background:#edf4ff;font:bold 32px/1.4 Consolas,monospace;letter-spacing:6px;text-align:center;color:#1257cd">${code}</div>
验证码在 <b>5 分钟</b>内有效，仅可使用一次。请勿转发或向他人透露。
<p style="margin:24px 0 0;color:#657992;font-size:13px">如果你没有发起请求，请忽略此邮件。</p></td></tr>
</table><div style="font-size:12px;margin-top:18px;color:#647993">ShengxinLab · 系统自动发送，请勿直接回复</div>
</td></tr></table></body></html>`
 }
}
