import { WithdrawDialog } from './WithdrawDialog.jsx';
import { ApplicationDetail } from './ApplicationDetail.jsx';
import { isTemplateAttachment } from './applicationRecordMeta.js';
import { AwardArticles } from './AwardArticles.jsx';
import { awardArticles } from './awardContent.js';
import { SiteSelect } from './SiteSelect.jsx';
import { createRecordId } from './recordId.js';
import { useDialogViewport } from './useDialogViewport.js';
import { publicFooter } from './publicFooter.js';
import { SiteBreadcrumb } from './SiteBreadcrumb.jsx';
import { useEffect, useRef, useState } from 'react';
import { Bell, X, DownloadSimple, FileText, CheckCircle, Plus, Info } from '@phosphor-icons/react';
import { PublicSiteHeader } from './PublicSiteHeader.jsx';
import { SiteSidebar } from './SiteSidebar.jsx';
import { SitePagination } from './SitePagination.jsx';
import { memberNavigation } from './memberNavigation.js';
import { readMember, memberUrl } from './memberAccess.js';
import { applicationTypes, applicationAccess, awardSections, awardUrl, awardGuideText, contactFieldsFor, applicationSummaryFields, ACCEPT_FILES, validateApplication, validateAttachment } from './applicationConfig.js';
import { listApplications, readApplication, newApplication, submitApplication, saveApplicationDraft, withdrawApplication } from './applicationStore.js';
import { downloadFiles } from './downloadData.js';
import '../public/live-site/_next/static/chunks/14wuzaycbuy_m.css';
import '../public/live-site/_next/static/chunks/3gz2ulsj5zct1.css';
import '../public/live-site/_next/static/chunks/2scl0nq9je__z.css';
import './membership.css';
import './applications.css';

