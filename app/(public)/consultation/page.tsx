import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { section } from '@/lib/site/data';
import { grades, methods } from '@/lib/site/model';
import { pageMeta } from '@/lib/site/seo';
import { PageIntro, Empty } from '@/components/site/ui';
import { ConsultForm } from '@/components/site/editor-controls';
import { submitConsultation } from './actions';
const title = 'درخواست مشاوره شیمی';
const description = 'درخواست راهنمایی برای یادگیری شیمی، برنامه مطالعاتی و آمادگی امتحان یا کنکور.';
export function generateMetadata() { return pageMeta('/consultation',title,description); }
export default async function ConsultationPage() {
  const categories = await section('category',100);
  return <><PageIntro title={title} description={description} path="/consultation"/>
    <div className="ps-container ps-section ps-form-layout">
      {categories.length ? <ConsultForm action={submitConsultation}>
        <input type="hidden" name="requestKey" value={randomUUID()}/>
        <div className="ps-trap" aria-hidden="true"><label>نشانی وب<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
        <label>نام و نام خانوادگی<input name="fullName" autoComplete="name" required maxLength={100}/></label>
        <label>شماره همراه<input name="phone" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" required maxLength={32}/></label>
        <label>پایه تحصیلی<select name="grade" required defaultValue=""><option value="" disabled>انتخاب کنید</option>{Object.entries(grades).map(([key,title])=><option key={key} value={key}>{title}</option>)}</select></label>
        <label>نوع مشاوره<select name="category" required defaultValue=""><option value="" disabled>انتخاب کنید</option>{categories.map(c=><option key={c.id} value={c.slug}>{c.title}</option>)}</select></label>
        <label>هدف تحصیلی<input name="goal" required maxLength={300}/></label>
        <label>روش ارتباطی ترجیحی<select name="method" required defaultValue=""><option value="" disabled>انتخاب کنید</option>{Object.entries(methods).map(([key,title])=><option key={key} value={key}>{title}</option>)}</select></label>
        <label className="ps-form-wide">توضیحات تکمیلی (اختیاری)<textarea name="details" rows={4} maxLength={1200}/></label>
        <label className="ps-consent ps-form-wide"><input type="checkbox" name="consent" required/> با استفاده از اطلاعات این فرم برای پیگیری درخواست موافقم.</label>
      </ConsultForm> : <Empty>ثبت درخواست در حال حاضر در دسترس نیست.</Empty>}
      <aside className="ps-card ps-note"><ShieldCheck size={26} aria-hidden="true"/><h2>حریم خصوصی شما</h2>
        <p>اطلاعات فرم فقط برای پیگیری درخواست استفاده می‌شود. از نوشتن اطلاعات محرمانه خودداری کنید.</p><Link className="ps-text-link" href="/privacy">سیاست حریم خصوصی</Link>
      </aside>
    </div></>;
}
