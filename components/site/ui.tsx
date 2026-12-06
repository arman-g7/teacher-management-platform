import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowDownToLine, ArrowLeft, Atom, Beaker, BookOpen, FileQuestion, FlaskConical, GraduationCap, LibraryBig, Target, Users } from 'lucide-react';
import { Rich } from '@/components/rich';
import type { SiteCard, SiteItem } from '@/lib/site/data';
import { choice, formats, grades, levels, resourceTypes } from '@/lib/site/model';
import { itemPath, publicUrl } from '@/lib/site/seo';
import { jalali } from '@/lib/date';

export function JsonLd({data}:{data:unknown}) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>;
}
export function Breadcrumbs({trail}:{trail:{label:string;path:string}[]}) {
  const parts = [{label:'صفحه اصلی',path:'/'},...trail];
  return <><nav className="ps-breadcrumbs" aria-label="مسیر صفحه"><ol>
    {parts.map(({label,path},i) => <li key={path}>{i === parts.length-1 ? <span aria-current="page">{label}</span> : <Link href={path}>{label}</Link>}</li>)}
  </ol></nav><JsonLd data={{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:parts.map(({label,path},i) => ({
    '@type':'ListItem',position:i+1,name:label,item:publicUrl(path),
  }))}}/></>;
}
export function PageIntro({title,description,previous,path}:{title:string;description?:string;previous?:{label:string;path:string};path:string}) {
  return <div className="ps-page-top"><div className="ps-container">
    <Breadcrumbs trail={[...(previous ? [previous] : []),{label:title,path}]}/>
    <h1>{title}</h1>{description && <p>{description}</p>}
  </div></div>;
}
export function Empty({children}:{children:ReactNode}) {
  return <div className="ps-empty"><LibraryBig aria-hidden="true" size={30}/><p>{children}</p></div>;
}
export function Media({id,alt,hero=false}:{id:string;alt:string;hero?:boolean}) {
  return <img className={hero ? 'ps-portrait' : 'ps-media'} src={'/api/site-media/' + id} alt={alt}
    width={hero ? 536 : 800} height={hero ? 510 : 480} loading={hero ? 'eager' : 'lazy'}
    decoding="async" fetchPriority={hero ? 'high' : 'auto'}/>;
}
export function Download({id,label='دریافت فایل PDF'}:{id:string;label?:string}) {
  return <a className="ps-button ps-outline" href={'/api/site-media/' + id}><ArrowDownToLine size={17} aria-hidden="true"/>{label}</a>;
}
export function ChemistryArt() {
  const atoms = [
    ['50%','47%','C','ps-carbon'], ['31%','30%','O','ps-oxygen'], ['70%','64%','O','ps-oxygen'],
  ];
  return <div className="ps-chem-art" aria-label="نمای شماتیک مولکول کربن دی‌اکسید" role="img">
    <div className="ps-art-frame"/>
    <span className="ps-art-caption"><Beaker size={15}/> آزمایشگاه شیمی</span>
    <span className="ps-periodic ps-periodic-o"><small>۸</small>O</span>
    <span className="ps-periodic ps-periodic-c"><small>۶</small>C</span>
    <div className="ps-orbit ps-orbit-first"/><div className="ps-orbit ps-orbit-second"/>
    <div className="ps-bond"/>
    {atoms.map(([left,top,label,style]) => <span key={left} className={'ps-atom ' + style} style={{left,top}}>{label}</span>)}
    <span className="ps-art-formula" lang="en" dir="ltr">O=C=O</span>
    <span className="ps-art-name">کربن دی‌اکسید</span>
  </div>;
}
export function Hero({site,profile}:{site:SiteItem;profile:SiteItem}) {
  const {heroTitle,eyebrow,primaryLabel,primaryUrl,secondaryLabel,secondaryUrl} = site.fields;
  return <section className="ps-hero"><div className="ps-container ps-hero-grid">
    <div className="ps-hero-copy">
      {eyebrow && <p className="ps-eyebrow"><span/>{eyebrow}</p>}
      <h1>{heroTitle || site.summary || site.title}</h1>
      <div className="ps-teacher"><strong>{profile.title}</strong><span>{profile.fields.qualification}</span></div>
      <p className="ps-hero-description">{profile.body}</p>
      <div className="ps-cta">
        {primaryLabel && primaryUrl && <Link className="ps-button" href={primaryUrl}>{primaryLabel}<ArrowLeft size={17} aria-hidden="true"/></Link>}
        {secondaryLabel && secondaryUrl && <Link className="ps-button ps-outline" href={secondaryUrl}><BookOpen size={18} aria-hidden="true"/>{secondaryLabel}</Link>}
      </div>
    </div>
    <div className="ps-hero-media">{profile.image_id ? <Media id={profile.image_id} alt={profile.title} hero/> : <ChemistryArt/>}</div>
  </div></section>;
}
export function RouteCards() {
  const cards = [
    [FileQuestion,'بانک سوالات','تمرین و نمونه‌سوال بر اساس پایه و فصل','/question-bank'],
    [LibraryBig,'جزوه‌ها و منابع','جزوه، خلاصه فصل و نمونه آزمون','/resources'],
    [BookOpen,'مقالات آموزشی','روش مطالعه و حل مسئله‌های شیمی','/blog'],
    [GraduationCap,'مشاورهٔ آموزشی','برنامه‌ریزی و راهنمایی برای مطالعه شیمی','/consultation'],
  ] as const;
  return <nav className="ps-container ps-route-grid" aria-label="دسترسی سریع">
    {cards.map(([Icon,title,summary,href]) => <Link key={href} href={href} className="ps-route-card">
      <span className="ps-card-icon"><Icon size={22} aria-hidden="true"/></span>
      <span><strong>{title}</strong><small>{summary}</small></span><ArrowLeft className="ps-route-arrow" size={17} aria-hidden="true"/>
    </Link>)}
  </nav>;
}
export function SectionBlock({id,title,summary,link,children}:{id:string;title:string;summary?:string;link?:[string,string];children:ReactNode}) {
  return <section className="ps-container ps-section" id={id} aria-labelledby={id+'-title'}>
    <div className="ps-section-head"><div><h2 id={id+'-title'}>{title}</h2>{summary && <p>{summary}</p>}</div>
    {link && <Link className="ps-text-link" href={link[0]}>{link[1]}<ArrowLeft size={17} aria-hidden="true"/></Link>}</div>
    {children}
  </section>;
}
export function Taxonomy({item}:{item:SiteCard}) {
  const fields = item.fields;
  const tags = [choice(grades,fields.grade),fields.textbook,fields.chapter,fields.topic,
    choice(levels,fields.difficulty),choice(formats,fields.format),fields.exam,choice(resourceTypes,fields.category) || fields.category];
  return <div className="ps-tags">{tags.filter(Boolean).map((tag,i) => <span key={i}>{tag}</span>)}</div>;
}
export function ItemCard({item,collection}:{item:SiteCard;collection:string}) {
  return <article className="ps-card">
    {item.image_id && <Media id={item.image_id} alt={item.title}/>}
    <Taxonomy item={item}/>
    <h3><Link href={itemPath(collection,item.slug)}>{item.title}</Link></h3>
    {item.summary && <p>{item.summary}</p>}
    <div className="ps-card-foot">
      {item.published_at && <time dateTime={item.published_at.toISOString()}>{jalali(item.published_at)}</time>}
      <Link className="ps-text-link" href={itemPath(collection,item.slug)} aria-label={'مشاهدهٔ ' + item.title}>مشاهده<ArrowLeft size={15} aria-hidden="true"/></Link>
    </div>
  </article>;
}
const serviceIcons = { book:BookOpen, target:Target, users:Users, flask:FlaskConical };
export function ServiceCards({items}:{items:SiteItem[]}) {
  return <div className="ps-card-grid">{items.map(item => {
    const Icon = serviceIcons[item.fields.icon as keyof typeof serviceIcons] || FlaskConical;
    return <article className="ps-card" key={item.id}>
      {item.image_id ? <Media id={item.image_id} alt={item.title}/> : <span className="ps-card-icon"><Icon aria-hidden="true" size={22}/></span>}
      <h3>{item.title}</h3>{item.summary && <p>{item.summary}</p>}{item.body && <Rich value={item.body}/>}
      {item.fields.price && <strong>{item.fields.price}</strong>}<Link className="ps-text-link" href="/consultation">درخواست مشاوره<ArrowLeft size={17} aria-hidden="true"/></Link>
    </article>;
  })}</div>;
}
export function ProfileDetails({profile}:{profile:SiteItem}) {
  const fields = { academic:'سوابق تحصیلی',teaching:'سوابق تدریس',philosophy:'رویکرد تدریس',credentials:'صلاحیت‌های حرفه‌ای',specialties:'زمینه‌های تخصصی',achievements:'دستاوردهای آموزشی' };
  return <><strong>{profile.fields.qualification}</strong><p>{profile.summary}</p>
    <dl className="ps-profile-details">{Object.entries(fields).map(([field,label]) => profile.fields[field] ?
      <div key={field}><dt>{label}</dt><dd>{profile.fields[field]}</dd></div> : null)}</dl>
    {profile.file_id && <Download id={profile.file_id} label="دریافت رزومه"/>}
  </>;
}
export function PersonSchema({profile}:{profile:SiteItem}) {
  return <JsonLd data={{'@context':'https://schema.org','@type':'ProfilePage',url:publicUrl('/about'),
    mainEntity:{'@type':'Person',name:profile.title,description:profile.summary,
      jobTitle:profile.summary, ...(profile.image_id ? {image:publicUrl('/api/site-media/'+profile.image_id)} : {}),
      ...(profile.fields.qualification ? {hasCredential:{'@type':'EducationalOccupationalCredential',name:profile.fields.qualification}} : {}),
    }}}/>;
}
export function TopicIcon() { return <Atom size={24} aria-hidden="true"/>; }
