import { PasswordInput } from './PasswordInput.jsx';
import { useState } from 'react';
import { digestPreviewPassword, PASSWORD_RESET_LOGIN_KEY, PREVIEW_ACCOUNTS_KEY, previewAccountForEmail } from './demoAuthentication.js';
import { memberUrl, signOut } from './memberAccess.js';

const previewKey = 'gpma-preview-password-reset';

function readPreviewRequest() {
  try {
    const token = new URLSearchParams(location.search).get('previewToken');
    const request = JSON.parse(sessionStorage.getItem(previewKey) || 'null');
    return request && token === request.token && Date.now() < request.expiresAt ? request : null;
  } catch {
    return null;
  }
}

export function PasswordRecovery({ view, returnTo, member, onResult }) {
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(null);
  const [saving, setSaving] = useState(false);
  // Keep the form mounted until navigation finishes, even after consuming its token.
  const [resetRequest] = useState(() => view === 'reset' ? readPreviewRequest() : null);
  const changing = view === 'change-password';

  function submit(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email').trim();
    try {
      const accounts = JSON.parse(sessionStorage.getItem(PREVIEW_ACCOUNTS_KEY) || '{}');
      const name = previewAccountForEmail(accounts, email, member?.name);
      const request = { email, name, token: crypto.randomUUID(), expiresAt: Date.now() + 30 * 60 * 1000 };
      sessionStorage.setItem(previewKey, JSON.stringify(request));
      setSent(request);
      onResult({ message: '重置申请已提交（演示）' });
      setMessage('');
    } catch {
      setMessage('无法创建演示链接，请检查浏览器存储设置。');
    }
  }

  async function savePreviewPassword(event) {
    event.preventDefault();
    if (saving) return;
    const request = readPreviewRequest();
    if (!request) return setMessage('链接无效或已过期，请重新申请。');
    const form = new FormData(event.currentTarget);
    const password = form.get('password');
    if (password.length < 8 || !/[a-z]/i.test(password) || !/\d/.test(password)) {
      return setMessage('密码至少 8 位，且包含字母和数字。');
    }
    if (password !== form.get('confirm')) return setMessage('两次输入的密码不一致。');
    if (!request.name) return setMessage('此链接无法重置密码，请核对注册邮箱后重新申请。');
    setSaving(true);
    setMessage('');
    try {
      const hash = await digestPreviewPassword(password);
      if (readPreviewRequest()?.token !== request.token) {
        setMessage('链接无效或已过期，请重新申请。');
        setSaving(false);
        return;
      }
      const accounts = JSON.parse(sessionStorage.getItem(PREVIEW_ACCOUNTS_KEY) || '{}');
      const existing = Object.hasOwn(accounts, request.name) ? accounts[request.name] : {};
      sessionStorage.setItem(PREVIEW_ACCOUNTS_KEY, JSON.stringify({
        ...accounts, [request.name]: { ...existing, hash },
      }));
      sessionStorage.removeItem(previewKey);
      sessionStorage.setItem(PASSWORD_RESET_LOGIN_KEY, request.name);
      signOut();
      location.replace(memberUrl('login', returnTo));
    } catch {
      setMessage('密码保存失败，请检查浏览器设置后重试。');
      setSaving(false);
    }
  }

  if (view === 'reset') {
    if (!resetRequest) return <div className="member-auth-form">
      <p role="status">重置链接无效、已过期或已使用。</p>
      <a href={memberUrl('forgot', returnTo)}>重新申请重置链接</a>
    </div>;
    return <form className="member-auth-form gpma-password-recovery" onSubmit={savePreviewPassword}>
      <p>重置链接 30 分钟内有效，仅可使用一次。</p>
      <div className="gpma-login-tip">正在演示为 <strong>{resetRequest.email}</strong> 设置新密码。</div>
      <label>新密码<PasswordInput name="password" aria-label="新密码" required autoComplete="new-password" maxLength={64} placeholder="至少 8 位，含字母和数字" /></label>
      <label>确认新密码<PasswordInput name="confirm" aria-label="确认新密码" required autoComplete="new-password" maxLength={64} placeholder="再次输入新密码" /></label>
      <div className="gpma-password-recovery-actions"><button className="member-primary" type="submit" disabled={saving}>保存新密码</button><span>保存后请使用新密码登录。</span></div>
      {message && <p className="member-form-error" role="alert">{message}</p>}
    </form>;
  }

  if (changing && !member) return <a className="member-primary" href={memberUrl('login')}>会员登录</a>;

  return <form className="member-auth-form gpma-password-recovery" onSubmit={submit}>
    <p>输入注册邮箱，系统将发送密码重置邮件。<strong>重置链接 30 分钟内有效，仅可使用一次。</strong></p>
    {sent && <div className="gpma-login-tip" role="status">
      <strong>重置申请已提交（演示）</strong>
      <p>注册邮箱为 {sent.email}。当前预览站未接入邮件服务，可通过下方入口体验重置页面。</p>
      <a className="member-secondary" href={memberUrl('reset', returnTo) + '&previewToken=' + encodeURIComponent(sent.token)}>打开演示重置链接</a>
    </div>}
    <label>注册邮箱
      <input name="email" type="email" required autoComplete="email" placeholder="请输入注册邮箱"
        defaultValue={changing ? member.profile?.loginEmail || member.profile?.email || '' : ''}
        onChange={() => setMessage('')} />
    </label>
    <div className="gpma-password-recovery-actions">
      <button className="member-primary" type="submit">发送重置邮件</button>
      <span>收不到邮件？请先检查垃圾邮件，或联系协会秘书处 020-38895993。</span>
    </div>
    {message && <p className="member-form-error" role="status">{message}</p>}
    <div className="gpma-login-tip">请优先通过注册邮箱自助重置密码。邮箱不可用或账号异常时，可联系协会秘书处处理。</div>
    <a href={memberUrl(changing ? 'center' : 'login', returnTo)}>{changing ? '返回会员资料' : '返回会员登录'}</a>
  </form>;
}
