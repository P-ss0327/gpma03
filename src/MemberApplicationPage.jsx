import { publicFooter } from './publicFooter.js';
import { SiteBreadcrumb } from './SiteBreadcrumb.jsx';
import { PublicSiteHeader } from './PublicSiteHeader.jsx';
import { SiteSidebar } from './SiteSidebar.jsx';
import { memberNavigation } from './memberNavigation.js';
import { memberUrl } from './memberAccess.js';
import '../public/live-site/_next/static/chunks/14wuzaycbuy_m.css';
import '../public/live-site/_next/static/chunks/3gz2ulsj5zct1.css';
import '../public/live-site/_next/static/chunks/2scl0nq9je__z.css';
import './membership.css';
import './memberApplication.css';

export function App() {
  document.title = '会员申请 | 广东省项目管理协会';
  const returnTo = '/?page=member-join';
  return <div className="sections-root member-page">
    <PublicSiteHeader activePage="会员服务" />
    <main className="sections-main">
      <div className="news-page-main">
        <SiteBreadcrumb>
          <a href="/">首页</a><span>›</span><a href="/?page=member-application">会员服务</a><span>›</span><strong>会员申请</strong>
        </SiteBreadcrumb>
        <div className="news-page-layout">
          <SiteSidebar title="会员服务" items={memberNavigation()} value="membership" />
          <section className="news-page-content member-page-content member-application-content" aria-labelledby="member-application-title">
            <header><h1 id="member-application-title">会员申请</h1></header>
            <div className="member-application-copy">
              <p><strong>入会条件：</strong>依法登记、承认并遵守本会章程、从事项目管理相关业务的企事业单位，可申请成为单位会员。</p>
              <p><strong>申请方式：</strong>① 在线注册会员账号（注册后需协会审核）→ 登录 → 填写在线申请；② 或下载《入会申请表》填写盖章后报送协会秘书处。</p>
              <p><strong>会员权益：</strong>参加协会活动、获取标准与资料、参与评价评优、在官网展示会员风采等。</p>
            </div>
            <div className="member-application-actions">
              <a className="member-primary" href={returnTo}>在线申请入会 <span aria-hidden="true">→</span></a>
              <a className="member-secondary" href={memberUrl('register', returnTo)}>注册会员账号</a>
            </div>
          </section>
        </div>
      </div>
    </main>
    <div dangerouslySetInnerHTML={{__html: publicFooter}} />
  </div>;
}
