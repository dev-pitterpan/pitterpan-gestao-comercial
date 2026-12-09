"use client";
import { useEffect, useRef, useState } from "react";
import {
  productPlaceholder,
  productThumbnailSources,
} from "../../lib/admin/product-thumbnail";
export default function ProductThumbnail({
  src,
  fallbackSrc,
}: {
  src: string | null;
  fallbackSrc?: string | null;
}) {
  const sources = productThumbnailSources(src, fallbackSrc);
  // Reset error state whenever a refresh supplies different image URLs.
  return <ThumbnailImage key={sources.join("|")} sources={sources} />;
}
function ThumbnailImage({ sources }: { sources: string[] }) {
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLImageElement>(null);
  const source = sources[index];
  useEffect(() => {
    // Cached failures can finish before the page hydrates and binds onError.
    if (
      ref.current?.complete &&
      ref.current.naturalWidth === 0 &&
      index < sources.length - 1
    )
      setIndex(index + 1);
  }, [index, sources]);
  return (
    <img
      ref={ref}
      src={source}
      alt=""
      title={source === productPlaceholder ? "Foto indisponível" : undefined}
      width={48}
      height={48}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (index < sources.length - 1) setIndex(index + 1);
      }}
    />
  );
}
