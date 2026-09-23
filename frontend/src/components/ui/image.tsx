import { useEffect, useRef, useState } from "react";
import { Skeleton } from "./skeleton";
import { cn } from "@/lib/utils";

interface ImageProps {
  src: string;
  alt: string;
  className?: string;
}

export default function Image({ src, alt, className }: ImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);

  const img = imgRef.current;
  console.log(img?.naturalWidth, img?.naturalHeight);

  return (
    <div className={cn("relative", className)}>
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setImgLoaded(true)}
        className={cn(
          "h-full w-full object-cover rounded",
          "transition-opacity duration-200",
          imgLoaded ? "opacity-100" : "opacity-0",
        )}
      />
      {!imgLoaded && <Skeleton className="absolute inset-0 h-full w-full" />}
    </div>
  );
}
