import { useState } from "react";
import { Skeleton } from "./skeleton";
import type { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

interface ImageProps extends PropsWithChildren {
  src: string;
  alt: string;
  className?: string;
}

export default function Image({ src, alt, className, children }: ImageProps) {
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);

  return (
    <div className={cn("relative rounded-xl overflow-hidden", className)}>
      {src ? (
        <>
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            className={cn(
              "h-full w-full object-cover select-none [-webkit-user-drag:none]",
              "transition-opacity duration-200",
              imgLoaded ? "opacity-100" : "opacity-0",
            )}
          />
          {!imgLoaded && (
            <Skeleton className="absolute inset-0 h-full w-full" />
          )}
        </>
      ) : (
        children
      )}
    </div>
  );
}
