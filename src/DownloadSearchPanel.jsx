import { SiteSelect } from './SiteSelect.jsx';
import { ArrowsLeftRight, MagnifyingGlass, X } from '@phosphor-icons/react';
import { downloadYears, downloadCategoryLabel, downloadPageCategories } from './downloadFilters.js';

export function DownloadSearchPanel({ filters, counts, onUpdate, onSearch }) {
  return <div className="dl-compact-toolbar">
    <div className="dl-category-scroll">
      <div className="dl-category-filters" role="group" aria-label="文件分类筛选，可左右滑动查看更多">
        {downloadPageCategories.map(category => <button className="dl-category-filter" type="button" key={category} aria-pressed={filters.category === category} onClick={() => onUpdate({ category })}>
          {downloadCategoryLabel(category)} <span>{counts[category] || 0}</span>
        </button>)}
      </div>
      <div className="dl-swipe-hint" aria-hidden="true"><ArrowsLeftRight size={14}/><span>左右滑动查看更多分类</span></div>
    </div>
    <div className="dl-compact-controls">
      <div className="dl-search-box" role="search">
        <MagnifyingGlass size={16} aria-hidden="true"/>
        <input aria-label="搜索下载文件" type="search" placeholder="搜索文件名或关键字…" value={filters.keyword} onChange={event => onSearch(event.target.value)} />
        {filters.keyword && <button type="button" aria-label="清空关键词" onClick={() => onSearch('')}><X size={15}/></button>}
      </div>
      <SiteSelect aria-label="按年度筛选" value={filters.year} onChange={event => onUpdate({ year: event.target.value })}>
        <option value="">全部年度</option>
        {downloadYears.map(year => <option key={year} value={year}>{year === '常备' ? year : year + ' 年度'}</option>)}
      </SiteSelect>
      <SiteSelect aria-label="排序方式" value={filters.sort} onChange={event => onUpdate({ sort: event.target.value })}>
        <option value="newest">最新发布</option>
        <option value="size">文件大小</option>
        <option value="name">名称排序</option>
      </SiteSelect>
    </div>
  </div>;
}