const applicationStatus = record => record.status === 'draft' ? '未提交' : record.status === 'withdrawn' ? '已撤回' : '审核中';
const dateText = value => value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '—';
const fileSize = size => size >= 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.ceil(size / 1024))} KB`;
const detailUrl = id => `/?page=application-detail&id=${encodeURIComponent(id)}`;
const scienceTemplate = downloadFiles.find(file => file.id === applicationTypes.science.templateId);
const formUrl = type => `/?page=application-form&type=${type}`;

function downloadAttachment(file) {
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement('a');
  link.href = url; link.download = file.name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Summary({ record }) {
  const config = applicationTypes[record.type];
  return <div className="application-summary">
    <h2>基本信息与申请信息</h2><dl>{applicationSummaryFields(record).map(field => <div key={field.key}><dt>{field.label}</dt><dd>{record.values[field.key] || '未填写'}</dd></div>)}</dl>
    <h2>申请材料</h2>{!record.attachments.length ? <p>暂未上传材料。</p> : <ul className="application-attachment-list">{record.attachments.map(file => <li key={file.id}><div><strong>{config.materials.find(material => material.key === file.material)?.label}</strong><span><FileText size={15} aria-hidden="true" /> {file.name} · {fileSize(file.size)}</span></div><button type="button" className="member-text-button" onClick={() => downloadAttachment(file)}>下载</button></li>)}</ul>}
  </div>;
}

function LoginPrompt({ type, onClose }) {
  useDialogViewport();
  const loginHref = memberUrl('login', formUrl(type));
  const dialogRef = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusables = () => [...(dialogRef.current?.querySelectorAll('a[href], button:not([disabled])') || [])];
    dialogRef.current?.focus({preventScroll:true});
    const onKey = event => {
      if (event.key === 'Escape') { event.stopPropagation(); onClose(); return; }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  return <div className="award-login-mask" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="award-login-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="award-login-title" aria-describedby="award-login-desc">
      <div className="award-login-dialog-header">
        <div><Bell size={17} aria-hidden="true" /><span>申报提示</span></div>
        <button type="button" aria-label="关闭提示" onClick={onClose}><X size={20} aria-hidden="true" /></button>
      </div>
      <div className="award-login-dialog-content">
        <h2 id="award-login-title">请先登录</h2>
        <p id="award-login-desc">登录后可在会员申请页面办理申报。</p>
        <div className="award-login-dialog-actions"><a className="member-primary" href={loginHref}>去登录</a></div>
      </div>
    </div>
  </div>;
}

function AwardGuide({ type, member, onDeclare }) {
  const config = applicationTypes[type];
  const guide = awardGuideText[type];
  const keyword = encodeURIComponent(config.title.replace('申请', ''));
  return <>
      {!member && <div className="award-guide-account award-guide-account-top"><a className="member-secondary" href={memberUrl('login', formUrl(type))}>用户登录</a><span>没有账号？<a className="award-guide-register" href={memberUrl('register', formUrl(type))}>立即注册</a></span></div>}
    <div className="application-form-section award-guide">
      <h2>{config.title.replace(/申请$/, '')}申报说明</h2>
      <p>{config.description}</p>
      <section className="award-guide-block"><h3>申报对象</h3><p>{guide.audience}</p></section>
      <section className="award-guide-block"><h3>申报条件</h3><ul>{guide.conditions.map(item => <li key={item}>{item}</li>)}</ul></section>
      <section className="award-guide-block"><h3>办理流程</h3><ol className="award-guide-steps">{guide.flow.map((step, index) => <li key={step.title}><strong>{index + 1}. {step.title}</strong><span>{step.text}</span></li>)}</ol></section>
      <section className="award-guide-block"><h3>申报材料</h3><ul>{config.materials.map(material => <li key={material.key}>{material.label}{material.required && <b>（必需）</b>}</li>)}</ul><p className="award-guide-note">单个文件不超过20 MB，总计不超过60 MB，最多10个文件。支持 PDF、Word、Excel、JPG/PNG、ZIP。</p></section>
      <section className="award-guide-block"><h3>时间安排</h3><p>当期申报开始与截止时间以协会正式通知为准，逾期系统不再受理。</p></section>
      <p className="award-guide-note">以上为申报说明示意内容，正式申报条件、时间及材料要求以当期通知为准。</p>
    </div>
    <section className="award-guide-block award-guide-files" aria-labelledby="award-files-title"><h3 id="award-files-title">相关文件</h3><div className="award-guide-links"><a href={`/?page=downloads&keyword=${keyword}`}>申报通知与材料要求</a>{config.templateId && <a href={`/?page=downloads&keyword=${encodeURIComponent(downloadFiles.find(file=>file.id===config.templateId)?.title || config.title)}`}>申请表格模板</a>}</div></section>
    <div className="award-guide-actions">
      {member
        ? <a className="member-primary award-guide-declare" href={formUrl(type)}>在线申报</a>
        : <button type="button" className="member-primary award-guide-declare" onClick={onDeclare}>在线申报</button>}
    </div>
  </>;
}

export function App() {
  const params = new URLSearchParams(location.search);
  const page = params.get('page');
  const isAwardCatalog = page === 'award-catalog';
  const type = page === 'member-join' ? 'membership' : isAwardCatalog ? (awardSections.some(x=>x.id===params.get('section')) ? params.get('section') : 'science') : params.get('type');
  const awardArticle = isAwardCatalog && awardArticles[type]?.some(item=>item.id===params.get('article')) ? params.get('article') : null;
  const config = applicationTypes[type];
  const isForm = page === 'application-form' || page === 'member-join';
  const isDetail = page === 'application-detail';
  const isList = page === 'applications';
  const scienceForm = isForm && type === 'science';
  const isCatalog = page === 'application-catalog';
  const isLanding = isCatalog || isAwardCatalog;
  const member = readMember();
  const [record, setRecord] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(!isLanding && Boolean(member));
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [publicationConfirmed, setPublicationConfirmed] = useState(false);
  const [draftMessage, setDraftMessage] = useState('');
  const [toast, setToast] = useState('');
  const [listPage, setListPage] = useState(1);
  const [loginPrompt, setLoginPrompt] = useState(false);
  const leavingAfterSubmit = useRef(false);
  const title = isAwardCatalog ? awardSections.find(x=>x.id===type).label : isCatalog ? '会员申请' : isForm ? config?.title || '在线申请' : isDetail ? '申请详情' : '我的申请';
  document.title = `${title} | 广东省项目管理协会`;

  useEffect(() => {
    if (!member || isLanding || (isForm && applicationAccess(type,member) !== 'allowed')) { setLoading(false); return; }
    let active = true;
    async function load() {
      try {
        if (isDetail || (isForm && params.get('id'))) {
          const saved = await readApplication(params.get('id'), member.name, { includeDrafts: scienceForm });
          if (!saved) throw new Error('未找到此账号的提交记录，请从“我的申请”重新进入。');
          if (isForm && saved.type !== type) throw new Error('申请类型不匹配，请从“我的申请”重新进入。');
          if (active) { setRecord(saved.status === 'draft' ? { ...saved, values: { ...saved.values, memberUnit: member.profile?.unit || member.unit || '', email: member.profile?.email || '' } } : saved); if (saved.status === 'draft') { const unchanged = saved.values.memberUnit === (member.profile?.unit || member.unit || '') && saved.values.email === (member.profile?.email || ''); setConfirmed(unchanged && Boolean(saved.declarations?.truth)); setPublicationConfirmed(unchanged && Boolean(saved.declarations?.publication)); } }
        } else if (isForm && config) {
          if (active) {
            const fresh=newApplication(type,member);
            if (scienceForm && params.get('from')) {
              const source=await readApplication(params.get('from'),member.name);
              if (!source || source.status!=='withdrawn' || source.type!==type) throw new Error('无法读取撤回的申请。');
              if(active){setRecord({...fresh,values:{...source.values,memberUnit:fresh.values.memberUnit,email:fresh.values.email},attachments:[...source.attachments]});setDirty(true);}
            } else setRecord(fresh);
          }
        } else if (!isForm) {
          const saved = await listApplications(member.name, { includeDrafts: true });
          if (active) setRecords(saved);
        }
      } catch (error) { if (active) setLoadError(error.message || '无法读取本地申请，请重试。'); }
      finally { if (active) setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isDetail) return;
    try {
      const key = 'gpma-submit-toast:' + params.get('id');
      const message = sessionStorage.getItem(key);
      if (message) { sessionStorage.removeItem(key); setToast(message); }
    } catch {}
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const preventLoss = event => { if (dirty && !leavingAfterSubmit.current) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', preventLoss);
    return () => window.removeEventListener('beforeunload', preventLoss);
  }, [dirty]);

  function changeValue(key, value) {
    setRecord(current => ({ ...current, values: { ...current.values, [key]: value } }));
    setDirty(true); setConfirmed(false); setPublicationConfirmed(false); setDraftMessage('');
    setErrors(current => ({ ...current, [key]: '' }));
  }

  function validateCurrent(index) {
    const nextErrors = validateApplication(type, record.values, record.attachments, index);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      const first = Object.keys(nextErrors)[0];
      document.getElementById(`application-${first}`)?.focus();
      return false;
    }
    return true;
  }

  function addFiles(material, input) {
    const additions = [];
    const retained = scienceForm ? record.attachments.filter(file => file.material !== material) : record.attachments;
    for (const file of input.files) {
      const error = validateAttachment(file, [...retained, ...additions]);
      if (error || retained.length + additions.length >= 10) {
        setErrors(current => ({ ...current, [material]: error || '每份申请最多上传10个文件。' })); input.value = ''; return;
      }
      additions.push({ id: createRecordId(), material, name: file.name, size: file.size, mime: file.type, blob: file, ...(scienceForm && material === 'application' ? {fromTemplate:isTemplateAttachment({material,name:file.name}, scienceTemplate?.filename)} : {}) });
    }
    if (additions.length) {
      setRecord(current => ({ ...current, attachments: [...retained, ...additions] }));
      setDirty(true); setConfirmed(false); setPublicationConfirmed(false); setDraftMessage(''); setErrors(current => ({ ...current, [material]: '' }));
    }
    input.value = '';
  }

  async function submit() {
    if (busy) return;
    const valid = validateCurrent(3);
    if (!valid || !confirmed || (scienceForm && !publicationConfirmed)) {
      if (!confirmed) { setErrors(current => ({ ...current, confirmation: scienceForm ? '请确认材料真实有效。' : '请阅读相关文件并勾选确认。' })); if (valid) document.getElementById('application-confirmation')?.focus(); }
      if (scienceForm && !publicationConfirmed) { setErrors(current => ({ ...current, publication: '请确认公示声明。' })); if (valid && confirmed) document.getElementById('application-publication')?.focus(); }
      return;
    }
    setBusy(true);
    try {
      const saved = await submitApplication({ ...record, ...(scienceForm ? { declarations: { truth: confirmed, publication: publicationConfirmed } } : {}), acknowledgement: { read: true, type: type === 'membership' ? 'charter-and-membership-documents' : 'application-documents', confirmedAt: new Date().toISOString() } }, member.name);
      setRecord(saved); setDirty(false); setErrors({});
      leavingAfterSubmit.current = true;
      window.history.replaceState({}, '', formUrl(type) + '&id=' + encodeURIComponent(saved.id));
      setToast('申请提交成功');
    } catch (error) { setErrors({ form: error.name === 'QuotaExceededError' ? '浏览器存储空间不足，请减少附件后重试。' : error.message || '提交失败，请重试。' }); }
    finally { setBusy(false); }
  }

  async function saveDraft() {
    if (busy) return;
    setBusy(true);
    try {
      const saved = await saveApplicationDraft({ ...record, declarations: { truth: confirmed, publication: publicationConfirmed } }, member.name);
      setRecord(saved); setDirty(false); setErrors({}); setToast('草稿保存成功');
      window.history.replaceState({}, '', formUrl('science') + '&id=' + encodeURIComponent(saved.id));
    } catch (error) { setErrors({ form: error.name === 'QuotaExceededError' ? '浏览器存储空间不足，请减少附件后重试。' : error.message || '草稿保存失败，请重试。' }); }
    finally { setBusy(false); }
  }

  const [withdrawTarget, setWithdrawTarget] = useState(null);
  function withdraw(item) {
    setWithdrawTarget(item);
  }
  async function confirmWithdraw(item) {
    const next = await withdrawApplication(item.id, member.name);
    if (isDetail) setRecord(next);
    else setRecords(current => current.map(entry => entry.id === next.id ? next : entry));
    setToast('申请已撤回');
  }

  function fieldInput(field) {
    const inputProps = { id: `application-${field.key}`, value: record.values[field.key] || '', onChange: event => changeValue(field.key, event.target.value), required: field.required, readOnly: field.readOnly || undefined, disabled: field.readOnly || undefined, tabIndex: field.readOnly ? -1 : undefined, 'aria-invalid': Boolean(errors[field.key]), 'aria-describedby': errors[field.key] ? `error-${field.key}` : undefined };
    return <label key={field.key} className={scienceForm ? 'gpma-science-field gpma-field-' + field.key + (field.type === 'textarea' ? ' gpma-science-textarea' : '') : field.type === 'textarea' ? 'application-wide' : ''} htmlFor={inputProps.id}><span>{field.label}{field.required && <b aria-hidden="true"> *</b>}</span>
      {scienceForm && field.key === 'birthMonth' ? <div className="gpma-birth-month">
      <SiteSelect id={inputProps.id} aria-label="出生年份" aria-invalid={inputProps['aria-invalid']} aria-describedby={inputProps['aria-describedby']} value={inputProps.value.split('-')[0]} onChange={event => changeValue(field.key, event.target.value ? event.target.value + '-' + (inputProps.value.split('-')[1] || '') : '')}><option value="">请选择年份</option>{Array.from({length: 121}, (_, index) => new Date().getFullYear() - index).map(year => <option key={year} value={year}>{year}年</option>)}</SiteSelect>
      <SiteSelect aria-label="出生月份" disabled={!inputProps.value.split('-')[0]} aria-invalid={inputProps['aria-invalid']} value={inputProps.value.split('-')[1] || ''} onChange={event => changeValue(field.key, inputProps.value.split('-')[0] + '-' + event.target.value)}><option value="">请选择月份</option>{Array.from({length:12}, (_, index) => String(index + 1).padStart(2,'0')).map(month => <option key={month} value={month}>{Number(month)}月</option>)}</SiteSelect>
      </div> : field.options ? <SiteSelect {...inputProps}><option value="">请选择</option>{field.options.map(option => <option key={option}>{option}</option>)}</SiteSelect> : field.type === 'textarea' ? <textarea {...inputProps} rows={field.rows || 4} maxLength={3000} /> : <input {...inputProps} placeholder={scienceForm && field.readOnly ? "请在会员资料中完善" : undefined} type={field.type || 'text'} onInput={field.type === 'date' ? event => changeValue(field.key, event.currentTarget.value) : undefined} maxLength={field.key === 'creditCode' ? 18 : 200} min={field.type === 'number' ? 0 : undefined} max={field.type === 'number' ? 80 : undefined} />}
      {errors[field.key] && <small id={`error-${field.key}`} className="application-error">{errors[field.key]}</small>}</label>;
  }

  const businessType = isDetail ? record?.type : type;
  const parent = isAwardCatalog ? '评奖评优' : '会员服务';
  const access = isForm ? applicationAccess(type,member) : 'allowed';
  const template = downloadFiles.find(file => file.id === config?.templateId);
  const relatedKeyword = type === 'expert' ? '专家' : config?.title.replace('申请','') || '入会';
  const memberItems = memberNavigation();
  const filtered = records;
  const pageCount = Math.max(1, Math.ceil(filtered.length / 6));
  const visible = filtered.slice((listPage - 1) * 6, listPage * 6);


  if (isCatalog && !member) return <div className="sections-root member-page">
    <PublicSiteHeader activePage="会员服务" />
    <main className="sections-main"><div className="news-page-main">
      <SiteBreadcrumb><a href="/">首页</a><span>›</span><span>会员服务</span><span>›</span><strong>会员申请</strong></SiteBreadcrumb>
      <div className="news-page-layout gpma-guest-membership-layout">
        <section className="news-page-content gpma-guest-membership" aria-labelledby="guest-member-title">
          <header><h1 id="guest-member-title">会员申请</h1></header>
          <p><strong>入会条件</strong>　依法登记、遵守本会章程并从事项目管理相关业务的企事业单位，可申请成为单位会员。</p>
          <p><strong>申请方式</strong>　注册会员账号，审核通过后登录并填写在线申请。纸质申请请在<a href="/?page=downloads&keyword=入会">相关下载</a>查阅入会材料指南，填写盖章后报送协会秘书处。</p>
          <p><strong>会员权益</strong>　参加协会活动、获取标准与资料、参与评价评优，并在官网展示会员风采。</p>
          <div className="gpma-guest-membership-actions">
            <a className="member-primary" href={memberUrl('login', '/?page=member-join')}>在线申请入会</a>
            <a className="member-secondary" href={memberUrl('register', '/?page=member-join')}>注册会员账号</a>
          </div>
        </section>
      </div>
    </div></main>
    <div dangerouslySetInnerHTML={{__html: publicFooter}} />
  </div>;
  if (isDetail && member && record && !loadError && !loading) return <ApplicationDetail record={record} member={member} onWithdraw={async item=>{const next=await withdrawApplication(item.id,member.name);setRecord(next);setToast('申请已撤回');}} onDownload={downloadAttachment} toast={toast} onCloseToast={()=>setToast('')}/>;
  return <div className="sections-root member-page"><PublicSiteHeader activePage={parent} /><main className="sections-main"><div className="news-page-main">
    <SiteBreadcrumb><a href="/">首页</a><span>›</span><span>{parent}</span><span>›</span>{businessType === 'expert' && (isForm || isDetail) && <><a href="/?page=application-catalog">在线申请</a><span>›</span></>}{awardArticle ? <><a href={awardUrl(type)}>{title}</a><span>›</span><strong>正文</strong></> : <strong>{title}</strong>}</SiteBreadcrumb>
    <div className="news-page-layout">{isAwardCatalog ? <SiteSidebar title="评奖评优" items={awardSections.map(x=>({...x,href:awardUrl(x.id)}))} value={businessType} /> : <SiteSidebar title="会员服务" items={memberItems} value="apply" />}
      <section className={isList ? "news-page-content application-content gpma-applications-panel" : "news-page-content application-content"} aria-labelledby="application-page-title">
        {isList ? <header className="gpma-apps-card-header">
          <div className="gpma-apps-title-group"><h1 id="application-page-title">我的申请</h1><p>查看与管理本单位在线发起的申请记录</p></div>
          {member && <a className="member-primary gpma-apps-new-btn" href="/?page=application-catalog"><Plus size={15} aria-hidden="true" />新建申请</a>}
        </header> : !awardArticle && <header className={isCatalog ? 'gpma-member-application-heading' : scienceForm ? 'gpma-science-form-heading' : undefined}>
          <h1 id="application-page-title">{title}</h1>
          {scienceForm && record && <><span className="gpma-online-label gpma-unsubmitted">{record.status==='submitted'?'审核中':record.status==='withdrawn'?'已撤回':'未提交'}</span><span className="gpma-science-form-note">* 为必填项，可先保存草稿。</span></>}
          {isCatalog && <a className="member-secondary" href={member ? '/?page=applications' : memberUrl('login', '/?page=applications')}>我的申请</a>}
        </header>}

      {isAwardCatalog ? <AwardArticles section={type} article={awardArticle} onToast={setToast}/> : isCatalog ? <>
        <div className="gpma-member-application">
          <p className="gpma-catalog-intro">提交后可在「我的申请」查看进度与结果。</p>
          {member ? <div className="gpma-application-login-note gpma-catalog-signed"><span>已登录：</span><strong>{member.profile?.unit || member.unit || member.name}</strong>{member.profile?.realName && <span>（联系人：{member.profile.realName}）</span>}{member.profile?.email && <span className="gpma-signed-email"> · {member.profile.email}</span>}</div> : <p className="gpma-application-login-note">提交申请前请先<a href={memberUrl('login','/?page=application-catalog')}>会员登录</a>或<a href={memberUrl('register','/?page=application-catalog')}>注册</a>。</p>}
          <article className="gpma-science-application" aria-labelledby="gpma-science-title">
            <div className="gpma-science-heading">
              <h2 id="gpma-science-title">科技奖申请 <span className="gpma-online-label">在线申报</span></h2>
              <a className="member-primary" href={formUrl('science')} onClick={event => { if (!member) { event.preventDefault(); setLoginPrompt('science'); } }}>立即申请</a>
            </div>
            <div className="gpma-application-info">
              <div className="gpma-application-guides">
                <section>
                  <h3>申报材料</h3>
                  <ul>
                    <li>填写并签章的《科技奖申报表》</li>
                    <li>业绩与成果证明，如专利、论文或应用证明</li>
                  </ul>
                  <p className="gpma-submission-note">材料未齐可先保存草稿。</p>
                </section>
                <section>
                  <h3>模板与提交</h3>
                  {scienceTemplate && <div className="gpma-template-row">
                    <span>科技奖申报表 <small>{scienceTemplate.type} · 演示模板</small></span>
                    <a href={scienceTemplate.url} download={scienceTemplate.filename}>下载模板</a>
                  </div>}
                  <p className="gpma-submission-note">提交方式：下载模板、线下填写签章后，在「附件上传」区提交表格及证明材料。</p>
                  <p className="gpma-submission-note">更多<a href="/?page=downloads">办事指南与模板下载</a>。</p>
                </section>
              </div>
              <div className="gpma-approval-flow">
                <strong>审批流程</strong>
                <ol><li>协会秘书处初审</li><li>专家评审</li><li>理事会审定</li></ol>
              </div>
            </div>
          </article>
        </div>
      </> : !member ? <div className="application-empty"><h2>登录后办理申请</h2><p>登录后可填写申请、提交材料和查看提交记录。</p><a className="member-primary" href={memberUrl('login')}>用户登录</a><a className="member-secondary" href={memberUrl('register')}>用户注册</a></div> : access === 'membership' ? <div className="application-empty"><h2>此项申报面向有效会员</h2><p>{member.status === 'pending' ? '入会申请审核中，审核通过后可办理此项申报。' : '当前账号尚未取得有效会员资格，请先办理入会申请。'}</p><a className="member-primary" href="/?page=application-catalog">在线申请</a><a className="member-secondary" href={awardUrl(type)}>返回申报指南</a></div> : loading ? <p role="status" className="application-intro">正在读取申请…</p> : loadError ? <div className="application-empty" role="alert"><p>{loadError}</p><a className="member-secondary" href="/?page=applications">查看我的申请</a></div> : isForm && !config ? <p role="alert">申请类型不存在，请从<a href="/?page=application-catalog">在线申请</a>重新选择。</p> : isForm && record ? <>
        {record.status==='submitted' && <div className="gpma-application-success" role="status"><CheckCircle size={22}/><div><strong>提交成功</strong><p>申请编号：{record.number} · 可在「<a href="/?page=applications">我的申请</a>」查看办理进度。</p></div></div>}
        <form className={scienceForm ? 'gpma-science-form' : undefined} noValidate onSubmit={event => { event.preventDefault(); if(!['submitted','withdrawn'].includes(record.status)) submit(); }}><fieldset className="gpma-form-fieldset" disabled={['submitted','withdrawn'].includes(record.status)}>
          {Object.values(errors).some(Boolean) && <p className="application-error-summary" role="alert">{errors.form || errors.confirmation || errors.publication || '请检查标记的必填信息或申请材料。'}</p>}
          <section className="application-form-section" aria-labelledby="application-contact-title"><h2 id="application-contact-title">基本信息{scienceForm&&<span className="gpma-science-profile-note">会员单位、邮箱由会员资料自动带入。</span>}</h2><div className={scienceForm ? "application-fields gpma-science-basic-fields" : "application-fields"}>{contactFieldsFor(type).map(fieldInput)}</div></section>
          <section className="application-form-section" aria-labelledby="application-info-title"><h2 id="application-info-title">{type === 'membership' ? '单位信息' : '专业信息'}</h2><div className={scienceForm ? "application-fields gpma-science-professional-fields" : "application-fields"}>{config.fields.map(fieldInput)}</div></section>
          {scienceForm ? <>
            <section className="application-form-section" aria-labelledby="application-material-title">
              <h2 id="application-material-title">附件上传</h2>
              <p className="gpma-science-upload-note"><FileText size={17} aria-hidden="true" /><span>请上传已签章的申报表。单个文件 ≤ 20 MB，总计 ≤ 60 MB，最多 10 个文件。</span></p>
              <div className="gpma-science-attachments">{config.materials.map(material => {
                const files = record.attachments.filter(file => file.material === material.key);
                return <div className="gpma-science-attachment" key={material.key}>
                  <div className="gpma-science-attachment-row">
                    <FileText size={17} aria-hidden="true" />
                    <div className="gpma-science-attachment-info"><strong>{material.label}{material.required && <b> *</b>}</strong>
                      {files.length ? files.map(file => <span key={file.id} className="gpma-science-file-name">{file.name}（{fileSize(file.size)}）{material.key==='application' && <label className="gpma-template-check"><input type="checkbox" checked={isTemplateAttachment(file, scienceTemplate?.filename)} onChange={event=>{const checked=event.target.checked;setRecord(current=>({...current,attachments:current.attachments.map(item=>item.id===file.id?{...item,fromTemplate:checked}:item)}));setDirty(true);setConfirmed(false);setPublicationConfirmed(false);}}/>使用申报模板</label>}</span>) : <span>{material.required ? '待上传' : '选填'}</span>}
                    </div>
                    <div className="gpma-science-file-actions">
                      {material.key === 'application' && template && <a href={template.url} download={template.filename}>下载模板</a>}
                      <button id={'application-' + material.key} type="button" className="member-text-button" aria-label={(files.length ? '重新选择' : '选择文件：') + material.label} aria-describedby={errors[material.key] ? 'error-' + material.key : undefined} onClick={() => document.getElementById('science-file-' + material.key)?.click()}>{files.length ? '重新选择' : '选择文件'}</button>
                      {files.length > 0 && <button type="button" className="member-text-button" aria-label={'移除' + material.label} onClick={() => { setRecord(current => ({ ...current, attachments: current.attachments.filter(file => file.material !== material.key) })); setDirty(true); setConfirmed(false); setPublicationConfirmed(false); setDraftMessage(''); }}>移除</button>}
                      <input hidden id={'science-file-' + material.key} type="file" accept={ACCEPT_FILES} multiple={material.key !== 'application'} onChange={event => addFiles(material.key, event.target)} />
                    </div>
                  </div>
                  {errors[material.key] && <p className="application-error" id={'error-' + material.key}>{errors[material.key]}</p>}
                </div>;
              })}</div>
              <p className="gpma-science-file-types">支持 PDF、Word、Excel、JPG/PNG、ZIP 格式。</p>
            </section>
            <section className="application-form-section gpma-science-declarations" aria-labelledby="application-declaration-title">
              <h2 id="application-declaration-title">声明</h2>
              <label className="application-confirm"><input id="application-confirmation" type="checkbox" checked={confirmed} aria-invalid={Boolean(errors.confirmation)} onChange={event => { setConfirmed(event.target.checked); setDirty(true); setDraftMessage(''); setErrors(current => ({ ...current, confirmation: '' })); }} /><span>我承诺所填内容与提交材料真实有效，如有不实，协会可取消资格。</span></label>
              <label className="application-confirm"><input id="application-publication" type="checkbox" checked={publicationConfirmed} aria-invalid={Boolean(errors.publication)} onChange={event => { setPublicationConfirmed(event.target.checked); setDirty(true); setDraftMessage(''); setErrors(current => ({ ...current, publication: '' })); }} /><span>我同意协会在审核通过后于官网公示获奖项目名称与申报单位信息。</span></label>
            </section>
            <div className="application-form-actions gpma-science-actions"><button className="member-secondary" type="button" disabled={busy} onClick={saveDraft}>存草稿</button><button className="member-primary" type="submit" disabled={busy}>提交申请</button></div>
          </> : <>
          <section className="application-form-section" aria-labelledby="application-material-title"><h2 id="application-material-title">附件上传</h2><div className="application-material-heading">{scienceForm && <p className="application-notice">下载科技奖申报表，线下填写并签章后，上传表格及证明材料。</p>}<p>单个文件不超过20 MB，总计不超过60 MB，最多10个文件。支持 PDF、Word、Excel、JPG/PNG、ZIP。</p><div className="application-template-links">{template && <a className="application-template-download" href={template.url} download={template.filename}><DownloadSimple size={16} aria-hidden="true" /> 下载申请模板</a>}<a href={`/?page=downloads&keyword=${encodeURIComponent(relatedKeyword)}`} target="_blank" rel="noopener noreferrer">查看更多资料</a></div></div>{config.materials.map(material => <section className="application-material" key={material.key}><h2>{material.label}{material.required && <b> *</b>}</h2><input id={`application-${material.key}`} type="file" accept={ACCEPT_FILES} multiple aria-label={`上传${material.label}`} aria-describedby={errors[material.key] ? `error-${material.key}` : undefined} onChange={event => addFiles(material.key, event.target)} />{errors[material.key] && <p id={`error-${material.key}`} className="application-error">{errors[material.key]}</p>}<ul className="application-uploaded">{record.attachments.filter(file => file.material === material.key).map(file => <li key={file.id}><span>{file.name} · {fileSize(file.size)}</span><button type="button" className="member-text-button" aria-label={`移除${file.name}`} onClick={() => { setRecord(current => ({ ...current, attachments: current.attachments.filter(item => item.id !== file.id) })); setDirty(true); setConfirmed(false); setPublicationConfirmed(false); setDraftMessage(''); }}>移除</button></li>)}</ul></section>)}</section>
          <div className="application-confirmation-block">
            <label className="application-confirm"><input id="application-confirmation" type="checkbox" checked={confirmed} aria-invalid={Boolean(errors.confirmation)} aria-describedby={errors.confirmation ? 'application-confirmation-error' : undefined} onChange={event => { setConfirmed(event.target.checked); setErrors(current => ({ ...current, confirmation: '' })); }} /><span>{type === 'membership' ? <>我已阅读<a href="/?page=about&section=charter" target="_blank" rel="noopener noreferrer">《协会章程》</a>及<a href="/?page=downloads&keyword=入会" target="_blank" rel="noopener noreferrer">入会文件</a>，并确认填写信息及材料真实、完整。</> : <>我已阅读<a href={`/?page=downloads&keyword=${relatedKeyword}`} target="_blank" rel="noopener noreferrer">相关申请文件</a>，并确认填写信息及材料真实、完整。</>}</span></label>
            {errors.confirmation && <p id="application-confirmation-error" className="application-error" role="alert">{errors.confirmation}</p>}
          </div>
          <div className="application-form-actions"><button className="member-primary" type="submit" disabled={busy}>{busy ? '正在提交…' : '提交申请'}</button></div>
          </>}
        </fieldset></form>
      </> : isDetail && record ? <>
        <div className="application-record-heading"><div><h2>{applicationTypes[record.type].title}</h2><p>{record.number} · {dateText(record.submittedAt)}</p></div><span className="member-status">{applicationStatus(record)}</span></div>
        <div className="gpma-application-detail"><Summary record={record} />
          <section className="gpma-application-progress"><h2>进度</h2><ol><li><strong>已提交</strong><time>{dateText(record.submittedAt)}</time></li>{record.status === 'withdrawn' && <li><strong>已撤回</strong><time>{dateText(record.updatedAt)}</time></li>}</ol><p>当前节点：{record.status === 'withdrawn' ? '已结束' : '秘书处审核'}</p></section>
        </div>
        <div className="application-form-actions"><a className="member-secondary" href="/?page=applications">返回列表</a>{record.status === 'submitted' && <button className="member-secondary" type="button" onClick={() => withdraw(record)}>撤回申请</button>}</div>
      </> : <>

        <div className="gpma-apps-table-wrap">
          <table className="gpma-apps-table" role="table" aria-label="申请记录">
            <thead role="rowgroup"><tr role="row">{['申请编号', '申请类型', '提交时间', '当前状态', '当前节点', '操作'].map(label => <th key={label} scope="col" role="columnheader">{label}</th>)}</tr></thead>
            <tbody role="rowgroup">{visible.length ? visible.map(item => (
              <tr key={item.id} role="row">
                <td role="cell" data-field="number" className={item.number ? 'col-code' : 'col-empty'}><span className="gpma-mobile-cell-label" aria-hidden="true">申请编号</span><span>{item.number || '—'}</span></td>
                <td role="cell" data-field="type" className="col-type">{applicationTypes[item.type]?.title || item.type}</td>
                <td role="cell" data-field="time" className={item.submittedAt ? 'col-time' : 'col-empty'}><span className="gpma-mobile-cell-label" aria-hidden="true">提交时间</span><span>{dateText(item.submittedAt)}</span></td>
                <td role="cell" data-field="status"><span className={'gpma-status-badge ' + (item.status === 'submitted' ? 'is-reviewing' : item.status === 'draft' ? 'is-draft' : 'is-done')}><span className="dot" aria-hidden="true" />{applicationStatus(item)}</span></td>
                <td role="cell" data-field="node" className="col-node"><span className="gpma-mobile-cell-label" aria-hidden="true">当前节点</span><span>{item.status === 'draft' ? '草稿' : item.status === 'withdrawn' ? '已结束' : '秘书处审核'}</span></td>
                <td role="cell" data-field="actions"><div className="gpma-action-group">
                  {item.status === 'draft'
                    ? <a className="gpma-action-link" href={formUrl(item.type) + '&id=' + encodeURIComponent(item.id)}>继续填写</a>
                    : <a className="gpma-action-link" href={detailUrl(item.id)}>查看进度</a>}
                  {item.status === 'submitted' && <><span className="gpma-action-sep" aria-hidden="true" /><button type="button" className="gpma-action-link is-danger" onClick={() => withdraw(item)}>撤回</button></>}
                </div></td>
              </tr>
            )) : <tr role="row"><td role="cell" className="gpma-apps-empty" colSpan={6}>暂无申请记录，可点击「新建申请」发起申报。</td></tr>}</tbody>
          </table>
        </div>
        {filtered.length > 6 && <SitePagination page={listPage} pageCount={pageCount} onChange={setListPage} label="提交记录分页" />}
        <div className="gpma-app-notice-bar"><Info size={17} weight="fill" aria-hidden="true" /><span>草稿可继续填写。已提交的申请可在审核办结前撤回，修改后重新提交。</span></div>
      </>}
      </section></div></div>{loginPrompt && <LoginPrompt type={loginPrompt} onClose={() => setLoginPrompt(false)} />}</main>{withdrawTarget && <WithdrawDialog record={withdrawTarget} onClose={()=>setWithdrawTarget(null)} onConfirm={confirmWithdraw}/>} {toast && <div className="gpma-result-toast" role="status"><CheckCircle size={20} aria-hidden="true" /><span>{toast}</span><button type="button" aria-label="关闭提示" onClick={() => setToast('')}><X size={16}/></button></div>}<div dangerouslySetInnerHTML={{__html: publicFooter}} /></div>;
}
