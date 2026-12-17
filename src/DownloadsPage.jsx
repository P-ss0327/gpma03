import { ActionDialog } from './ActionDialog.jsx';
import { useDialogViewport } from './useDialogViewport.js';
import { publicFooter } from './publicFooter.js';
import { SiteBreadcrumb } from './SiteBreadcrumb.jsx';
import { previewTarget } from './filePreview.js';
import { PublicSiteHeader } from './PublicSiteHeader.jsx';
import { canAccess, readMember, memberUrl, PENDING_KEY } from './memberAccess.js';
import { SitePagination } from './SitePagination.jsx';
import { DownloadFileRow } from './DownloadFileRow.jsx';
import { DownloadSearchPanel } from './DownloadSearchPanel.jsx';
import { parseDownloadFilters, updateDownloadFilters, filterDownloadFiles, sortDownloadFiles, downloadDisplayCategory } from './downloadFilters.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, X } from '@phosphor-icons/react';
import { downloadFiles } from './downloadData.js';
import referenceFiles from './downloadReferenceData.json';
import '../public/live-site/_next/static/chunks/14wuzaycbuy_m.css';
import '../public/live-site/_next/static/chunks/3gz2ulsj5zct1.css';
import '../public/live-site/_next/static/chunks/2scl0nq9je__z.css';
import './downloads.css';

