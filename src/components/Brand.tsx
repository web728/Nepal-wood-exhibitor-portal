'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
export function BrandMark({ className = '' }: { className?: string }) {
  const [hasLogo,setHasLogo]=useState(true);
  return <span className={`inline-flex min-w-0 items-center gap-2 ${className}`}>{hasLogo ? <Image src="/logo/logo.png" alt="Nepal Wood" width={140} height={50} className="h-10 w-auto max-w-[140px] object-contain" unoptimized onError={()=>setHasLogo(false)} /> : <span className="font-semibold text-crimson-600">Nepal Wood</span>}<span className="hidden border-l border-birch-300 pl-2 text-xs font-medium text-ink-muted sm:inline">Exhibitor Portal</span></span>;
}
export function BrandLink({ href = '/' }: { href?: string }) { return <Link href={href}><BrandMark /></Link>; }
