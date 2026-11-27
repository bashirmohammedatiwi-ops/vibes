import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="num text-6xl font-extrabold text-accent">404</p>
      <h1 className="mt-3 text-xl font-black">الصفحة غير متاحة</h1>
      <p className="mt-1 text-sm text-ink-2">ربما نُقل المحتوى أو انتهى الرابط.</p>
      <Link href="/" className="btn btn-primary mt-6">
        العودة للوحة
      </Link>
    </div>
  );
}
