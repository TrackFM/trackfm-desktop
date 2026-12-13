import { useState } from "react";
import { Skeleton } from "./skeleton";
import type { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

interface ImageProps extends PropsWithChildren {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassname?: string;
  placeholderClassname?: string;
  onClick?: () => void;
  skeleton?: boolean;
}

export default function Image({
  src,
  alt,
  className,
  imgClassname,
  placeholderClassname,
  onClick,
  children,
  skeleton = true,
}: ImageProps) {
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);
  const [err, setErr] = useState<boolean>(false);

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative rounded-2xl overflow-hidden size-full shrink-0",
        className,
      )}
    >
      {src && !err ? (
        <>
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setErr(true)}
            onLoad={() => setImgLoaded(true)}
            className={cn(
              "absolute inset-0 size-full object-cover select-none [-webkit-user-drag:none]",
              "transition-opacity duration-200",
              imgLoaded ? "opacity-100" : "opacity-0",
              imgClassname,
            )}
          />
          {!imgLoaded && skeleton && (
            <Skeleton className="absolute inset-0 h-full w-full" />
          )}
        </>
      ) : (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center bg-card/80",
            placeholderClassname,
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}
