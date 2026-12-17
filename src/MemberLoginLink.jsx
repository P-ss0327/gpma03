import { CaretDown, UserCircle } from '@phosphor-icons/react';
import { memberUrl, readMember, signOut } from './memberAccess.js';
import './membership.css';

export function MemberLoginLink() {
  const member = readMember();
  if (!member) return <div className="gpma-account-links">
    <a className="member-login-link" aria-label="会员登录" href={memberUrl('login')}><UserCircle size={18} aria-hidden="true" /><span>会员登录</span></a>
    <a className="member-login-link gpma-register-link" href={memberUrl('register')}>会员注册</a>
  </div>;
  return <details className="gpma-account-menu">
    <summary className="member-login-link" aria-label="会员菜单" title={member.unit || member.name}><UserCircle size={18} aria-hidden="true" /><span>{member.unit || member.name}</span><CaretDown size={14} aria-hidden="true" /></summary>
    <div className="gpma-account-dropdown">
      <a href="/?page=application-catalog">申请首页</a>
      <a href="/?page=applications">我的申请</a>
      <a href="/?page=messages">消息通知</a>
      <a href="/?page=member-center">会员资料</a>
      <button type="button" onClick={() => { signOut(); location.assign('/?page=member-login'); }}>退出登录</button>
    </div>
  </details>;
}
