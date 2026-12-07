import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import 'katex/contrib/mhchem';

export function SiteRich({value,toc=false}:{value:string;toc?:boolean}) {
  const headings: {line:number;title:string}[] = [];
  let fence = '';
  for (const [i,line] of value.split('\n').entries()) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker && !fence) { fence = marker; continue; }
    if (marker && fence && marker[0] === fence[0] && marker.length >= fence.length) { fence = ''; continue; }
    const title = !fence && /^ {0,3}#{1,4}\s+(.+?)\s*#*$/.exec(line)?.[1];
    if (title) headings.push({line:i+1,title});
  }
  return <div className="prose ps-rich">
    {toc && headings.length >= 2 && <nav aria-label="فهرست مقاله" className="ps-toc"><strong>فهرست مطالب</strong>
      <ul>{headings.map(({line,title})=><li key={line}><a href={'#heading-'+line}>{title}</a></li>)}</ul>
    </nav>}
    <Markdown skipHtml remarkPlugins={[remarkMath,remarkGfm]}
      rehypePlugins={[[rehypeKatex,{ trust:false,strict:'ignore',maxExpand:300,maxSize:10 }]]}
      disallowedElements={['img','a','input']} unwrapDisallowed
      components={{
        h1:({node,children})=><h2 id={'heading-'+node?.position?.start.line}>{children}</h2>,
        h2:({node,children})=><h2 id={'heading-'+node?.position?.start.line}>{children}</h2>,
        h3:({node,children})=><h3 id={'heading-'+node?.position?.start.line}>{children}</h3>,
        h4:({node,children})=><h4 id={'heading-'+node?.position?.start.line}>{children}</h4>,
        table:({children})=><div className="ps-table"><table>{children}</table></div>,
      }}>{value}</Markdown>
  </div>;
}
