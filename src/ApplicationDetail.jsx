import { ActionDialog } from './ActionDialog.jsx';
import { WithdrawDialog } from './WithdrawDialog.jsx';
import { useEffect, useState } from 'react';
import { Check, CheckCircle, FileText, X, ArrowLeft } from '@phosphor-icons/react';
import { PublicSiteHeader } from './PublicSiteHeader.jsx';
import { SiteBreadcrumb } from './SiteBreadcrumb.jsx';
import { SiteSidebar } from './SiteSidebar.jsx';
import { memberNavigation } from './memberNavigation.js';
import { publicFooter } from './publicFooter.js';
import { submissionChannelLabel, isTemplateAttachment } from './applicationRecordMeta.js';
import { applicationTypes, applicationSummaryFields } from './applicationConfig.js';

const dateText = date => date ? new Date(date).toLocaleString('zh-CN',{hour12:false}) : '—';
const sizeText = size => size >= 1048576 ? (size/1048576).toFixed(1)+' MB' : Math.max(1,Math.ceil(size/1024))+' KB';
const nativePreview = file => /\.(pdf|png|jpe?g|webp|gif|txt)$/i.test(file.name);
function AttachmentDialog({file,onClose,onDownload}) {
  const [url,setUrl]=useState('');
  useEffect(()=>{
    if(!file.blob || !nativePreview(file)) return;
    const blobUrl=URL.createObjectURL(file.blob);setUrl(blobUrl);
    return ()=>URL.revokeObjectURL(blobUrl);
  },[file]);
  const image=/\.(png|jpe?g|webp|gif)$/i.test(file.name);
  return <ActionDialog title={file.name} wide onClose={onClose}>
    {url ? image?<img className="gpma-attachment-image" src={url} alt={file.name}/>:<iframe className="gpma-attachment-frame" title={file.name} src={url} sandbox=""/>:<div className="gpma-attachment-fallback"><FileText size={38}/><strong>{file.name}</strong><span>{sizeText(file.size)} · 暂不支持在线预览</span></div>}
    <div className="award-login-dialog-actions"><button className="member-secondary" onClick={onClose}>关闭</button><button className="member-primary" onClick={()=>onDownload(file)}>下载附件</button></div>
  </ActionDialog>;
}

export function ApplicationDetail({record,member,onWithdraw,onDownload,toast,onCloseToast}) {
  const [confirm,setConfirm]=useState(false);
  const [preview,setPreview]=useState(null);
  const withdrawn=record.status==='withdrawn';
  const title=applicationTypes[record.type].title+'详情';
  const sidebar=memberNavigation();
  const values = record.values;
  const fields = record.type === 'science' ? [
    { key: 'memberUnit', label: '会员单位', value: values.memberUnit },
    { key: 'unit', label: '申报单位', value: values.unit },
    { key: 'projectName', label: '项目 / 成果名称', value: values.projectName },
    { key: 'awardCategory', label: '申报类别', value: values.awardCategory },
    { key: 'specialty', label: '专业特长', value: values.specialty || values.projectCategory, wide: true },
  ] : applicationSummaryFields(record).map(field => ({
    ...field,
    label: field.key === 'email' ? '接收审核通知邮箱' : field.label,
    value: values[field.key],
    wide: field.key === 'summary' || field.type === 'textarea',
  }));
  return <div className="sections-root member-page"><PublicSiteHeader activePage="会员服务"/><main className="sections-main"><div className="news-page-main gpma-application-detail-page">
    <SiteBreadcrumb><a href="/">首页</a><span>›</span><a href="/?page=application-catalog">会员服务</a><span>›</span><a href="/?page=applications">我的申请</a><span>›</span><strong>{title}</strong></SiteBreadcrumb>
    <div className="news-page-layout"><SiteSidebar title="会员服务" items={sidebar} value="apply"/>
      <section className="news-page-content application-content gpma-detail-page-content" aria-labelledby="record-title">
        <div className="gpma-record-head"><div><div className="gpma-record-title"><h1 id="record-title">{title}</h1><span className={'member-status '+(withdrawn?'is-withdrawn':'')}>{withdrawn?'已撤回':'审核中'}</span></div><div className="gpma-record-meta"><span>申请编号：<strong>{record.number||'—'}</strong></span><span>提交时间：<strong>{dateText(record.submittedAt)}</strong></span></div></div>
        <div className="gpma-record-actions">{withdrawn ? record.type==='science'&&<a className="member-primary" href={'/?page=application-form&type=science&from='+encodeURIComponent(record.id)}>重新提交申请</a> : <button className="member-secondary gpma-withdraw-btn" type="button" onClick={()=>setConfirm(true)}>撤回申请</button>}<a className="member-secondary" href="/?page=applications"><ArrowLeft size={15}/>返回列表</a></div></div>
        <section className="gpma-record-progress" aria-label="办理进度"><h2>办理进度</h2><ol>
          <li className="done"><span className="gpma-record-step"><Check size={17} weight="bold"/></span><strong>会员提交申请</strong><small>{member.profile?.realName||member.name} · {dateText(record.submittedAt)}</small><span className="gpma-record-channel">{submissionChannelLabel(record)}</span></li>
          <li className={withdrawn?'stopped':'current'}><span className="gpma-record-step">{withdrawn?<X size={16}/>:2}</span><strong>{withdrawn?'秘书处审核 · 已中止':'秘书处审核 · 待处理'}</strong><small>{withdrawn?dateText(record.updatedAt):'秘书处审核员'}</small></li>
          <li className="waiting"><span className="gpma-record-step">3</span><strong>审核结果</strong><small>{withdrawn?'已撤回':'待定'}</small></li>
        </ol></section>
        <section className="gpma-record-section">
          <h2>基本信息</h2>
          <dl className="gpma-record-fields">
            {fields.map(field => <div key={field.key} className={field.wide ? 'wide' : undefined}>
              <dt>{field.label}</dt><dd>{field.value || '—'}</dd>
            </div>)}
          </dl>
        </section>
        <section className="gpma-record-section"><div className="gpma-record-section-head"><h2>附件材料</h2><span>{record.attachments.length} 份</span></div><div className="gpma-detail-files">{record.attachments.length?record.attachments.map(file=><div key={file.id}><FileText size={17}/><span className="gpma-record-file-name">{file.name}{isTemplateAttachment(file)&&<span className="gpma-template-origin">来自模板</span>}</span><small>{sizeText(file.size)}</small><span className="gpma-record-file-status">已提交</span><button className="member-text-button" type="button" onClick={()=>setPreview(file)}>查看</button></div>):<p>暂无附件</p>}</div></section>
      </section>
    </div></div></main>
    {confirm&&<WithdrawDialog record={record} onClose={()=>setConfirm(false)} onConfirm={onWithdraw}/> }
    {preview&&<AttachmentDialog file={preview} onClose={()=>setPreview(null)} onDownload={onDownload}/>}
    {toast&&<div className="gpma-result-toast" role="status"><CheckCircle size={20}/><span>{toast}</span><button type="button" aria-label="关闭提示" onClick={onCloseToast}><X size={16}/></button></div>}
    <div dangerouslySetInnerHTML={{__html:publicFooter}}/>
  </div>;
}
