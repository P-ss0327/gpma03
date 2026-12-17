import { useEffect, useState } from 'react';
import { CheckCircle, X } from '@phosphor-icons/react';
import { SiteSelect } from './SiteSelect.jsx';
import { saveMember, memberUrl } from './memberAccess.js';
import { profileError } from './personalRegistration.js';
const demo={shortName:'永道科技', founded:'2015',unitType:'企业',industries:['房建','市政'],province:'广东省',city:'广州市',district:'天河区',address:'广州市天河区××路1号5楼',postcode:'510000',officePhone:'020-8888 8888',officeEmail:'office@example.com',website:'https://www.example.com',realName:'张伟',position:'办公室主任',phone:'13800136621',email:'zhangwei@example.com',receiveNotice:true,memberNo:'HY-2026-0031',socialCreditCode:'91440101MA5C8XYZ3Q'};
const reviewKeys=['founded','unitType','province','city','district'];
const cities=['广州市','深圳市','珠海市','佛山市','东莞市','中山市','其他'];
const districts={'广州市':['天河区','越秀区','海珠区','荔湾区','白云区','黄埔区','番禺区','南沙区','花都区','从化区','增城区'],'深圳市':['福田区','罗湖区','南山区','宝安区','龙岗区','龙华区','盐田区','坪山区','光明区']};
export function MemberProfile({member}) {
 const isDemo=['member','user','pending'].includes(member.name);
 const [values,setValues]=useState(()=>({...(isDemo?demo:{}),...member.profile,...member.profile?.pendingReview,unit:member.unit,loginEmail:member.profile?.loginEmail||member.profile?.email||''}));
 const [savedProfile,setSavedProfile]=useState(member.profile||{});
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const [materialNotice,setMaterialNotice]=useState(null);
 const update=(key,value)=>setValues(v=>({...v,[key]:value}));
 const field = (key, label, {locked=false, required=false, wide=false, type='text', placeholder=''}={}) => locked ? (
   <div className={'gpma-reg-field'+(wide?' gpma-prof-wide':'')}>
     <span className="gpma-reg-label">{label}</span>
     <span className="gpma-prof-fixed-value">{values[key] || '—'}</span>
   </div>
 ) : (
   <label className={'gpma-reg-field'+(wide?' gpma-prof-wide':'')}>
     <span className="gpma-reg-label">{label}{required&&<b aria-hidden="true"> *</b>}</span>
     <span className="gpma-reg-control"><input aria-label={label} type={type} value={values[key]??''} required={required} placeholder={placeholder} onChange={event=>update(key,event.target.value)}/></span>
   </label>
 );
 const select = (key, label, options) => (
   <div className="gpma-reg-field">
     <span className="gpma-reg-label">{label}<b aria-hidden="true"> *</b></span>
     <div className="gpma-reg-control"><SiteSelect value={values[key]||''} aria-label={label} required onChange={event=>update(key,event.target.value)}><option value="">请选择</option>{options.map(option=><option key={option}>{option}</option>)}</SiteSelect></div>
   </div>
 );
 useEffect(() => {
   if (!message) return;
   const timer = setTimeout(() => setMessage(''), 4500);
   return () => clearTimeout(timer);
 }, [message]);
 useEffect(() => {
   if (!materialNotice) return;
   const timer = setTimeout(() => setMaterialNotice(null), 4500);
   return () => clearTimeout(timer);
 }, [materialNotice]);
 function save(e){e.preventDefault();setMaterialNotice(null);setError('');if(!values.unitType||!values.province||!values.city||!values.district){setError('请选择单位类型及注册地区。');return;}const invalid=profileError(values);if(invalid){setError(invalid);return;}try{
   const {loginEmail,...editable}=values;const previous=savedProfile;const pendingReview={};reviewKeys.forEach(k=>{if(editable[k] !== (previous[k]??(isDemo?demo[k]:undefined))){pendingReview[k]=editable[k];editable[k]=previous[k]??(isDemo?demo[k]:'');}});
   const needsReview = Object.keys(pendingReview).length > 0;
   const lastModifiedBy = {
     position: previous.position || (isDemo ? demo.position : '会员'),
     name: previous.realName || (isDemo ? demo.realName : member.name),
     action: needsReview ? '提交审核' : '保存资料',
   };
   const profile={...previous,...editable,unit:member.unit,loginEmail,lastModified:new Date().toISOString(),lastModifiedBy,pendingReview};
   const next={...member,profile};saveMember(next);const accounts=JSON.parse(sessionStorage.getItem('gpma-demo-accounts')||'{}');accounts[member.name]={...accounts[member.name],unit:member.unit,profile};sessionStorage.setItem('gpma-demo-accounts',JSON.stringify(accounts));setSavedProfile(profile);setMessage(needsReview?'资料已保存，需审核字段已记录（演示）。':'会员资料已保存。');
 }catch{setError('保存失败，请重试。')}}
 return <section className="news-page-content member-page-content gpma-profile-v2-card" aria-labelledby="member-profile-title">
   <header className="gpma-prof-header"><h1 id="member-profile-title">会员资料</h1><a className="gpma-prof-pwd-link" href={memberUrl('change-password')}>修改密码</a></header>
   <div className="gpma-prof-body">
     <form onSubmit={save} className="gpma-prof-form">
       <h2 className="gpma-prof-section-title">账号与登录</h2>
       <div className="gpma-reg-grid">{field('loginEmail','登录邮箱',{locked:true})}{field('memberNo','单位编号',{locked:true})}</div>
       <h2 className="gpma-prof-section-title">单位基本信息</h2>
       <div className="gpma-reg-grid">
         {field('unit','单位全称',{locked:true,wide:true})}
         {field('shortName','单位简称',{placeholder:'请输入单位简称'})}
         {field('socialCreditCode','统一社会信用代码',{locked:true})}
         {field('founded','成立年份',{placeholder:'如：2015'})}
         {select('unitType','单位类型',['企业','事业单位','社会团体','其他'])}
         <div className="gpma-reg-field gpma-prof-wide">
           <span className="gpma-reg-label">所属行业 / 主营业务</span>
           <div className="gpma-industry-options">{['房建','市政','交通','水利','机电','咨询','其他'].map(industry=><button key={industry} type="button" aria-pressed={(values.industries||[]).includes(industry)} onClick={()=>setValues(current=>{
             const selected=current.industries||[];
             return {...current,industries:selected.includes(industry)?selected.filter(value=>value!==industry):[...selected,industry]};
           })}>{industry}</button>)}</div>
         </div>
         <div className="gpma-reg-field gpma-prof-wide">
           <span className="gpma-reg-label">注册地区<b aria-hidden="true"> *</b></span>
           <div className="gpma-region-selects">{[['province','省份',['广东省','其他省份']],['city','城市',cities],['district','区县',districts[values.city]||['市辖区','其他']]].map(([key,label,options])=>(
             <SiteSelect key={key} aria-label={label} value={values[key]||''} onChange={event=>{
               const value=event.target.value;
               setValues(current=>({...current,[key]:value,...(key==='province'?{city:'',district:''}:key==='city'?{district:''}:{})}));
             }}><option value="">请选择</option>{options.map(option=><option key={option}>{option}</option>)}</SiteSelect>
           ))}</div>
         </div>
         {field('address','详细地址',{placeholder:'请输入单位详细地址'})}
         {field('postcode','邮政编码',{placeholder:'请输入6位邮政编码'})}
       </div>
       <h2 className="gpma-prof-section-title">单位联系方式</h2>
       <div className="gpma-reg-grid">{field('officePhone','单位总机电话',{placeholder:'如：020-8888 8888'})}{field('officeEmail','单位邮箱',{type:'email',placeholder:'请输入单位公共邮箱'})}{field('website','单位官网网址',{wide:true,type:'url',placeholder:'如 https://www.example.com'})}</div>
       <h2 className="gpma-prof-section-title">主联系人信息</h2>
       <div className="gpma-reg-grid">{field('realName','联系人姓名',{required:true,placeholder:'请输入联系人姓名'})}{field('position','联系人职务',{required:true,placeholder:'请输入联系人职务'})}{field('phone','联系人手机号',{required:true,type:'tel',placeholder:'请输入11位手机号'})}{field('email','联系人邮箱',{required:true,type:'email',placeholder:'填写接收审核与通知的邮箱'})}</div>
       <h2 className="gpma-prof-section-title">通知偏好</h2>
       <div className="gpma-reg-grid gpma-prof-notify-row">
         {field('noticeEmail','接收通知邮箱',{type:'email',placeholder:'留空则默认发送至联系人邮箱'})}
         <div className="gpma-reg-field"><span className="gpma-reg-label">接收协会通知邮件</span><div className="gpma-prof-switch-wrap"><button type="button" role="switch" aria-label="接收协会通知邮件" aria-checked={values.receiveNotice!==false} className="gpma-profile-switch" onClick={()=>update('receiveNotice',values.receiveNotice===false)}><span/></button><span className="gpma-prof-switch-text">{values.receiveNotice!==false?'已开启':'已关闭'}</span></div></div>
       </div>
       {error&&<p role="alert" className="member-form-error">{error}</p>}
       <div className="gpma-login-tip gpma-prof-tip">单位编号由协会生成，登录邮箱、单位编号、单位全称及统一社会信用代码如需变更请联系协会秘书处。成立年份、单位类型或注册地区变更需审核。联系人手机号仅协会内部可见。营业执照等纸质材料由协会线下收取。<button type="button" className="gpma-prof-material-toggle" onClick={()=>{setMessage('');setMaterialNotice({text:'请联系秘书处索取材料清单与接收地址'});}}>查看材料清单</button></div>
       <div className="gpma-prof-save-bar">
         <button className="member-primary gpma-prof-save-btn" type="submit">保 存</button>
         <span className="gpma-prof-last-mod">
           上次修改：{savedProfile.lastModified ? new Date(savedProfile.lastModified).toLocaleString('zh-CN', {hour12:false, timeZone:'Asia/Shanghai'}) : '—'}
           {savedProfile.lastModified && savedProfile.lastModifiedBy && <>（{savedProfile.lastModifiedBy.position} · {savedProfile.lastModifiedBy.name} · {savedProfile.lastModifiedBy.action}）</>}
         </span>
       </div>
     </form>
   </div>
   {materialNotice && <div className="gpma-result-toast" role="status">{materialNotice.text}<button type="button" aria-label="关闭提示" onClick={()=>setMaterialNotice(null)}><X size={16} aria-hidden="true"/></button></div>}
   {message&&<div className="gpma-result-toast" role="status"><CheckCircle size={20}/>{message}<button aria-label="关闭提示" onClick={()=>setMessage('')}><X size={16}/></button></div>}
 </section>;
}
