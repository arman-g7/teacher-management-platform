'use client';
export default function ErrorPage({reset}:{reset:()=>void}) {
  return <div className="ps-container ps-section"><h1>بارگذاری انجام نشد</h1>
    <p>لطفاً دوباره تلاش کنید.</p><button className="ps-button" onClick={reset}>تلاش دوباره</button></div>;
}
