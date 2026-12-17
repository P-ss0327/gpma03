import { Info } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { DatedListRow } from './DatedListRow.jsx';
import { awardArticles, awardArticleUrl } from './awardContent.js';
import './articleNavigation.css';

const COMMENT_KEY = 'gpma-award-pending-comments';
const COMMENT_LIMIT = 300;

function readPendingComments() {
  const comments = JSON.parse(localStorage.getItem(COMMENT_KEY) || '[]');
  return Array.isArray(comments) ? comments : [];
}

export function AwardArticles({section, article, onToast}) {
  const entries=awardArticles[section] || [];
  const index=entries.findIndex(item=>item.id===article);
  const current=entries[index];
  const [comment,setComment]=useState('');
  const [name,setName]=useState('');
  const [feedback,setFeedback]=useState('');
  const [expanded,setExpanded]=useState(true);
  const [pendingComments,setPendingComments]=useState(() => {
    try { return readPendingComments(); } catch { return []; }
  });
  const commentInput=useRef(null);
  const commentTrigger=useRef(null);
  const focusOnToggle=useRef(false);
  useEffect(() => {
    if (!focusOnToggle.current) return;
    focusOnToggle.current=false;
    (expanded ? commentInput : commentTrigger).current?.focus();
  }, [expanded]);
  function toggleComposer(open) {
    focusOnToggle.current=true;
    setExpanded(open);
  }
  const visibleComments=pendingComments.filter(item => item?.article === current?.id && typeof item.content === 'string').reverse();
  const navigate=(i)=>{if(entries[i]) location.href=awardArticleUrl(section,entries[i].id);};
  const submit=(event)=>{
    event.preventDefault();
    if (!comment.trim()) {
      setFeedback('请先输入评论内容。');
      commentInput.current?.focus();
      return;
    }
    try {
      const pending=readPendingComments();
      pending.push({article:current.id,content:comment.trim(),name:name.trim() || '匿名会员',status:'pending',createdAt:new Date().toISOString()});
      localStorage.setItem(COMMENT_KEY,JSON.stringify(pending));
      setPendingComments(pending);
      setComment('');
      setFeedback('');
      onToast('评论已保存在当前浏览器（演示）。');
    } catch { setFeedback('评论保存失败，请重试。'); }
  };
  if(!current) return <div className="gpma-award-news">{entries.map(item=><DatedListRow key={item.id} {...item} href={awardArticleUrl(section,item.id)}/>)}</div>;
  return <article className="gpma-award-article">
    <header className="gpma-award-article-heading"><h1 id="application-page-title">{current.title}</h1><p>发布时间：{current.date}　点击数：120 <span>· 演示</span></p></header>
    <div className="gpma-award-article-body">
      <p>{current.summary}</p><p>协会将持续做好会员服务与行业交流工作，相关进展请关注本栏目后续发布。</p><p>具体安排与申报要求详见正式通知，如有疑问可与协会秘书处联系。</p><p>如需转载，请注明来源：广东省项目管理协会。</p>
    </div>
    <nav className="news-detail-nav gpma-award-adjacent" aria-label="相邻文章">
      <button disabled={index===0} onClick={()=>navigate(index-1)}><span><img src="/assets/chevron-left.svg" alt=""/></span>上一篇：{entries[index-1]?.title||'已是第一篇'}</button>
      <button disabled={index===entries.length-1} onClick={()=>navigate(index+1)}><span><img src="/assets/chevron-right.svg" alt=""/></span>下一篇：{entries[index+1]?.title||'已是最后一篇'}</button>
    </nav>
    <section className="gpma-award-related"><h2>相关阅读</h2>{entries.filter(item=>item.id!==current.id).map(item=><DatedListRow key={item.id} title={item.title} date={item.date} href={awardArticleUrl(section,item.id)}/>)}</section>
    <section className="gpma-award-comments" aria-labelledby="award-comments-title">
      <header className="gpma-comment-header">
        <h2 id="award-comments-title">发表评论</h2>
        <span>共 {visibleComments.length} 条留言</span>
        <span className="gpma-comment-audit"><Info size={16} aria-hidden="true" /><span>评论经秘书处审核后公开</span></span>
      </header>
      {expanded ? <form onSubmit={submit}>
        <div className="gpma-comment-editor">
          <textarea ref={commentInput} aria-label="评论内容" placeholder="请输入评论内容，文明发言…" rows={4} maxLength={COMMENT_LIMIT} value={comment} onChange={event => { setComment(event.target.value); setFeedback(''); }} />
          <span className="gpma-comment-count" data-limit={comment.length >= 280}>{comment.length} / {COMMENT_LIMIT}</span>
        </div>
        <div className="gpma-award-comment-actions">
          <label>您的称呼<input placeholder="选填（留空显示为匿名会员）" maxLength={30} value={name} onChange={event => setName(event.target.value)} /></label>
          <div className="gpma-comment-buttons">
            <button type="button" className="member-secondary" onClick={() => toggleComposer(false)}>收起</button>
            <button type="submit" className="member-primary">提交评论</button>
          </div>
        </div>
        {feedback && <p className="gpma-award-comment-feedback" role="status">{feedback}</p>}
      </form> : <div className="gpma-comment-collapsed">
        <button ref={commentTrigger} type="button" className="gpma-comment-trigger" onClick={() => toggleComposer(true)}>写下您的评论或建议，文明发言…</button>
        <button type="button" className="member-primary" onClick={() => toggleComposer(true)}>发表评论</button>
      </div>}
      {visibleComments.length > 0 && <ul className="gpma-comment-list">
        {visibleComments.map((item, index) => {
          const author=typeof item.name === 'string' && item.name.trim() ? item.name : '匿名会员';
          const date=new Date(item.createdAt);
          return <li key={item.createdAt + '-' + index}>
            <div className="gpma-comment-meta">
              <span className="gpma-comment-avatar" aria-hidden="true">{Array.from(author)[0]}</span>
              <strong>{author}</strong><span className="gpma-comment-status">待秘书处审核（本地演示）</span>
              {!Number.isNaN(date.valueOf()) && <time dateTime={item.createdAt}>{date.toLocaleString('zh-CN', {hour12:false})}</time>}
            </div>
            <p>{item.content}</p>
          </li>;
        })}
      </ul>}
    </section>
  </article>;
}
