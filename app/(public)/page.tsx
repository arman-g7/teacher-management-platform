import Link from 'next/link';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import { listing, section, siteSettings } from '@/lib/site/data';
import { pageMeta, publicUrl } from '@/lib/site/seo';
import { ContactDetails } from '@/components/site/shell';
import { Hero, ItemCard, JsonLd, RouteCards, SectionBlock, ServiceCards } from '@/components/site/ui';
import { Rich } from '@/components/rich';

export async function generateMetadata() {
  const {site,profile} = await siteSettings();
  return pageMeta('/',site.fields.seoTitle || site.title + ' | ' + profile.title,site.fields.seoDescription || site.summary,
    {photo:site.image_id,imageAlt:site.title});
}

export default async function Home() {
  const [{site,profile},sections,services,questions,resources,articles,announcements,faq] = await Promise.all([
    siteSettings(), section('section',12), section('service',12), listing('question',{},false,3),
    listing('resource',{},false,3,true), listing('article',{},false,3,true), section('announcement',5), section('faq',12),
  ]);
  const latest = [...resources.slice(0,3).map(item=>({item,collection:'resources'})), ...articles.slice(0,3).map(item=>({item,collection:'blog'}))]
    .sort((a,b) => Number(b.item.published_at) - Number(a.item.published_at)).slice(0,3);
  return <>
    <JsonLd data={{'@context':'https://schema.org','@type':'WebSite',name:site.title,url:publicUrl('/'),inLanguage:'fa-IR'}}/>
    <Hero site={site} profile={profile}/><RouteCards/>
    {sections.map(s => {
      const props = {id:s.slug,title:s.title,summary:s.summary};
      switch (s.slug) {
        case 'about':
          return <SectionBlock {...props} key={s.id}><div className="ps-about-band">
            <span className="ps-card-icon"><GraduationCap size={24} aria-hidden="true"/></span>
            <div><h3>{profile.title}</h3><p>{profile.summary}</p></div>
            <Link className="ps-text-link" href="/about">آشنایی با استاد<ArrowLeft size={17} aria-hidden="true"/></Link>
          </div></SectionBlock>;
        case 'services':
          return services.length ? <SectionBlock {...props} key={s.id} link={['/classes','همهٔ خدمات']}><ServiceCards items={services}/></SectionBlock> : null;
        case 'questions':
          return questions.length ? <SectionBlock {...props} key={s.id} link={['/question-bank','همهٔ سوالات']}><div className="ps-card-grid">
            {questions.slice(0,3).map(item=><ItemCard key={item.id} item={item} collection="question-bank"/>)}</div></SectionBlock> : null;
        case 'recent':
          return latest.length ? <SectionBlock {...props} key={s.id}><div className="ps-card-grid">
            {latest.map(({item,collection})=><ItemCard key={item.id} item={item} collection={collection}/>)}</div></SectionBlock> : null;
        case 'faq':
          return faq.length ? <SectionBlock {...props} key={s.id}><div className="ps-accordion">{faq.map(item=><details key={item.id}>
            <summary>{item.title}</summary><Rich value={item.body}/></details>)}</div></SectionBlock> : null;
        case 'announcements':
          return announcements.length ? <SectionBlock {...props} key={s.id}><div className="ps-card-grid">{announcements.map(item=>
            <article key={item.id} className="ps-card"><h3>{item.title}</h3>{item.summary && <p>{item.summary}</p>}<Rich value={item.body}/></article>
          )}</div></SectionBlock> : null;
        case 'contact':
          return Object.keys(site.fields).some(key=>['phone','email','telegram','whatsapp','instagram','social','hours','location'].includes(key) && site.fields[key])
            ? <SectionBlock {...props} key={s.id} link={['/contact','صفحه ارتباط']}><ContactDetails site={site}/></SectionBlock> : null;
        default: return null;
      }
    })}
  </>;
}
