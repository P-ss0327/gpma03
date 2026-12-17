// Online submissions are recorded by the portal; offline records can be imported by the back office.
export function submissionChannelLabel(record) {
  return record.submissionChannel === 'offline' ? '线下提交申请' : '线上提交申请';
}
// A renamed attachment can be explicitly marked by the member; otherwise only known
// template filenames indicate its origin. Never label unrelated supporting material.
export function isTemplateAttachment(file, templateFilename = '科技奖申报表（演示模板）.docx') {
  if(file.fromTemplate !== undefined) return file.fromTemplate === true;
  if(file.material !== 'application') return false;
  return [templateFilename, '科技奖申报表（模板）.docx', '已填写的《科技奖申报表》.docx'].includes(file.name);
}