const PAGE_SIZE = 7;
const catalogFiles = [...referenceFiles, ...downloadFiles];
function readFilters() {
  const sort = new URLSearchParams(location.search).get('sort');
  return { ...parseDownloadFilters(location.search), sort: ['size','name'].includes(sort) ? sort : 'newest' };
}
export function App() {
  const [filters, setFilters] = useState(readFilters);
  const [preview, setPreview] = useState(null);
  const [gate, setGate] = useState(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    document.title = '相关下载 | 广东省项目管理协会';
    const restore = () => { const next = readFilters(); setFilters(next); };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  const counts = useMemo(() => catalogFiles.reduce((result,file) => {
    const category = downloadDisplayCategory(file);
    result[category] = (result[category] || 0) + 1;
    return result;
  }, {'全部资料': catalogFiles.length}), []);
  const filtered = useMemo(() => sortDownloadFiles(filterDownloadFiles(catalogFiles, {...filters, useDisplayCategories:true}), filters.sort), [filters]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  function update(patch, replace = false) {
    const next = updateDownloadFilters(filters, patch);
    setFilters(next); setMessage('');
    const url = new URL(location.href);
    url.searchParams.set('page', 'downloads');
    for (const [key, value] of Object.entries({ category: next.category === '全部资料' ? '' : next.category, keyword: next.keyword, year: next.year, sort: next.sort === 'newest' ? '' : next.sort, p: next.page === 1 ? '' : next.page })) {
      if (value) url.searchParams.set(key, String(value)); else url.searchParams.delete(key);
    }
    if (url.href !== location.href) window.history[replace ? 'replaceState' : 'pushState']({}, '', url);
  }
  function perform(file, action) {
    if (file.referenceOnly) {
      if (action === 'preview' && file.previewParagraphs?.length) setPreview({file});
      return;
    }
    if (!canAccess(file, readMember())) { setGate({ file, action }); return; }
    if (action === 'preview') {
      const target = previewTarget(file);
      if (target) setPreview({file, target});
      else setMessage('此格式暂不支持在线预览，请下载后查看。');
    }
    else {
      const link = document.createElement('a'); link.href = file.url; link.download = file.filename;
      document.body.append(link); link.click(); link.remove();
      setMessage(`已发起下载：${file.title}（演示文件）`);
    }
  }
  useEffect(() => {
    const pending = sessionStorage.getItem(PENDING_KEY);
    if (!pending) return;
    sessionStorage.removeItem(PENDING_KEY);
    try { const { id, action } = JSON.parse(pending); const file = downloadFiles.find(f => f.id === id); if (file && ['preview', 'download'].includes(action)) perform(file, action); } catch { /* Discard stale prototype actions. */ }
  }, []);
  return <div className="sections-root dl-root">
    <PublicSiteHeader />
    <main className="sections-main"><div className="news-page-main">
      <SiteBreadcrumb><a href="/">首页</a><span>›</span><strong aria-current="page">相关下载</strong></SiteBreadcrumb>
      <div className="news-page-layout dl-single-layout">
        <section className="news-page-content dl-content" aria-labelledby="downloads-title">
          <header className="dl-compact-heading"><h1 id="downloads-title">相关下载</h1><span>申请表格、办事指南、通知及政策资料</span><span className="dl-file-count" aria-live="polite">{filtered.length === catalogFiles.length ? '共 '+catalogFiles.length : '已筛选 '+filtered.length+' / '+catalogFiles.length} 个文件</span></header>
          <DownloadSearchPanel filters={filters} counts={counts} onUpdate={update} onSearch={keyword => update({keyword}, true)} />
          <ul className="dl-file-list" aria-label="下载文件列表">{visible.map(file => <DownloadFileRow key={file.id} file={file} onPreview={file => perform(file, 'preview')} onDownload={file => perform(file, 'download')} />)}</ul>
          {!visible.length && <div className="dl-empty"><FileText size={36} aria-hidden="true"/><h2>未找到符合条件的文件</h2><button type="button" className="member-secondary" onClick={() => update({category:'全部资料', year:'', keyword:'', sort:'newest'})}>重置全部筛选</button></div>}
          {pageCount > 1 && <div className="dl-list-bottom"><SitePagination page={page} pageCount={pageCount} onChange={page => update({ page })} label="文件分页" /></div>}
          <p className="gpma-login-tip">公开资料可直接下载。已填写盖章的申报材料请通过 <a href="/?page=application-catalog">在线申请</a> 提交。</p>
          <p className="dl-download-status" role="status">{message}</p>
        </section>
      </div>
    </div></main>
    <div dangerouslySetInnerHTML={{ __html: publicFooter }} />
    {preview && <ActionDialog title={(preview.file.referenceOnly ? '原型预览 — ' : '在线预览 — ') + preview.file.title} wide variant="dl-file-preview-dialog" onClose={() => setPreview(null)}>
      {preview.target
        ? <iframe src={preview.target} title={preview.file.title} sandbox="" />
        : <div className="dl-reference-preview">{preview.file.previewParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
      <div className="award-login-dialog-actions">
        <button type="button" className="member-secondary" onClick={() => setPreview(null)}>关闭</button>
        {preview.target && <button type="button" className="member-primary" onClick={() => perform(preview.file, 'download')}>下载原文件</button>}
      </div>
    </ActionDialog>}
    {gate && <MemberGate request={gate} onClose={() => setGate(null)} />}
  </div>;
}

function MemberGate({ request, onClose }) {
  useDialogViewport();
  const dialog = useRef(null);
  const member = readMember();
  const pending = member?.status === 'pending';
  const applicantTemplate = Boolean(request.file.templateFor?.length);
  useEffect(() => { const previous=document.activeElement;const overflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.current.showModal();dialog.current.querySelector('h2')?.focus({preventScroll:true});return ()=>{document.body.style.overflow=overflow;previous?.focus({preventScroll:true});}; }, []);
  function remember() { sessionStorage.setItem(PENDING_KEY, JSON.stringify({id: request.file.id, action: request.action})); }
  return <dialog ref={dialog} className="dl-preview member-gate" aria-labelledby="member-gate-title" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="dl-preview-heading"><div><span>{applicantTemplate ? '申请模板' : '会员专享资料'}</span><h2 id="member-gate-title" tabIndex={-1}>{applicantTemplate ? '请登录后下载申请模板' : pending ? '入会申请审核中' : member ? '该资料仅限协会会员使用' : '请登录后使用会员资料'}</h2></div><button type="button" aria-label="关闭会员提示" onClick={onClose}><X size={24} /></button></div>
    <div className="member-gate-body"><strong>{request.file.title}</strong><p>{applicantTemplate ? '登录后即可获取当前事项的申请模板，无需额外取得协会会员资格。' : pending ? '您的入会申请正在审核，审核通过后可预览和下载此资料。' : member ? '您已注册用户账号，尚未取得协会会员资格。申请入会并审核通过后，可预览和下载此资料。' : '该资料仅限有效协会会员预览和下载。已有账号请登录，尚无账号可先注册。'}</p><div className="member-gate-actions">{!member ? <><a className="member-primary" href={memberUrl('login')} onClick={remember}>用户登录</a><a className="member-secondary" href={memberUrl('register')} onClick={remember}>用户注册</a></> : <a className="member-primary" href={memberUrl('join')} onClick={remember}>{pending ? '查看入会进度' : '申请入会'}</a>}<button className="member-text-button" type="button" onClick={onClose}>继续浏览</button></div></div>
  </dialog>;
}
