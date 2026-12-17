import { downloadCategories } from './downloadData.js';

export const downloadYears = ['2027', '2026', '2025', '2024', '2023', '2022', '常备'];
export const downloadPageCategories = [...downloadCategories.slice(0, 2), '办事指南', ...downloadCategories.slice(2), '章程制度', '其他'];
export const downloadCategoryLabel = category => ({全部资料: '全部', 政策文件: '政策资料'})[category] || category;
export const downloadDisplayCategory = file => file.referenceOnly ? file.category : /章程|管理办法/.test(file.title) ? '章程制度' : /指南|清单|填写说明/.test(file.title) ? '办事指南' : file.category;
const legacyCategories = {
  全部: '全部资料', 政策资料: '政策文件',
  通知公告: '通知文件',
  申报材料: '申请表格', 会员服务: '申请表格', 专家资料: '申请表格',
  标准规范: '政策文件', 政策法规: '政策文件', 团体标准: '政策文件',
  协会文件: '通知文件', 培训资料: '通知文件', 其他资料: '通知文件',
};
export function parseDownloadFilters(search) {
  const params = new URLSearchParams(search);
  const requested = params.get('category');
  const category = legacyCategories[requested] || requested;
  return {
    category: downloadPageCategories.includes(category) ? category : '全部资料',
    keyword: params.get('keyword') || '',
    year: downloadYears.includes(params.get('year')) ? params.get('year') : '',
    page: Math.max(1, parseInt(params.get('p'), 10) || 1),
  };
}
export function updateDownloadFilters(filters, patch) {
  return { ...filters, page: 1, ...patch };
}
export function filterDownloadFiles(files, filters) {
  const keyword = filters.keyword.trim().toLocaleLowerCase();
  return files.filter(file =>
    (filters.category === '全部资料' || (filters.useDisplayCategories ? downloadDisplayCategory(file) : file.category) === filters.category) &&
    (!filters.year || (file.year || file.date.slice(0, 4)) === filters.year) &&
    (!keyword || `${file.title} ${file.category} ${file.tags.join(' ')} ${file.summary || ''} ${file.material || ''} ${file.note || ''}`.toLocaleLowerCase().includes(keyword))
  ).sort((first, second) => second.date.localeCompare(first.date) || String(first.id).localeCompare(String(second.id), undefined, {numeric: true}));
}

export function sortDownloadFiles(files, sort) {
  if (sort === 'newest') return files;
  if (sort === 'name') return [...files].sort((a,b) => a.title.localeCompare(b.title,'zh-CN'));
  if (sort === 'size') {
    const bytes = file => {
      const match = /([\d.]+)\s*(KB|MB|GB|B)/i.exec(file.size || '');
      return match ? Number(match[1]) * 1024 ** ['B','KB','MB','GB'].indexOf(match[2].toUpperCase()) : 0;
    };
    return [...files].sort((a,b) => bytes(b) - bytes(a));
  }
  return files;
}
