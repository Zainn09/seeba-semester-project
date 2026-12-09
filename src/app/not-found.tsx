import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-24 text-center">
      <p className="text-6xl font-bold text-indigo-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">This page could not be found</h1>
      <p className="mt-2 max-w-md text-slate-600">
        The page you are looking for doesn&apos;t exist or the product is no longer available.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/"
          className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
        >
          Back home
        </Link>
        <Link
          href="/products"
          className="rounded-lg border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
        >
          Browse products
        </Link>
      </div>
    </div>
  );
}
