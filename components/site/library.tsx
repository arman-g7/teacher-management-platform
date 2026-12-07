import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Search as SearchIcon } from 'lucide-react';
import { identity } from '@/lib/auth';
import { filterValues, isMember, listing, pageSize, siteItem, valueOf, type Search, type SiteItem } from '@/lib/site/data';
import { choice, formats, grades, levels, publicKinds, resourceTypes, slugSchema, type Library } from '@/lib/site/model';
import { itemPath, pageMeta, publicUrl } from '@/lib/site/seo';
import { jalali } from '@/lib/date';
import { Download, Empty, ItemCard, JsonLd, Media, PageIntro, Taxonomy } from './ui';
import { SiteRich } from './rich';
import { CopyLink } from './editor-controls';

const definitions = {
  'question-bank': { title:'بانک سوالات شیمی', description:'جست‌وجوی نمونه سوال شیمی دهم، یازدهم و دوازدهم. تمرین‌ها را بر اساس فصل، مبحث یا سطح دشواری پیدا کنید.' },
  resources: { title:'جزوه‌ها و منابع آموزشی شیمی', description:'جزوهٔ شیمی، خلاصه فصل، فرمول‌نامه، پاسخ‌نامه و منابع آمادگی امتحان نهایی و کنکور.' },
  blog: { title:'مقالات آموزشی شیمی', description:'نوشته‌های آموزشی درباره مطالعهٔ مفهومی شیمی، تحلیل مسائل و آمادگی برای آزمون‌ها.' },
};

