import { MemberProfile } from './MemberProfile.jsx';
import { LockSimple, X } from '@phosphor-icons/react';
import { PasswordRecovery } from './PasswordRecovery.jsx';
import { authenticatePreview, digestPreviewPassword, PASSWORD_RESET_LOGIN_KEY, PREVIEW_ACCOUNTS_KEY } from './demoAuthentication.js';
import { PasswordInput } from './PasswordInput.jsx';
import { publicFooter } from './publicFooter.js';
import { SiteBreadcrumb } from './SiteBreadcrumb.jsx';
import { RegistrationFields } from './RegistrationFields.jsx';
import { saveRegistrationProfile } from './registrationConfig.js';
import { registrationValidation, profileError } from './personalRegistration.js';
import { useEffect, useState } from 'react';
import { PublicSiteHeader } from './PublicSiteHeader.jsx';
import { SiteSidebar } from './SiteSidebar.jsx';
import { MemberApplicationTabs } from './MemberApplicationTabs.jsx';
import { memberNavigation } from './memberNavigation.js';
import { memberUrl, readMember, saveMember, signOut, safeReturn, PENDING_KEY } from './memberAccess.js';
import '../public/live-site/_next/static/chunks/14wuzaycbuy_m.css';
import '../public/live-site/_next/static/chunks/3gz2ulsj5zct1.css';
import '../public/live-site/_next/static/chunks/2scl0nq9je__z.css';
import './membership.css';

