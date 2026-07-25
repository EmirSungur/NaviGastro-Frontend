"use client";

import { useEffect, useRef, useState } from "react";
import Image, { type ImageProps } from "next/image";

export default function ImageWithSkeleton({
  wrapperClassName,
  className,
  alt,
  ...props
}: ImageProps & { wrapperClassName?: string }) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // Önbellekten anında yüklenen görsellerde tarayıcı onLoad'ı React
    // listener'ı bağlanmadan önce tetikleyebilir; bu yüzden mount'ta
    // .complete'i de kontrol ediyoruz, yoksa shimmer sonsuza kadar kalır.
    if (imgRef.current?.complete) setLoaded(true);
  }, []);

  return (
    <div className={`relative overflow-hidden ${wrapperClassName ?? ""}`}>
      {!loaded && <div className="skeleton-shimmer absolute inset-0" />}
      <Image
        {...props}
        ref={imgRef}
        alt={alt}
        className={className}
        style={{ opacity: loaded ? 1 : 0, transition: "opacity 0.5s" }}
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}
