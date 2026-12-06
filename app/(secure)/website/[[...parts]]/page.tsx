import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { rows, sql } from '@/lib/db';
import { jalali } from '@/lib/date';
import { adminItem, adminItems, valueOf, type Search, type SiteItem } from '@/lib/site/data';
import { consultationById, consultationList } from '@/lib/site/consultations';
import { choice, fieldsByKind, grades, kinds, methods, publicKinds, statuses, uuidSchema, type Kind } from '@/lib/site/model';
import { Form } from '@/components/controls';
import { ContentBody } from '@/components/site/library';
import { Hero } from '@/components/site/ui';
import { Editor, SiteUpload } from '@/components/site/editor-controls';
import { deleteContent, deleteMedia, saveContent, updateConsultation } from '../actions';
import './website.css';

const modules = {...kinds,consultations:'درخواست‌های مشاوره',media:'مدیریت رسانه‌ها'};
const base = '/website';
export default async function Website({params,searchParams}:{
  params:Promise<{parts?:string[]}>;searchParams:Promise<Search>;
}) {
  await requireUser('teacher');
  const {parts=[]} = await params;
  const [kind,id,view] = parts;
  if (parts.length > 3 || (kind && !Object.hasOwn(modules,kind))) notFound();
  const query = await searchParams;
  return <div className="stack site-cms">
    <div><Link href={base} className="text-link">مدیریت وب‌سایت</Link><h1>{kind ? modules[kind as keyof typeof modules] : 'مدیریت وب‌سایت مجید شیمی'}</h1></div>
    <nav className="row site-cms-tabs" aria-label="بخش‌های مدیریت وب‌سایت">
      {Object.entries(modules).map(([key,title])=><Link className="button outline" key={key} href={base+'/'+key} aria-current={key===kind ? 'page' : undefined}>{title}</Link>)}
    </nav>
    {!kind ? <div className="panel stack"><h2>وب‌سایت عمومی</h2><p>محتوا را از منوی بالا ویرایش یا منتشر کنید. بانک سوالات این بخش برای وب‌سایت عمومی است.</p>
      <Link href="/" className="text-link">مشاهده سایت</Link></div> :
      kind === 'media' && !id ? <MediaLibrary query={query}/> :
      kind === 'consultations' && !view ? <ConsultationAdmin id={id} query={query}/> :
      kind === 'media' || kind === 'consultations' ? notFound() :
      <ContentAdmin kind={kind as Kind} id={id} view={view} query={query}/>}
  </div>;
}
function Pager({url,page,more,params}:{url:string;page:number;more:boolean;params:URLSearchParams}) {
  const link = (i:number) => {
    const updated = new URLSearchParams(params); updated.set('page',String(i)); return url+'?'+updated;
  };
  return page > 1 || more ? <nav className="row" aria-label="صفحه‌بندی">
    {page > 1 && <Link className="button outline" href={link(page-1)}>قبلی</Link>}
    <span>صفحه {page.toLocaleString('fa-IR')}</span>
    {more && <Link className="button outline" href={link(page+1)}>بعدی</Link>}
  </nav> : null;
}
function pageNumber(query:Search) { return Math.min(1000,Math.max(1,Number.parseInt(valueOf(query,'page'),10) || 1)); }
const seededKinds = ['site','profile','section'];
async function ContentAdmin({kind,id,view,query}:{kind:Kind;id?:string;view?:string;query:Search}) {
  const url = base+'/'+kind;
  if (!id) {
    const page = pageNumber(query), q = valueOf(query,'q');
    const items = await adminItems(kind,page,q);
    return <section className="panel stack"><div className="row spread">
      <form className="row" action={url}><label className="field">جست‌وجو<input name="q" defaultValue={q} maxLength={120}/></label><button className="button outline">جست‌وجو</button></form>
      {!seededKinds.includes(kind) && <Link className="button primary" href={url+'/new'}>افزودن محتوا</Link>}
    </div>
    {!items.length && <p>رکوردی پیدا نشد.</p>}
    <ul className="stack site-cms-list">{items.slice(0,30).map(item=><li key={item.id} className="row spread">
      <Link className="text-link" href={url+'/'+item.id}>{item.title}</Link>
      <small>{item.state === 'published' ? 'منتشرشده' : 'پیش‌نویس یا مخفی'} · {jalali(item.updated_at)}</small>
    </li>)}</ul><Pager url={url} page={page} more={items.length>30} params={new URLSearchParams({q})}/></section>;
  }
  if (id === 'new') {
    if (view || seededKinds.includes(kind)) notFound();
    return <ContentForm kind={kind}/>;
  }
  if (!uuidSchema.safeParse(id).success) notFound();
  const item = await adminItem(kind,id);
  if (!item) notFound();
  if (view === 'preview') {
    const pair = kind === 'site' || kind === 'profile'
      ? await rows<SiteItem>(sql`SELECT * FROM site_content WHERE kind IN ('site','profile') ORDER BY kind DESC`) : [];
    return <section className="panel stack"><div className="row spread"><h2>پیش‌نمایش · {item.title}</h2><Link className="text-link" href={url+'/'+id}>بازگشت به ویرایش</Link></div>
      {pair.length === 2 ? <div className="public-site"><Hero site={pair[0]} profile={pair[1]}/></div> :
        <div className="stack"><p>{item.summary}</p><ContentBody item={item} preview/></div>}</section>;
  }
  if (view) notFound();
  return <ContentForm kind={kind} item={item}/>;
}
function ContentForm({kind,item}:{kind:Kind;item?:SiteItem}) {
  const url = base+'/'+kind;
  const canDelete = !seededKinds.includes(kind);
  const library = Object.entries(publicKinds).find(([,value])=>value===kind)?.[0];
  const canMedia = !!library || ['site','profile','service','announcement'].includes(kind);
  const lockedSlug = !!item && (seededKinds.includes(kind) || !!item.published_at);
  return <><section className="panel stack">
    <div className="row spread"><h2>{item ? 'ویرایش محتوا' : 'محتوای تازه'}</h2>
      {item && <Link className="button outline" href={url+'/'+item.id+'/preview'}>پیش‌نمایش نسخهٔ ذخیره‌شده</Link>}</div>
    <Form waitForHydration key={item?.id ?? 'new'} action={saveContent.bind(null,kind,item?.id ?? null)}>
      <input type="hidden" name="revision" value={item?.updated_at.toISOString() ?? ''}/>
      <label className="field">{kind==='profile' ? 'نام استاد' : 'عنوان'}<input name="title" defaultValue={item?.title} maxLength={160} required/></label>
      <label className="field">شناسهٔ نشانی (با خط تیره)<input name="slug" dir="ltr" defaultValue={item?.slug} readOnly={lockedSlug} required maxLength={100}/></label>
      <label className="field full">{kind==='profile' ? 'پیشینهٔ حرفه‌ای' : 'توضیح کوتاه'}<textarea name="summary" defaultValue={item?.summary} maxLength={500} rows={2}/></label>
      {kind !== 'site' && kind !== 'profile' && <label className="field">وضعیت<select name="state" defaultValue={item?.state || 'draft'}>
        <option value="draft">پیش‌نویس یا مخفی</option><option value="published">منتشرشده</option>
      </select></label>}
      <label className="field">ترتیب نمایش<input name="sortOrder" type="number" defaultValue={item?.sort_order ?? 0} min={-10000} max={10000}/></label>
      {library && <><label className="field">دسترسی<select name="access" defaultValue={item?.access ?? 'public'}>
        <option value="public">عمومی</option><option value="members">کاربران واردشده</option></select></label>
        <label className="check"><input type="checkbox" name="featured" defaultChecked={item?.featured}/> نمایش به عنوان محتوای ویژه</label>
      </>}
      {kind === 'question' && <label className="check"><input type="checkbox" name="showAnswers" defaultChecked={item?.show_answers}/> نمایش پاسخ در صفحه سوال</label>}
      {!['section','category'].includes(kind) && <Editor label={kind==='site' ? 'سیاست حریم خصوصی' : kind==='profile' ? 'متن معرفی استاد' : kind==='faq' ? 'پاسخ' : 'متن کامل'} value={item?.body ?? ''}/>}
      {fieldsByKind[kind].map(field=><label key={field.name} className={'field'+(field.type==='textarea' ? ' full' : '')}>
        {field.label}
        {field.choices ? <select name={field.name} defaultValue={item?.fields[field.name] ?? ''}><option value="">انتخاب نشده</option>
          {Object.entries(field.choices).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select> :
          field.type==='textarea' ? <textarea name={field.name} defaultValue={item?.fields[field.name]} rows={3} maxLength={10000}/> :
          <input name={field.name} type={field.type || 'text'} defaultValue={item?.fields[field.name]} maxLength={500}/>}
      </label>)}
      {canMedia && <SiteUpload label={kind==='profile' ? 'تصویر واقعی استاد' : 'تصویر'} name="imageId" initial={item?.image_id ?? ''} accept=".png,.jpg,.jpeg,.webp"/>}
      {(kind==='profile' || kind==='question' || kind==='resource') && <SiteUpload label={kind==='profile' ? 'رزومه PDF' : 'فایل PDF'} name="fileId" initial={item?.file_id ?? ''} accept=".pdf"/>}
      {kind==='question' && <SiteUpload label="پاسخ‌نامه PDF" name="answerId" initial={item?.answer_id ?? ''} accept=".pdf"/>}
    </Form>
    </section>
    {item && canDelete && <details className="panel"><summary>حذف محتوا</summary><Form waitForHydration action={deleteContent.bind(null,kind,item.id)} caption="حذف قطعی">
      <label className="check full"><input name="confirm" type="checkbox" required/> حذف «{item.title}» را تأیید می‌کنم.</label>
    </Form></details>}</>;
}
async function MediaLibrary({query}:{query:Search}) {
  const page = pageNumber(query);
  const items = await rows<{id:string;name:string;mime:string;bytes:number;created_at:Date}>(sql`SELECT id,name,mime,octet_length(content) AS bytes,created_at
    FROM site_media ORDER BY created_at DESC,id LIMIT 31 OFFSET ${(page-1)*30}`);
  return <section className="panel stack"><h2>رسانه‌های وب‌سایت</h2><p>حداکثر ۳ مگابایت برای هر PNG، JPEG، WebP یا PDF. شناسهٔ فایل را می‌توانید در فرم محتوا استفاده کنید.</p>
    <SiteUpload standalone/>
    <ul className="stack site-cms-list">{items.slice(0,30).map(item=><li key={item.id} className="stack">
      <div className="row spread"><a className="text-link" href={'/api/site-media/'+item.id}>{item.name}</a>
      <small>{Math.ceil(item.bytes/1024).toLocaleString('fa-IR')} کیلوبایت · {jalali(item.created_at)}</small></div>
      <code className="site-cms-id" dir="ltr">{item.id}</code>
      <details><summary>حذف فایل</summary><Form waitForHydration action={deleteMedia.bind(null,item.id)} caption="حذف قطعی"><label className="check full">
        <input type="checkbox" name="confirm" required/> حذف این فایل را تأیید می‌کنم.</label></Form></details>
    </li>)}</ul><Pager url={base+'/media'} page={page} more={items.length>30} params={new URLSearchParams()}/>
  </section>;
}
async function ConsultationAdmin({id,query}:{id?:string;query:Search}) {
  const url=base+'/consultations';
  if (!id) {
    const q=valueOf(query,'q'),status=valueOf(query,'status'),page=pageNumber(query);
    const list=await consultationList(status,q,31,(page-1)*30);
    const params=new URLSearchParams({q,status});
    return <section className="panel stack"><p>درخواست‌ها فقط برای مدیر قابل مشاهده است.</p>
      <form className="row" action={url}><label className="field">نام، شماره یا دسته<input name="q" defaultValue={q} maxLength={120}/></label>
        <label className="field">وضعیت<select name="status" defaultValue={status}><option value="">همه</option>
          {Object.entries(statuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <button className="button outline">اعمال فیلتر</button>
        <a className="button outline" href={'/api/site-consultations/export?'+params}>خروجی CSV</a>
      </form>
      {!list.length && <p>درخواستی پیدا نشد.</p>}
      <ul className="stack site-cms-list">{list.slice(0,30).map(item=><li key={item.id} className="row spread">
        <Link className="text-link" href={url+'/'+item.id}>{item.full_name}</Link>
        <small>{item.category} · {choice(statuses,item.status)} · {jalali(item.created_at)}</small>
      </li>)}</ul><Pager url={url} page={page} more={list.length>30} params={params}/>
    </section>;
  }
  if (!uuidSchema.safeParse(id).success) notFound();
  const item=await consultationById(id);
  if (!item) notFound();
  const fields=[['شماره تماس',item.phone],['پایه',choice(grades,item.grade)],['دسته',item.category],
    ['روش ارتباط',choice(methods,item.method)],['هدف تحصیلی',item.goal],['توضیحات',item.details],['تاریخ ثبت',jalali(item.created_at)]];
  return <section className="panel stack"><h2>{item.full_name}</h2>
    <dl className="site-cms-list">{fields.filter(([,value])=>value).map(([label,value])=><div className="row" key={label}>
      <dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
    <Form waitForHydration action={updateConsultation.bind(null,id)}>
      <input type="hidden" name="revision" value={item.updated_at.toISOString()}/>
      <label className="field">وضعیت<select name="status" defaultValue={item.status}>
        {Object.entries(statuses).map(([key,title])=><option key={key} value={key}>{title}</option>)}
      </select></label>
      <label className="field full">یادداشت خصوصی مدیر<textarea name="notes" rows={6} defaultValue={item.notes} maxLength={3000}/></label>
    </Form></section>;
}
