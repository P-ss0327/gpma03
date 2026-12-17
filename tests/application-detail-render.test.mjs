import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

test('application detail renders submitted and withdrawn states', async()=>{
  globalThis.location={origin:'https://example.test',pathname:'/',search:'?page=application-detail&id=1'};
  globalThis.sessionStorage={getItem:()=>null};
  const server=await createServer({server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
  try{
    const {ApplicationDetail}=await server.ssrLoadModule('/src/ApplicationDetail.jsx');
    const member={name:'member',unit:'广州永道科技有限公司',profile:{realName:'张伟'}};
    const record={id:'1',type:'science',status:'submitted',number:'DEMO-001',submittedAt:'2026-12-11T01:00:00Z',values:{memberUnit:member.unit,email:'demo@example.com',unit:member.unit,projectName:'测试项目',awardCategory:'科技进步奖',projectCategory:'管理'},attachments:[{id:'f1',name:'附件.pdf',size:1024},{id:'f2',material:'application',name:'科技奖申报表（模板）.docx',size:1024,fromTemplate:true}]};
    for(const status of ['submitted','withdrawn']){
      const html=renderToStaticMarkup(React.createElement(ApplicationDetail,{record:{...record,status},member,onWithdraw:()=>{},onDownload:()=>{}}));
      for(const text of ['办理进度','测试项目','附件.pdf','来自模板','线上提交申请','我的申请',status==='submitted'?'撤回申请':'重新提交申请']) assert.ok(html.includes(text),text);
    }
    const offline=renderToStaticMarkup(React.createElement(ApplicationDetail,{record:{...record,submissionChannel:'offline'},member,onWithdraw:()=>{},onDownload:()=>{}}));
    assert.ok(offline.includes('线下提交申请'));
    globalThis.document={title:''};
    globalThis.location.search='?page=application-catalog';
    globalThis.sessionStorage={getItem:key=>key==='gpma-demo-member'?JSON.stringify(member):null};
    const {App}=await server.ssrLoadModule('/src/ApplicationsPage.jsx');
    const catalog=renderToStaticMarkup(React.createElement(App));
    for(const text of ['会员申请','已登录','查看进度与结果','科技奖申请','办事指南与模板下载','提交方式','申报材料','审批流程','立即申请']) assert.ok(catalog.includes(text),text);
    assert.ok(catalog.includes('gpma-application-guides'));
    assert.ok(!catalog.includes('gpma-catalog-apply-card'));
    globalThis.location.search='?page=member-login';
    globalThis.sessionStorage={getItem:()=>null};
    const {App:MemberApp}=await server.ssrLoadModule('/src/MemberPage.jsx');
    const login=renderToStaticMarkup(React.createElement(MemberApp));
    assert.ok(login.indexOf('gpma-login-actions') < login.indexOf('官网会员账号与后台管理账号互不相通'));
  }finally{await server.close();delete globalThis.location;delete globalThis.sessionStorage;delete globalThis.document;}
});
