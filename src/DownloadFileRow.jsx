import { downloadCategoryLabel, downloadDisplayCategory } from './downloadFilters.js';
import { previewTarget } from './filePreview.js';
import { FileText, Eye, DownloadSimple } from '@phosphor-icons/react';

export function DownloadFileRow({ file, onPreview, onDownload }) {
  const previewable = Boolean(previewTarget(file) || file.previewParagraphs?.length);
  const titleAction = previewable ? onPreview : file.url ? onDownload : null;
  return <li className="dl-file-row">
    <span className="dl-file-icon" aria-hidden="true"><FileText size={32} weight="fill" /><small>{file.type}</small></span>
    <div className="dl-file-copy">
      <h2 className="dl-file-title">
        {titleAction ? <button type="button" onClick={() => titleAction(file)}>{file.title}</button> : <span>{file.title}</span>}
      </h2>
      <div className="dl-file-badges">
        <span className="dl-category">{downloadCategoryLabel(downloadDisplayCategory(file))}</span>
        {file.year && <span className="dl-file-year">{file.year}</span>}
        {file.templateFor?.length ? <span className="dl-member-badge">申请模板</span> : file.access === 'member' && <span className="dl-member-badge">会员专享</span>}
      </div>
      {file.summary && <p className="dl-file-summary">{file.summary}</p>}
      <div className="dl-file-meta">
        {file.material && <span>所属材料：{file.material}</span>}
        <span>{file.size}</span>
        <time dateTime={file.date}>更新 {file.date.slice(0, 10)}</time>
        {file.note && <span className="dl-file-note">提示：{file.note}</span>}
      </div>
    </div>
    <div className="dl-actions">
      {previewable && <button type="button" className="dl-action" aria-label={`预览：${file.title}`} onClick={() => onPreview(file)}><Eye size={19} />在线预览</button>}
      <button type="button" className="dl-action dl-download-action" disabled={!file.url}
        title={file.url ? undefined : '附件暂未提供'}
        aria-label={file.url ? `下载：${file.title}` : `下载不可用，附件暂未提供：${file.title}`}
        onClick={() => onDownload(file)}><DownloadSimple size={19} />下载</button>
    </div>
  </li>;
}
