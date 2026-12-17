import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import { Bell, X, CaretUp, CaretDown, Info } from '@phosphor-icons/react';
import { loadSiteAnnouncements, noticeTone, noticeBarKey, noticeReadKey, popupPresentation } from './siteAnnouncement.js';
import './siteAnnouncement.css';

const popupSessionCookie = 'gpma_notice_shown';

export function SiteAnnouncement() {
  const [notices,setNotices] = useState([]);
  const [hidden,setHidden] = useState([]);
  const [expanded,setExpanded] = useState(false);
  const [mobileExpanded,setMobileExpanded] = useState(false);
  const [popup,setPopup] = useState(null);
  const [toast,setToast] = useState('');
  useEffect(()=>{
    const params=new URLSearchParams(location.search);
    const force=params.get('noticePreview')==='1';
    if(!force&&(params.has('edit')||params.has('qa')))return;
    const controller=new AbortController();
    loadSiteAnnouncements(controller.signal).then(items=>{
      if(controller.signal.aborted)return;
      setNotices(items);
      const candidate = items.find(notice => notice.popup);
      if (candidate && params.get('page') !== 'notice-detail') {
        let showPopup = true;
        try {
          if (!force) {
            showPopup = !document.cookie.split(';').some(cookie => cookie.trim() === popupSessionCookie + '=1');
            if (showPopup) {
              // No expiry: all site tabs share this flag until the browser session ends.
              document.cookie = popupSessionCookie + '=1; Path=/; SameSite=Lax' +
                (location.protocol === 'https:' ? '; Secure' : '');
            }
          }
        } catch { /* Display when browser storage is unavailable. */ }
        if (showPopup) setPopup(candidate);
      }
      try {
        if(force)items.forEach(n=>sessionStorage.removeItem(noticeBarKey(n)));
        setHidden(items.filter(n=>sessionStorage.getItem(noticeBarKey(n))==='1').map(n=>n.id));
      }catch{}
    }).catch(()=>{});
    return ()=>controller.abort();
  },[]);
  function closeBar(n){try{sessionStorage.setItem(noticeBarKey(n),'1')}catch{}setHidden(v=>[...v,n.id]);}
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),4500);return()=>clearTimeout(timer)},[toast]);
  function closePopup(n){
    try{localStorage.setItem(noticeReadKey(n.id),'1')}catch{try{sessionStorage.setItem(noticeReadKey(n.id),'1')}catch{}}
    setPopup(null);
    setToast('公告已关闭，本次浏览器会话内不再弹出。');
  }
  const bars=notices.filter(n=>!hidden.includes(n.id));
  const popupView=popup?popupPresentation(popup):null;
  const rows=expanded?bars:bars.slice(0,1);
  const masthead=document.querySelector('.masthead');
  const detailUrl=n=>'/?page=notice-detail&id='+encodeURIComponent(n.id);
  return <>{masthead&&rows.length>0&&createPortal(<div className="gpma-notice-bar" style={{height:37*rows.length}}><div className="gpma-notice-stack">
    {rows.map((n,i)=><div key={n.id} className={'gpma-notice-fixed '+noticeTone(n)}><div className="shell">
      <Bell size={16} aria-hidden="true"/><span>{n.label}</span><strong title={n.title}>{n.title}{n.example?'（演示）':''}</strong>
      <a href={detailUrl(n)}>查看详情</a><a className="gpma-all-notices" href="/?page=messages">全部公告</a>
      {i===0&&bars.length>1&&<button type="button" className="gpma-more-notices" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'收起':'另 '+(bars.length-1)+' 条'} {expanded?<CaretUp size={12}/>:<CaretDown size={12}/>}</button>}
      <button type="button" aria-label={'关闭'+n.title} onClick={()=>closeBar(n)}><X size={16}/></button>
    </div></div>)}
    </div></div>,masthead)}
    {popup&&<aside key={popup.id} className={`site-announcement site-announcement-enter gpma-text-notice ${noticeTone(popup)}${mobileExpanded?' mobile-notice-expanded':''}`} aria-labelledby="site-announcement-title">
      <div className="site-announcement-header">
        <button type="button" className="notice-mobile-toggle" aria-expanded={mobileExpanded} aria-controls="notice-mobile-content" onClick={()=>setMobileExpanded(!mobileExpanded)}><span className="site-announcement-dot"/><span>{popupView.header}</span><CaretUp size={16} className="notice-state-icon"/></button>
        <div><span className="site-announcement-dot"/><span>{popupView.header}</span></div>
        <button type="button" aria-label="关闭公告弹窗" onClick={()=>closePopup(popup)}><X size={18}/></button>
      </div>
      <div className="site-announcement-content" id="notice-mobile-content">
        {popupView.urgent&&<span className="gpma-popup-urgent-tag"><span aria-hidden="true"/>{popup.label}</span>}
        <h2 id="site-announcement-title">{popup.title}{popup.example?'（演示）':''}</h2>
        <div className="site-announcement-body">{popupView.body}</div>
        {popupView.time&&<div className={'gpma-popup-time '+(popupView.urgent?'is-red':'is-brand')}>{popupView.timeLabel}：{popupView.time}</div>}
        <div className="gpma-notice-dismiss-hint"><Info size={12} aria-hidden="true"/><span>本次浏览器会话仅提醒一次</span></div>
      </div>
      <footer className="gpma-notice-footer"><div className="gpma-notice-actions"><a className="member-secondary" href={popup.linkUrl||detailUrl(popup)}>查看详情</a><button className="member-primary" type="button" onClick={()=>closePopup(popup)}>我知道了</button></div></footer>
    </aside>}
    {toast&&createPortal(<div className="gpma-notice-read-toast" role="status">{toast}</div>,document.body)}
  </>;
}
