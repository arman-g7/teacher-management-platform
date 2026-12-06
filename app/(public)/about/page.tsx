import { siteSettings } from '@/lib/site/data';
import { pageMeta } from '@/lib/site/seo';
import { ChemistryArt, Media, PageIntro, PersonSchema, ProfileDetails } from '@/components/site/ui';
import { Rich } from '@/components/rich';

export async function generateMetadata() {
  const {profile} = await siteSettings();
  return pageMeta('/about',profile.fields.seoTitle || 'درباره ' + profile.title,profile.fields.seoDescription || profile.summary,{photo:profile.image_id,imageAlt:profile.title});
}
export default async function About() {
  const {profile} = await siteSettings();
  return <><PersonSchema profile={profile}/><PageIntro path="/about" title={'درباره ' + profile.title} description={profile.summary}/>
    <div className="ps-container ps-section ps-about-grid">
      <article className="ps-card"><h2>{profile.title}</h2><Rich value={profile.body}/><ProfileDetails profile={profile}/></article>
      <div>{profile.image_id ? <Media hero id={profile.image_id} alt={profile.title}/> : <ChemistryArt/>}</div>
    </div></>;
}
