import test from 'node:test';
import assert from 'node:assert/strict';
import {isTemplateAttachment, submissionChannelLabel} from '../src/applicationRecordMeta.js';

test('submission channel supports portal and offline records; legacy records default to online',()=>{
  assert.equal(submissionChannelLabel({submissionChannel:'online'}),'线上提交申请');
  assert.equal(submissionChannelLabel({submissionChannel:'offline'}),'线下提交申请');
  assert.equal(submissionChannelLabel({}),'线上提交申请');
});
test('only template-origin attachments have a label, including renamed files with confirmed origin',()=>{
  assert.equal(isTemplateAttachment({material:'application',name:'科技奖申报表（演示模板）.docx'}),true);
  assert.equal(isTemplateAttachment({material:'application',name:'重新命名.docx',fromTemplate:true}),true);
  assert.equal(isTemplateAttachment({material:'application',name:'科技奖申报表（演示模板）.docx',fromTemplate:false}),false);
  assert.equal(isTemplateAttachment({material:'report',name:'科技奖申报表（演示模板）.docx'}),false);
  assert.equal(isTemplateAttachment({material:'application',name:'送审材料.xlsx'}),false);
});
