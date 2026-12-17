import { useEffect, useState } from 'react';
import { Info } from '@phosphor-icons/react';
import { SiteSidebar } from './SiteSidebar.jsx';
import { memberNavigation } from './memberNavigation.js';
import { noticeDeadlineText } from './noticeCenterMeta.js';
import { PublicSiteHeader } from './PublicSiteHeader.jsx';
import { SiteBreadcrumb } from './SiteBreadcrumb.jsx';
import { publicFooter } from './publicFooter.js';
import { loadSiteAnnouncements, noticeTone } from './siteAnnouncement.js';
import { readMember } from './memberAccess.js';
import { listApplications } from './applicationStore.js';
import { applicationTypes } from './applicationConfig.js';
import '../public/live-site/_next/static/chunks/14wuzaycbuy_m.css';
import '../public/live-site/_next/static/chunks/3gz2ulsj5zct1.css';
import '../public/live-site/_next/static/chunks/2scl0nq9je__z.css';

const examples = [
  { id: 'annual-review', label: '到期事项提醒', title: '关于开展2027年度会员单位年检的通知', body: '请会员单位于2027年1月15日18:00前提交年检材料。', date: '2026-12-12', deadline: '2027-01-24 18:00', popup:true, state:'未开始' },
  { id: 'maintenance', label: '紧急事项通知', title: '关于协会官网系统维护停服的通知', body: '维护期间，会员注册、登录、在线申请提交及资料下载暂停。', date: '2026-11-30' },
  { id: 'charter', label: '重要公告', title: '《广东省项目管理协会章程》修订公告', body: '会员代表大会审议通过章程修订案，自2026年11月1日起施行。', date: '2026-11-26', linkUrl: '/?page=about&section=charter', linkText:'查看协会章程' },
  { id: 'science-deadline', label: '到期事项提醒', title: '2026年度广东省优秀项目经理（科技奖）申报即将截止', body: '请于2026年12月9日18:00前提交申报材料。', date: '2026-11-11', linkUrl: '/?page=award-catalog&section=science', linkText:'查看科技奖公告' },
];
const seen = id => `gpma-notice-read:${id}`;

