import Link from 'next/link';
import { siteSettings } from '@/lib/site/data';
import { pageMeta } from '@/lib/site/seo';
import { ContactDetails } from '@/components/site/shell';
import { PageIntro } from '@/components/site/ui';
const title = 'ارتباط با استاد';
const description = 'راه‌های ارتباط با استاد مجید رضایی و ثبت درخواست مشاوره شیمی.';
export function generateMetadata() { return pageMeta('/contact',title,description); }
export default async function Contact() {
  const {site} = await siteSettings();
  return <><PageIntro title={title} description={description} path="/contact"/>
    <section className="ps-container ps-section"><div className="ps-card"><h2>پیگیری کلاس و مشاوره</h2>
      <p>برای پرسش دربارهٔ کلاس یا مشاوره، فرم درخواست را تکمیل کنید.</p>
      <ContactDetails site={site}/><Link className="ps-button" href="/consultation">درخواست مشاوره</Link>
    </div></section></>;
}
