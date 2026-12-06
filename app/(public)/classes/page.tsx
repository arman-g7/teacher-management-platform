import { section } from '@/lib/site/data';
import { pageMeta } from '@/lib/site/seo';
import { Empty, PageIntro, ServiceCards } from '@/components/site/ui';
import Link from 'next/link';
const title = 'کلاس‌ها و خدمات آموزشی';
const description = 'خدمات تدریس و مشاوره شیمی دبیرستان، امتحان نهایی و کنکور در مجید شیمی.';
export function generateMetadata() { return pageMeta('/classes',title,description); }
export default async function Classes() {
  const items = await section('service',100);
  return <><PageIntro title={title} description={description} path="/classes"/>
    <div className="ps-container ps-section">{items.length ? <ServiceCards items={items}/> :
      <Empty>خدمات قابل ثبت‌نام در این صفحه اعلام می‌شوند. برای پیگیری می‌توانید <Link className="ps-text-link" href="/consultation">درخواست مشاوره</Link> ثبت کنید.</Empty>}
    </div></>;
}
