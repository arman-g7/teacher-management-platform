import Link from 'next/link';
import type { ReactNode } from 'react';
import { Atom, LogIn, Menu, X } from 'lucide-react';
import type { SiteItem } from '@/lib/site/data';

const navigation = [
  ['/', 'صفحه اصلی'], ['/about', 'درباره استاد'], ['/classes', 'کلاس‌ها'],
  ['/question-bank', 'بانک سوالات'], ['/resources', 'جزوه‌ها و منابع'], ['/blog', 'مقالات آموزشی'],
  ['/contact','ارتباط با استاد'],
];
export function PublicShell({site,children,fonts}:{site:SiteItem;children:ReactNode;fonts:string}) {
  const links = navigation.map(([href,title]) => <Link key={href} href={href} prefetch={false}>{title}</Link>);
  return <div className={"public-site " + fonts}>
    <a className="ps-skip" href="#public-main">پرش به محتوا</a>
    <header className="ps-header">
      <div className="ps-container ps-nav-row">
        <Brand site={site}/>
        <nav className="ps-desktop-nav" aria-label="منوی اصلی">{links}</nav>
        <div className="ps-header-actions">
          <Link className="ps-button ps-outline" href="/login"><LogIn size={17} aria-hidden="true"/> ورود به پنل</Link>
          <Link className="ps-button" href="/consultation">درخواست مشاوره</Link>
        </div>
        <details className="ps-mobile-nav">
          <summary aria-label="منوی اصلی"><Menu size={24} className="ps-menu-open"/><X size={24} className="ps-menu-close"/></summary>
          <nav aria-label="منوی موبایل">{links}
            <Link href="/consultation">درخواست مشاوره</Link><Link href="/login">ورود به پنل</Link>
          </nav>
        </details>
      </div>
    </header>
    <main id="public-main">{children}</main>
    <footer className="ps-footer">
      <div className="ps-container ps-footer-top">
        <div><Brand site={site}/><p>{site.summary}</p></div>
        <nav aria-label="پیوندهای پایین صفحه"><Link href="/question-bank">بانک سوالات</Link><Link href="/resources">منابع آموزشی</Link><Link href="/blog">مقالات آموزشی</Link><Link href="/consultation">درخواست مشاوره</Link><Link href="/contact">ارتباط با استاد</Link></nav>
      </div>
      <div className="ps-container ps-footer-bottom">
        <small>© {site.fields.copyright || site.title}</small><Link href="/privacy">حریم خصوصی</Link>
      </div>
    </footer>
  </div>;
}
function Brand({site}:{site:SiteItem}) {
  return <Link href="/" className="ps-brand">
    <span className="ps-logo"><Atom size={25} aria-hidden="true"/></span>
    <span><strong>{site.title}</strong>{site.fields.english && <small lang="en" dir="ltr">{site.fields.english}</small>}</span>
  </Link>;
}
export function ContactDetails({site}:{site:SiteItem}) {
  const {phone,email,telegram,whatsapp,instagram,social,hours,location} = site.fields;
  const links = [[phone && ('tel:' + phone.replace(/[\s-]/g,'')),phone], [email && ('mailto:' + email),email],
    [telegram,'تلگرام'],[whatsapp,'واتس‌اپ'],[instagram,'اینستاگرام'],[social,'شبکه اجتماعی']];
  return <div className="ps-contact-details">
    {links.map(([href,label]) => href ? <a key={href} href={href}><bdi>{label}</bdi></a> : null)}
    {hours && <p>ساعت پاسخ‌گویی · {hours}</p>}{location && <p>محل آموزش · {location}</p>}
  </div>;
}
