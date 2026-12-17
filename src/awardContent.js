export const awardArticles = {
  science: [
    {id:'award-science-2026',title:'关于开展2026年度广东省优秀项目经理（科技奖）评选工作的通知',summary:'面向会员单位开展申报，截止 11 月 30 日。',date:'2026-10-06'},
    {id:'award-science-2025',title:'2025年度科技奖获奖项目公示',summary:'共评出获奖项目 18 项，现予公示。',date:'2026-08-20'},
  ],
  evaluation: [
    {id:'award-evaluation',title:'2026年度广东省项目管理优秀成果评价工作安排',summary:'评价工作分申报、初审、评价、公示四个阶段。',date:'2026-10-09'},
    {id:'award-evaluation-indicators',title:'科技成果评价指标体系说明',summary:'从技术水平、应用效果、经济社会效益三个维度评价。',date:'2026-07-15'},
  ],
  excellence: [
    {id:'award-excellence-2026',title:'2026年度优秀会员单位评选启动',summary:'评选面向全体单位会员，10 月 31 日截止。',date:'2026-09-25'},
    {id:'award-excellence-2025',title:'2025年度优秀项目管理成果名单公布',summary:'共 25 项成果入选。',date:'2026-06-30'},
  ],
};
export const awardArticleUrl = (section,id) => '/?page=award-catalog&section='+section+'&article='+id;
export function findAwardSection(id) { return Object.keys(awardArticles).find(section=>awardArticles[section].some(article=>article.id===id)); }
