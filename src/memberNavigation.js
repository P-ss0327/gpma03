import { siteNavigation } from './siteNavigation.js';

const memberSection = siteNavigation.find(section => section.label === '会员服务');
const ids = { 在线申请: 'apply', 会员风采: 'showcase', 会员动态: 'news' };

export function memberNavigation() {
  return memberSection.children.map(item => ({ ...item, id: ids[item.label] }));
}
