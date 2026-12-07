import Link from 'next/link';
export default function NotFound() {
  return <section className="ps-container ps-section ps-not-found"><p>۴۰۴</p><h1>صفحه پیدا نشد</h1>
    <p>ممکن است نشانی تغییر کرده باشد یا محتوا هنوز منتشر نشده باشد.</p>
    <Link href="/" className="ps-button">بازگشت به صفحه اصلی</Link>
  </section>;
}