export function App() {
  const params = new URLSearchParams(location.search);
  const detail = params.get('page') === 'notice-detail';
  const member = readMember();
  const [current, setCurrent] = useState([]);
  const [records, setRecords] = useState([]);
  const [tab, setTab] = useState(params.get('tab')==='applications'?'applications':'notices');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    loadSiteAnnouncements(controller.signal).then(setCurrent).catch(() => {}).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    if (member) listApplications(member.name).then(setRecords).catch(() => setError(true));
    return () => controller.abort();
  }, []);
  const notices = [...current, ...examples.filter(item => !current.some(n=>n.id===item.id))].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const awardNotices=[{id:'award-science-2026',label:'科技奖',title:'关于开展2026年度广东省优秀项目经理（科技奖）评选工作的通知',body:'面向会员单位开展申报，具体条件、时间和材料要求以协会正式通知为准。',date:'2026-10-06',linkUrl:'/?page=application-catalog',linkText:'会员申请'},{id:'award-science-2025',label:'科技奖',title:'2025年度科技奖获奖项目公示',body:'获奖项目名单以协会正式发布为准。本页面为展示示例。',date:'2026-08-20'},{id:'award-evaluation',label:'科技评价',title:'关于开展科技成果评价工作的通知',body:'科技评价相关事项以协会正式通知为准。本页面为公告展示示例，不提供在线申报。',date:'2026-10-06'}];
  const notice = [...notices,...awardNotices].find(item => item.id === params.get('id'));
  useEffect(() => {
    if (detail && notice) try { sessionStorage.setItem(seen(notice.id), '1'); } catch {}
  }, [detail, notice?.id]);
  const title = detail ? '公告详情' : '消息通知';
  const sidebar = memberNavigation();
  document.title = `${notice?.title || title} | 广东省项目管理协会`;
  function unread(id) {
    try { return sessionStorage.getItem(seen(id)) !== '1' && localStorage.getItem(seen(id)) !== '1'; } catch { return true; }
  }

  const cardMeta = item => noticeDeadlineText(item.deadline);
  const displayStatus = item => item.state || (item.date && item.date > new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'}) ? '未开始' : '展示中');
  return <div className="sections-root member-page"><PublicSiteHeader activePage="会员服务" />
    <main className="sections-main"><div className="news-page-main gpma-message-main">
      <SiteBreadcrumb><a href="/">首页</a><span>›</span><a href="/?page=application-catalog">会员服务</a><span>›</span>{detail?<><a href="/?page=messages">消息通知</a><span>›</span><strong>公告详情</strong></>:<strong>消息通知</strong>}</SiteBreadcrumb>
      <div className="news-page-layout"><SiteSidebar title="会员服务" items={sidebar}/>
      <section className="news-page-content">
        {detail ? notice ? <article className="gpma-notice-article">
          <header className="gpma-message-detail-head"><div className="gpma-message-title-row"><h1>{notice.title}</h1><span className={'gpma-notice-label '+noticeTone(notice)}>{notice.label}</span><span className="gpma-notice-label gpma-message-subtag">{notice.popup?'弹窗通知':'站内公告'}</span></div>
          <div className="gpma-message-detail-meta">{notice.date&&<span>发布时间：{notice.date}</span>}{notice.displayUntil&&<span>展示至：{notice.displayUntil}</span>}<span>事项截止：{notice.deadline||'长期有效'}</span><span>来源：广东省项目管理协会{notice.example||!current.some(n=>n.id===notice.id)?'（示例）':''}</span></div></header>
          <img src={notice.imageUrl || '/assets/hero-bridge.png'} alt={notice.imageUrl ? notice.imageAlt || '公告配图' : ''} className={notice.imageUrl ? 'gpma-message-cover' : 'gpma-message-cover gpma-message-placeholder'} />
          <div className="gpma-message-body"><p>{notice.body}</p></div>
          <div className="gpma-message-detail-actions"><div className="gpma-message-action-buttons"><a className="member-secondary" href="/?page=messages">返回消息中心</a><a className="member-primary" href={notice.linkUrl||'/?page=application-catalog'}>{notice.linkUrl&&notice.linkText&&notice.linkText!=='查看详情'?notice.linkText:'去「会员申请」'}</a></div><span className="gpma-message-public-tip"><Info size={15} weight="fill"/>公告详情页不需要登录即可查看</span></div>
        </article> : <p className="application-intro" role="status">{loading ? '正在读取公告…' : '未找到公告。'}</p> : <>
          <div className="gpma-message-page-head"><h1>消息通知</h1><p>查看协会公告与我的申请状态通知</p></div>
          <nav className="gpma-message-tabs" aria-label="消息分类">
            <button type="button" aria-pressed={tab === 'notices'} onClick={() => setTab('notices')}>公告 <span>{notices.length}</span></button>
            <button type="button" aria-pressed={tab === 'applications'} onClick={() => setTab('applications')}>我的申请 <span>{records.length}</span></button>
          </nav>
          {tab === 'notices' ? <ul className="gpma-message-list">{notices.map(item => <li key={item.id}>
            <a className={'gpma-message-card '+(unread(item.id)?'':'is-read')} href={`/?page=notice-detail&id=${encodeURIComponent(item.id)}`}>
              <div className="gpma-message-card-head"><div className="gpma-message-title-row"><strong>{item.title}</strong><span className={'gpma-notice-label '+noticeTone(item)}>{item.label}</span></div><span className={'gpma-message-countdown '+(item.deadline?noticeTone(item):'is-muted')}>{cardMeta(item)}</span></div>
              <p>{item.body}</p><div className="gpma-message-meta"><span className={'gpma-message-read '+(unread(item.id)?'':'is-read')}>{unread(item.id)?'● 未读':'已读'}</span><span className="gpma-message-display-status">{displayStatus(item)}{item.popup ? ' / 弹窗提醒' : ''}</span><span>{item.deadline?'截止 '+item.deadline:'发布于 '+item.date}{item.example||!current.some(n=>n.id===item.id)?' · 示例':''}</span></div>
            </a>
          </li>)}</ul> : !member ? <div className="gpma-message-empty"><a href="/?page=member-login&returnTo=%2F%3Fpage%3Dmessages%26tab%3Dapplications">登录后查看申请消息</a></div> : error ? <p role="alert">暂时无法读取申请消息。</p> : records.length ? <ul className="gpma-message-list">{records.map(record => <li key={record.id}>
            <a className="gpma-message-card" href={`/?page=application-detail&id=${encodeURIComponent(record.id)}`}>
            <div className="gpma-message-title-row"><strong>{record.status==='withdrawn'?'已撤回':'已受理'} · {applicationTypes[record.type]?.title}</strong><span className="gpma-notice-label">{record.number}</span></div>
            <p>你的「{applicationTypes[record.type]?.title}」（{record.number}）{record.status==='withdrawn'?'已撤回。':'已提交，当前节点：秘书处审核，预计 3–5 个工作日完成初审（演示）。'}</p><div className="gpma-message-meta"><span>{new Date(record.status==='withdrawn'?record.updatedAt:record.submittedAt).toLocaleString('zh-CN',{hour12:false})}</span><span>站内消息</span>{(record.values?.email||member.profile?.email)&&<span>通知邮箱：{record.values?.email||member.profile?.email}（演示）</span>}</div></a>
          </li>)}</ul> : <div className="gpma-message-empty">暂无申请状态变更通知</div>}
        </>}
      </section></div>
    </div></main><div dangerouslySetInnerHTML={{ __html: publicFooter }} /></div>;
}