export function App() {
  const params = new URLSearchParams(location.search);
  const view = params.get('page').replace('member-', '');
  const returnTo = safeReturn(params.get('returnTo') || '/?page=application-catalog');
  const [member, setMember] = useState(readMember);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [resetAccount] = useState(() => view === 'login' ? sessionStorage.getItem(PASSWORD_RESET_LOGIN_KEY) : null);
  const [toast, setToast] = useState(() => resetAccount ? { message: '密码已重置，请用新密码登录' } : null);
  useEffect(() => {
    if (resetAccount) sessionStorage.removeItem(PASSWORD_RESET_LOGIN_KEY);
  }, [resetAccount]);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timeout);
  }, [toast]);
  function reportError(message) {
    setError(message);
    setToast({message, error: true});
  }
  const [invalidField,setInvalidField]=useState('');
  const [account, setAccount] = useState(() => view === 'login' ? resetAccount || 'member' : '');
  const [defaultPassword] = useState(() => {
    if (view !== 'login' || resetAccount) return '';
    try {
      const accounts = JSON.parse(sessionStorage.getItem(PREVIEW_ACCOUNTS_KEY) || '{}');
      return accounts.member?.hash ? '' : 'demo1234';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState(defaultPassword);
  const [confirm, setConfirm] = useState('');
  const [unit, setUnit] = useState('');
  const identity='personal';
  const [profile, setProfile] = useState(() => readMember()?.profile || {});
  const [profileMessage,setProfileMessage]=useState('');
  const [agreed, setAgreed] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [isRegister, setIsRegister] = useState(view === 'register');
  const isAuth = view === 'login' || view === 'register';
  const isJoin = view === 'join';
  const isLogin = isAuth && !isRegister;
  const recoveryTitle = { forgot: '找回密码', reset: '重置密码', 'change-password': '修改密码' }[view];
  const title = recoveryTitle || (isRegister ? '会员注册' : isJoin ? '申请入会' : view === 'center' ? '会员资料' : '会员登录');
  const sidebarItems = memberNavigation();
  function changeForm(register) {
    setIsRegister(register);
    setReceipt(null);
    setToast(null);
    setError('');
    setInvalidField('');
    setAccount(register ? '' : receipt?.username || resetAccount || 'member');
    setPassword(register || receipt ? '' : defaultPassword);
    setConfirm('');
  }
  document.title = `${title} | 广东省项目管理协会`;
  async function submit(e) {
    e.preventDefault(); setError(''); setToast(null);
    if (isRegister) {
      if (registering || receipt) return;
      const registrationValues = {...profile,unit,creditCode:account,password,confirm};
      const invalid = registrationValidation(registrationValues,{},agreed);
      if(invalid) {
        setError(invalid.message);setInvalidField(invalid.key);
        const field=e.currentTarget.querySelector(`[data-registration-key="${invalid.key}"]`);
        field?.focus({preventScroll:true});field?.scrollIntoView({behavior:'smooth',block:'center'});
        return;
      }
      setInvalidField('');
      setRegistering(true);
      try {
        const accounts = JSON.parse(sessionStorage.getItem(PREVIEW_ACCOUNTS_KEY) || '{}');
        const username = account.trim();
        const email = profile.email.trim().toLowerCase();
        if (Object.hasOwn(accounts, username) || ['user', 'member', 'pending'].includes(username) ||
            Object.values(accounts).some(entry => entry.profile?.email?.toLowerCase() === email)) {
          reportError('该账号或邮箱已注册，请前往会员登录。');
          return;
        }
        const hash = await digestPreviewPassword(password);
        const nextProfile = {...profile, unit: unit.trim(), email};
        await saveRegistrationProfile(username, identity, {...registrationValues, ...nextProfile}, {});
        const registration = {
          id: 'HY' + new Date().getFullYear() + '-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
          username, unit: nextProfile.unit, contact: nextProfile.realName,
        };
        accounts[username] = {hash, unit: nextProfile.unit, identity, profile: nextProfile, registration};
        sessionStorage.setItem(PREVIEW_ACCOUNTS_KEY, JSON.stringify(accounts));
        setReceipt(registration);
        setPassword('');
        setConfirm('');
        setToast({message: '会员注册已提交'});
        window.scrollTo({top: 0, behavior: 'instant'});
      } catch {
        reportError('注册资料保存失败，请检查浏览器存储设置后重试。');
      } finally {
        setRegistering(false);
      }
    } else {
      try {
        const accounts = JSON.parse(sessionStorage.getItem(PREVIEW_ACCOUNTS_KEY) || '{}');
        const next = await authenticatePreview(account, password, accounts, digestPreviewPassword);
        if (!next) return reportError('账号或密码不正确。');
        if (accounts[next.name]?.registration) {
          return reportError('会员注册审核中，暂无法登录');
        }
        saveMember(next);
      } catch (error) {
        return reportError(error.message === 'secure-context-required' ? '当前预览地址暂不支持自建账号登录，请使用测试账号 user，密码 demo1234。' : '登录失败，请刷新页面后重试。');
      }
      // Preserve only a deliberate pending download, otherwise enter member applications.
      const pendingDownload = sessionStorage.getItem(PENDING_KEY) && new URL(returnTo,location.origin).searchParams.get('page') === 'downloads';
      const joinRequest = new URL(returnTo, location.origin).searchParams.get('page') === 'member-join';
      location.assign(pendingDownload || joinRequest ? returnTo : '/?page=application-catalog');
    }
  }
  if (view === 'center' && member) {
    return <div className="sections-root member-page">
      <PublicSiteHeader activePage="会员服务"/>
      <main className="sections-main"><div className="news-page-main">
        <SiteBreadcrumb><a href="/">首页</a><span>›</span><a href="/?page=application-catalog">会员服务</a><span>›</span><strong>会员资料</strong></SiteBreadcrumb>
        <div className="news-page-layout"><SiteSidebar title="会员服务" items={sidebarItems} value="membership"/><MemberProfile member={member}/></div>
      </div></main>
      <div dangerouslySetInnerHTML={{__html:publicFooter}}/>
    </div>;
  }
  return <div className="sections-root member-page">
    <PublicSiteHeader activePage="会员服务" />
    <main className="sections-main"><div className="news-page-main"><SiteBreadcrumb><a href="/">首页</a><span>›</span><span>会员服务</span><span>›</span><strong>{title}</strong></SiteBreadcrumb><div className="news-page-layout">
    <SiteSidebar title="会员服务" items={sidebarItems} value="membership" />
    <section className={isLogin ? "news-page-content member-page-content gpma-login-card" : isRegister ? "news-page-content member-page-content gpma-login-card gpma-register-card" : "news-page-content member-page-content"} aria-labelledby="member-page-title"><header><h1 id="member-page-title">{title}</h1></header>{!isAuth && !recoveryTitle && <MemberApplicationTabs member={member} active="account" returnTo={returnTo} />}<div className={`member-page-body${isLogin ? ' gpma-login-body' : ''}${isRegister ? ' member-registration-body' : ''}${recoveryTitle ? ' gpma-password-recovery-body' : !isAuth && !isJoin ? ' member-account-body' : ''}`}>
    {recoveryTitle ? <PasswordRecovery view={view} member={member} returnTo={returnTo} onResult={setToast} /> : isAuth ? <><form className={`member-auth-form${isRegister ? ' member-registration-form' : ''}`} onSubmit={submit} noValidate={isRegister}>

      {isRegister && receipt && <section className="gpma-registration-receipt" aria-labelledby="registration-receipt-title">
        <header className="gpma-registration-receipt-head">
          <h2 id="registration-receipt-title" role="status">会员注册已提交，等待协会审核</h2>
          <span>秘书处审核中</span>
        </header>
        <table aria-label="会员注册受理单">
          <tbody>
            <tr>
              <th scope="row">申请编号</th><td className="gpma-receipt-code">{receipt.id}</td>
              <th scope="row">公司名称</th><td>{receipt.unit}</td>
            </tr>
            <tr>
              <th scope="row">联系人</th><td>{receipt.contact}</td>
              <th scope="row">登录账号</th><td className="gpma-receipt-code">{receipt.username}</td>
            </tr>
          </tbody>
        </table>
        <div className="gpma-registration-receipt-footer">
          <p><span aria-hidden="true">i</span>协会审核通过后即可使用上述账号登录。当前为预览演示。</p>
          <button type="button" className="member-primary" onClick={() => changeForm(false)}>前往会员登录</button>
        </div>
      </section>}
      {isRegister ? <RegistrationFields errorField={invalidField} errorMessage={error} values={{...profile,unit,creditCode:account,password,confirm}} onChange={(key,value)=>{if(invalidField===key){setInvalidField('');setError('');}if(key==='unit')setUnit(value);else if(key==='creditCode')setAccount(value);else if(key==='password')setPassword(value);else if(key==='confirm')setConfirm(value);else setProfile(current=>({...current,[key]:value}));}} agreed={agreed} onAgree={value=>{setAgreed(value);if(invalidField==='agreement'){setInvalidField('');setError('');}}}/> : <><label>账号或邮箱<input value={account} onChange={e=>setAccount(e.target.value)} required maxLength={254} autoComplete="username" placeholder="请输入账号或邮箱" /></label><label>密码<PasswordInput defaultVisible={Boolean(defaultPassword)} aria-label="密码" value={password} onChange={e=>setPassword(e.target.value)} required maxLength={64} autoComplete="current-password" placeholder="请输入密码" /></label></>}
      {isRegister ? <div className="gpma-login-actions gpma-reg-actions"><button className="member-primary gpma-reg-submit" type="submit" disabled={registering || Boolean(receipt)}>{receipt ? '已提交' : registering ? '正在注册…' : '提交会员注册'}</button><span className="gpma-login-register">已有账号？ <button type="button" className="gpma-reg-login-link" onClick={()=>changeForm(false)}>去会员登录</button></span></div> : <div className="gpma-login-actions"><button className="member-primary member-login-submit" type="submit">登 录</button><a className="gpma-login-forgot" href={memberUrl('forgot',returnTo)}>忘记密码？</a><span className="gpma-login-register">还没有账号？ <a href={memberUrl('register',returnTo)}>会员注册</a></span></div>}</form>{<p className="gpma-login-tip">{isLogin ? "官网会员账号与后台管理账号互不相通。" : "登录账号注册后不可修改，邮箱与手机号将用于接收审核通知及找回密码。"}</p>}
      </> : isJoin ? <>{!member ? <p>请先<a href={memberUrl('login', returnTo)}>登录</a>或<a href={memberUrl('register', returnTo)}>注册账号</a>后提交入会申请。</p> : member.status === 'active' ? <p>您已是有效会员，可返回资料页面。</p> : member.status === 'pending' ? <div className="member-state"><h2>入会审核中</h2><p>申请已提交，请等待协会审核。审核通过后可使用会员专享资料。</p></div> : <form className="member-auth-form" onSubmit={e => { e.preventDefault(); const next = {...member, unit: unit.trim() || member.unit, status: 'pending'}; saveMember(next); const accounts = JSON.parse(sessionStorage.getItem(PREVIEW_ACCOUNTS_KEY) || '{}'); if (accounts[member.name]) { accounts[member.name].status = 'pending'; sessionStorage.setItem(PREVIEW_ACCOUNTS_KEY, JSON.stringify(accounts)); } setMember(next); }}><label>申请单位<input required maxLength={80} value={unit || member.unit || ''} onChange={e => setUnit(e.target.value)} /></label><p>此处仅演示提交与审核中状态，不会向协会提交正式申请。</p><button className="member-primary" type="submit">提交演示入会申请</button></form>}</> : member ? <div className="member-state">
        <h2>账号与登录</h2><dl className="gpma-readonly-profile"><div><dt><LockSimple size={15} aria-hidden="true" /> 登录账号</dt><dd>{member.name}</dd></div><div><dt><LockSimple size={15} aria-hidden="true" /> 登录邮箱</dt><dd>{member.profile?.email || '—'}</dd></div></dl>
        <a className="member-secondary" href={memberUrl('change-password')}>修改密码</a><h2>单位与联系人信息</h2>
        <form className="member-auth-form" onSubmit={async e=>{e.preventDefault();setProfileMessage('');const invalid=profileError({...profile,email:profile.email || (Object.hasOwn({user:1,member:1,pending:1},member.name) ? 'preview@example.invalid' : '')});if(invalid){setProfileMessage(invalid);return;}try{await saveRegistrationProfile(member.name,'personal',profile,{});const next={...member,profile:{...profile},unit:profile.unit||''};saveMember(next);setMember(next);const accounts=JSON.parse(sessionStorage.getItem(PREVIEW_ACCOUNTS_KEY)||'{}');accounts[member.name]={...accounts[member.name],profile:{...profile},unit:profile.unit||''};sessionStorage.setItem(PREVIEW_ACCOUNTS_KEY,JSON.stringify(accounts));setProfileMessage('个人资料已保存（当前浏览器演示）。');}catch{setProfileMessage('保存失败，请重试。');}}}>
        {[['realName','姓名'],['phone','手机号码'],['unit','单位名称'],['position','职务／职称'],['region','注册地区'],['shortName','单位简称'],['founded','成立年份'],['unitType','单位类型'],['industry','所属行业／主营业务'],['address','详细地址'],['postcode','邮政编码']].map(([key,label])=><label key={key}>{label}<input aria-label={label} type={key==='email'?'email':key==='phone'?'tel':'text'} required={['realName','phone','email'].includes(key)} maxLength={100} value={profile[key]||''} onChange={e=>setProfile({...profile,[key]:e.target.value})}/></label>)}
        <button className="member-primary member-profile-save" type="submit">保存个人资料</button>{profileMessage && <p role="status">{profileMessage}</p>}</form>
        <div className="member-account-actions"><button className="member-secondary" onClick={() => { signOut(); location.assign(memberUrl('login', returnTo)); }}>退出登录</button></div>
      </div> : <p>您尚未登录，<a className="member-signin-entry" href={memberUrl('login', returnTo)}>前往会员登录</a>。</p>}
    {isJoin && <a className="member-return" href={returnTo}>返回相关下载</a>}</div></section></div></div></main>
    {toast && <div className={isLogin && toast.error ? 'gpma-result-toast gpma-login-error-notice' : 'gpma-result-toast'} data-error={Boolean(toast.error)} role={toast.error ? 'alert' : 'status'}>
      <span>{toast.message}</span><button type="button" aria-label="关闭提示" onClick={() => setToast(null)}><X size={16} aria-hidden="true" /></button>
    </div>}
    <div dangerouslySetInnerHTML={{__html: publicFooter}} /></div>;
}