export async function collectionMetadata(collection: Library, search: Promise<Search>) {
  const {title,description} = definitions[collection];
  const query = await search;
  return pageMeta('/'+collection,title,description,{noindex:Object.keys(query).length > 0});
}
export async function LibraryPage({collection,query}:{collection:Library;query:Search}) {
  const {title,description} = definitions[collection];
  const kind = publicKinds[collection];
  const members = isMember(await identity());
  const page = Math.max(1,Math.min(1000,Number.parseInt(valueOf(query,'page'),10) || 1));
  const result = await listing(kind,query,members);
  const items = result.slice(0,pageSize), more = result.length > pageSize;
  const path = '/' + collection;
  const dimensions = collection === 'question-bank' ? ['chapter','topic','textbook','exam'] : collection === 'blog' ? ['category'] : [];
  const dynamicOptions = await Promise.all(dimensions.map(async key => [key,
    Object.fromEntries((await filterValues(kind,key,members)).map(({value})=>[value,value]))] as const));
  const options = Object.fromEntries(dynamicOptions);
  const pager = (i: number) => {
    const next = new URLSearchParams();
    for (const key of ['q','grade','chapter','topic','difficulty','category','format','textbook','exam']) {
      const current = valueOf(query,key);
      if (current) next.set(key,current);
    }
    if (i > 1) next.set('page',String(i));
    return path + (next.size ? '?' + next.toString() : '');
  };
  return <><PageIntro title={title} description={description} path={path}/>
    <div className="ps-container ps-section">
      <form className="ps-filters" action={path} method="get" role="search">
        <label>جست‌وجو<input type="search" name="q" maxLength={120} defaultValue={valueOf(query,'q')} placeholder="عنوان، مبحث یا برچسب"/></label>
        {collection !== 'blog' && <Select label="پایه" name="grade" choices={grades} query={query}/>}
        {collection === 'question-bank' && <>
          <Select label="فصل" name="chapter" choices={options.chapter} query={query}/>
          <Select label="مبحث" name="topic" choices={options.topic} query={query}/>
          <Select label="دشواری" name="difficulty" choices={levels} query={query}/>
          <Select label="نوع سوال" name="format" choices={formats} query={query}/>
          <Select label="کتاب درسی" name="textbook" choices={options.textbook} query={query}/>
          <Select label="نوع آزمون" name="exam" choices={options.exam} query={query}/>
        </>}
        {collection === 'resources' && <Select label="نوع منبع" name="category" choices={resourceTypes} query={query}/>}
        {collection === 'blog' && <Select label="دسته" name="category" choices={options.category} query={query}/>}
        <div className="ps-cta"><button className="ps-button" type="submit"><SearchIcon size={17} aria-hidden="true"/>جست‌وجو</button>
          {Object.keys(query).some(key=>!!valueOf(query,key)) && <Link className="ps-text-link" href={path}>پاک کردن فیلترها</Link>}</div>
      </form>
      {items.length ? <div className="ps-card-grid ps-items">{items.map(item=><ItemCard key={item.id} item={item} collection={collection}/>)}</div> :
        <Empty>{Object.keys(query).some(key=>!!valueOf(query,key)) ? 'نتیجه‌ای با این فیلترها پیدا نشد.' : 'محتوای منتشرشده در این صفحه در دسترس قرار می‌گیرد.'}</Empty>}
      {(page > 1 || more) && <nav className="ps-pagination" aria-label="صفحه‌بندی">
        {page > 1 && <Link className="ps-button ps-outline" href={pager(page-1)}>صفحه قبل</Link>}
        <span>صفحه {page.toLocaleString('fa-IR')}</span>
        {more && page < 1000 && <Link className="ps-button ps-outline" href={pager(page+1)}>صفحه بعد</Link>}
      </nav>}
    </div>
  </>;
}
function Select({label,name,choices,query}:{label:string;name:string;choices:Record<string,string>;query:Search}) {
  const selected = valueOf(query,name);
  return <label>{label}<select name={name} defaultValue={selected}><option value="">همه</option>
    {selected && !choice(choices,selected) && <option value={selected}>{selected}</option>}
    {Object.entries(choices).map(([key,title])=><option key={key} value={key}>{title}</option>)}
  </select></label>;
}
async function loadItem(collection: Library,slug: string) {
  if (!slugSchema.safeParse(slug).success) notFound();
  const result = await siteItem(publicKinds[collection],slug);
  if (result) return result;
  if (!isMember(await identity())) notFound();
  const restricted = await siteItem(publicKinds[collection],slug,true);
  if (!restricted) notFound();
  return restricted;
}
export async function contentMetadata(collection: Library, slug: string) {
  const item = await loadItem(collection,slug);
  const title = item.fields.seoTitle || item.title;
  const desc = item.fields.seoDescription || item.summary || item.body.replace(/[#*_\n]+/g,' ').slice(0,160) || definitions[collection].description;
  return pageMeta(itemPath(collection,item.slug),title,desc,{ noindex:item.access !== 'public',
    photo:item.access === 'public' ? item.image_id : null,imageAlt:item.title,
    article:collection === 'blog' ? {publishedTime:item.published_at?.toISOString(),modifiedTime:item.updated_at.toISOString()} : undefined,
  });
}
export async function DetailPage({collection,slug}:{collection:Library;slug:string}) {
  const item = await loadItem(collection,slug);
  const path = itemPath(collection,item.slug);

  const related = collection === 'blog' ? (await listing('article',{category:item.fields.category || undefined},false,5)).filter(entry=>entry.id !== item.id).slice(0,3) : [];
  return <><PageIntro title={item.title} description={item.summary} previous={{label:definitions[collection].title,path:'/'+collection}} path={path}/>
    <div className="ps-container ps-section">
      {item.access === 'public' && <JsonLd data={{
        '@context':'https://schema.org','@type':collection === 'blog' ? 'Article' : 'LearningResource',
        headline:item.title,name:item.title,description:item.summary || undefined,url:publicUrl(path),
        inLanguage:'fa-IR',datePublished:item.published_at?.toISOString(),dateModified:item.updated_at.toISOString(),
        ...(item.image_id ? {image:publicUrl('/api/site-media/'+item.image_id)} : {}),
        ...(collection === 'blog' ? {mainEntityOfPage:publicUrl(path)} :
          {learningResourceType:choice(formats,item.fields.format) || choice(resourceTypes,item.fields.category) || definitions[collection].title,
           educationalLevel:choice(grades,item.fields.grade) || undefined,about:item.fields.topic || undefined}),
      }}/>}
      <article className="ps-reading">
        <div className="ps-detail-bar"><Taxonomy item={item}/><div className="ps-date-row">
          {item.published_at && <time dateTime={item.published_at.toISOString()}>انتشار {jalali(item.published_at)}</time>}
          {collection === 'blog' && <>
            <time dateTime={item.updated_at.toISOString()}>به‌روزرسانی {jalali(item.updated_at)}</time>
            <span>{Math.max(1,Math.ceil(item.body.trim().split(/\s+/).length/180)).toLocaleString('fa-IR')} دقیقه مطالعه</span>
          </>}
        </div></div>
        <ContentBody item={item}/>
        {item.access === 'public' && <CopyLink url={publicUrl(path)} title={item.title}/>}
      </article>
      {!!related.length && <section className="ps-related"><h2>مقالات مرتبط</h2><div className="ps-card-grid">
        {related.map(article=><ItemCard key={article.id} item={article} collection="blog"/>)}</div></section>}
    </div>
  </>;
}
export function ContentBody({item,preview=false}:{item:SiteItem;preview?:boolean}) {
  const list = (item.fields.options || '').split('\n').map(option=>option.trim()).filter(Boolean);
  const tags = (item.fields.tags || '').split(/[,،]/).map(tag=>tag.trim()).filter(Boolean);
  return <>
    {item.image_id && <Media id={item.image_id} alt={item.title}/>}
    {item.body && <SiteRich value={item.body} toc={item.kind === 'article'}/>}
    {!!list.length && <ol className="ps-question-options">{list.map((option,i)=><li key={i}><SiteRich value={option}/></li>)}</ol>}
    {item.file_id && <Download id={item.file_id}/>}
    {(item.show_answers || preview) && (item.fields.correct || item.fields.explanation || item.answer_id) &&
      <details className="ps-answer"><summary>پاسخ و راه‌حل</summary>
        {item.fields.correct && <SiteRich value={item.fields.correct}/>}
        {item.fields.explanation && <SiteRich value={item.fields.explanation}/>}
        {item.answer_id && <Download id={item.answer_id} label="دریافت پاسخ‌نامه"/>}
      </details>}
    {!!tags.length && <div className="ps-tags">{tags.map((tag,i)=><span key={i}>{tag}</span>)}</div>}
  </>;
}
