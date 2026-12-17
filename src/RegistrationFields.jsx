import { useState } from 'react';
import { ActionDialog } from './ActionDialog.jsx';
import { PasswordInput } from './PasswordInput.jsx';

const fields = {
  unit: ['公司名称', '填写营业执照上的公司全称', 120, 'text', 'organization'],
  creditCode: ['登录账号', '4–30 位字母、数字或下划线', 30, 'text', 'username'],
  realName: ['联系人', '填写本单位对接人姓名', 40, 'text', 'name'],
  password: ['密码', '至少 8 位，含字母和数字', 64, 'password', 'new-password'],
  confirm: ['确认密码', '再次输入登录密码', 64, 'password', 'new-password'],
  email: ['邮箱', '填写常用邮箱，用于通知和找回密码', 254, 'email', 'email'],
  phone: ['手机号', '填写 11 位常用手机号', 11, 'tel', 'tel'],
};
const documents = {
  agreement: ['用户协议', '注册账号主体为单位会员，所填公司名称、联系人及联系方式须真实有效，可用于科技奖申报、会员服务与资料下载。'],
  privacy: ['隐私说明', '公司信息、联系人姓名、手机号和电子邮箱用于会员审核、评审通知及账号找回。当前演示版将注册信息保存在当前浏览器。'],
};

export function RegistrationFields({ values, onChange, agreed, onAgree, errorField, errorMessage }) {
  const [documentKey, setDocumentKey] = useState('');
  function field(key) {
    const [label, placeholder, maxLength, type, autoComplete] = fields[key];
    const Field = type === 'password' ? PasswordInput : 'input';
    const invalid = errorField === key;
    return <label className="gpma-reg-field" key={key}>
      <span className="gpma-reg-label">{label}<b aria-hidden="true"> *</b></span>
      <span className="gpma-reg-control"><Field type={type} required maxLength={maxLength} autoComplete={autoComplete} aria-label={label} data-registration-key={key} aria-invalid={invalid || undefined} aria-describedby={invalid ? 'registration-error-' + key : undefined} value={values[key] || ''} placeholder={placeholder} onChange={event => onChange(key, event.target.value)} /></span>
      {invalid && <span className="registration-field-error" id={'registration-error-' + key} role="alert">{errorMessage}</span>}
    </label>;
  }
  return <div className="gpma-reg-fields">
    <div className="gpma-reg-full">{field('unit')}</div>
    {[['creditCode', 'realName'], ['password', 'confirm'], ['email', 'phone']].map(row => <div className="gpma-reg-grid" key={row[0]}>{row.map(field)}</div>)}
    <label className="gpma-reg-agreement">
      <input type="checkbox" required data-registration-key="agreement" checked={agreed} aria-invalid={errorField === 'agreement' || undefined} aria-describedby={errorField === 'agreement' ? 'registration-agreement-error' : undefined} onChange={event => onAgree(event.target.checked)} />
      <span>我已阅读并同意 <button type="button" className="gpma-reg-doc-link" onClick={event => {event.preventDefault(); setDocumentKey('agreement');}}>《用户协议》</button> 与 <button type="button" className="gpma-reg-doc-link" onClick={event => {event.preventDefault(); setDocumentKey('privacy');}}>《隐私说明》</button></span>
    </label>
    {errorField === 'agreement' && <span id="registration-agreement-error" className="registration-field-error" role="alert">{errorMessage}</span>}
    {documentKey && <ActionDialog title={documents[documentKey][0]} onClose={() => setDocumentKey('')}><p>{documents[documentKey][1]}</p><div className="award-login-dialog-actions"><button type="button" className="member-primary" onClick={() => setDocumentKey('')}>关闭</button></div></ActionDialog>}
  </div>;
}
