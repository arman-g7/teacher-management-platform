'use client';
import { startTransition, useActionState, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Link2, Send } from 'lucide-react';

type State = { error?:string; success?:string };
export function ConsultForm({action,children}:{action:(previous:State,data:FormData)=>Promise<State>;children:ReactNode}) {
  const [state,submit,pending] = useActionState(action,{});
  if (state.success) return <div className="ps-card ps-success" role="status" tabIndex={-1} ref={element=>element?.focus()}>
    <CheckCircle2 size={32} aria-hidden="true"/><h2>درخواست ثبت شد</h2><p>{state.success}</p>
  </div>;
  return <form className="ps-card ps-consult-form" action={submit} onSubmit={event=>{
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(()=>submit(form));
  }}>
    {children}
    {state.error && <p role="alert" className="ps-form-error ps-form-wide">{state.error}</p>}
    <div className="ps-form-wide"><button className="ps-button" disabled={pending} type="submit"><Send size={17} aria-hidden="true"/>
      {pending ? 'در حال ثبت…' : 'ثبت درخواست مشاوره'}
    </button></div>
  </form>;
}
export function CopyLink({url,title}:{url:string;title:string}) {
  const [status,setStatus] = useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(url); setStatus('پیوند کپی شد.'); }
    catch { setStatus('می‌توانید نشانی صفحه را از نوار مرورگر کپی کنید.'); }
  }
  async function share() {
    try { if (navigator.share) await navigator.share({title,url}); else await copy(); }
    catch (error) { if ((error as Error).name !== 'AbortError') await copy(); }
  }
  return <div className="ps-share"><button className="ps-button ps-outline" type="button" onClick={share}>اشتراک‌گذاری</button>
    <button className="ps-button ps-outline" type="button" onClick={copy}><Link2 size={17} aria-hidden="true"/> کپی پیوند</button>
    <span role="status">{status}</span></div>;
}
export function Editor({label,value,name='body'}:{label:string;value:string;name?:string}) {
  const source = useRef<HTMLTextAreaElement>(null);
  function insert(before:string,after:string,example:string) {
    const input=source.current;
    if (!input) return;
    const start=input.selectionStart,end=input.selectionEnd;
    input.setRangeText(before + (input.value.slice(start,end) || example) + after,start,end,'end');
    input.focus();
  }
  return <div className="full stack"><label className="field">{label}
    <textarea ref={source} name={name} defaultValue={value} maxLength={20000} rows={10} aria-describedby={name+'-help'}/>
    </label><div className="row" role="group" aria-label="قالب‌بندی متن">
      <button className="button outline" type="button" onClick={()=>insert('\n## ','\n','تیتر بخش')}>تیتر</button>
      <button className="button outline" type="button" onClick={()=>insert('**','**','متن')}>پررنگ</button>
      <button className="button outline" type="button" onClick={()=>insert('\n- ','\n','مورد')}>فهرست</button>
      <button className="button outline" type="button" onClick={()=>insert('$','$','H_2O')}>فرمول</button>
      <button className="button outline" type="button" onClick={()=>insert('$\\ce{','}$','2H2 + O2 -> 2H2O')}>واکنش شیمیایی</button>
      <button className="button outline" type="button" onClick={()=>insert('\n','\n','| ماده | مقدار |\n| --- | --- |\n| آب | ۱ مول |')}>جدول</button>
    </div><small id={name+'-help'}>ویرایشگر Markdown و KaTeX. برای دیدن نتیجه، محتوا را ذخیره و پیش‌نمایش را باز کنید.</small>
  </div>;
}
export function SiteUpload({standalone=false,label='بارگذاری رسانه',name='imageId',initial='',accept='.jpg,.jpeg,.png,.webp,.pdf'}:{
  standalone?:boolean;label?:string;name?:string;initial?:string;accept?:string;
}) {
  const [file,setFile] = useState({id:initial,name:''});
  const [pending,setPending] = useState(false);
  const [error,setError] = useState('');
  const router = useRouter();
  async function upload(value: File) {
    setPending(true); setError('');
    try {
      const data = new FormData();
      data.set('file',value);
      const response = await fetch('/api/site-media',{method:'POST',body:data});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setFile(result);
      if (standalone) router.refresh();
    } catch (problem) {
      setError((problem as Error).message || 'بارگذاری انجام نشد.');
    } finally { setPending(false); }
  }
  return <div className="field">
    <label className="field">{label}<input type="file" accept={accept} disabled={pending} onChange={event=>{
      const selected=event.target.files?.[0];
      if (selected) void upload(selected);
      event.target.value='';
    }}/></label>
    {pending && <small role="status">در حال بارگذاری… پس از پایان بارگذاری فرم را ذخیره کنید.</small>}
    {error && <span role="alert" className="feedback error">{error}</span>}
    {!!file.id && <div className="row"><a className="text-link" href={'/api/site-media/'+file.id} target="_blank" rel="noreferrer">{file.name || 'مشاهدهٔ فایل'}</a>
      {!standalone && <button className="button outline" type="button" onClick={()=>setFile({id:'',name:''})}>جدا کردن فایل</button>}
    </div>}
    {!standalone && <label className="field"><small>شناسهٔ رسانه (یا انتخاب فایل از بالا)</small><input type="text" name={name} value={file.id}
      dir="ltr" maxLength={36} onChange={event=>setFile({id:event.target.value.trim(),name:''})}/></label>}
  </div>;
}

export function ConsultationStatus({initial,choices}:{initial:string;choices:Record<string,string>}) {
  const [value,setValue] = useState(initial);
  return <label className="field">وضعیت<select name="status" value={value} onChange={event=>setValue(event.target.value)}>
    {Object.entries(choices).map(([key,title])=><option key={key} value={key}>{title}</option>)}
  </select></label>;
}
