import { siteSettings } from '@/lib/site/data';
import { pageMeta } from '@/lib/site/seo';
import { Rich } from '@/components/rich';
import { PageIntro } from '@/components/site/ui';
const title = 'حریم خصوصی';
const description = 'نحوهٔ استفاده از اطلاعات فرم مشاوره در وب‌سایت مجید شیمی.';
export function generateMetadata() { return pageMeta('/privacy',title,description); }
export default async function Privacy() {
  const {site} = await siteSettings();
  return <><PageIntro title={title} description={description} path="/privacy"/>
    <article className="ps-container ps-section ps-reading"><Rich value={site.body}/></article></>;
}
