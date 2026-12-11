import Link from 'next/link';
import { BrandMark } from '@/components/Brand';

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-birch-100 px-4">
      <div className="nw-card max-w-md p-8 text-center">
        <div className="mb-4 flex justify-center"><BrandMark /></div>
        <h1 className="font-display text-2xl font-bold text-timber-900">Page not found</h1>
        <p className="mt-1 text-sm text-ink-soft">The page you’re looking for doesn’t exist or has moved.</p>
        <Link href="/" className="mt-5 inline-block rounded-ui bg-honey-600 px-4 py-2 text-sm font-medium text-white hover:bg-honey-700">Back to home</Link>
      </div>
    </div>
  );
}
