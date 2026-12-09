"use client";

import { useState } from "react";

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ProductImage({ src, alt, className = "" }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-200 via-stone-200 to-zinc-300 text-zinc-600 ${className}`}
      >
        <span className="font-serif text-2xl tracking-[0.2em] uppercase text-zinc-700">
          AV
        </span>
        <span className="mt-1 px-4 text-center text-[11px] uppercase tracking-widest text-zinc-500">
          {alt}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
