import { cn } from "@/lib/utils";

interface LogoMiniProps {
  className?: string;
}

export function LogoMini({ className }: LogoMiniProps) {
  return (
    <svg
      width="512"
      height="512"
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <g clipPath="url(#clip0_2_12)">
        <rect width="512" height="512" rx="50" fill="#9F8CDC" />
        <circle cx="117" cy="256" r="50" fill="white" />
        <rect x="191" y="101" width="40" height="310" rx="15" fill="white" />
        <rect x="255" y="149" width="40" height="214" rx="15" fill="white" />
        <rect x="319" y="121" width="40" height="270" rx="15" fill="white" />
        <rect
          x="423"
          y="193"
          width="40"
          height="104"
          rx="15"
          transform="rotate(90 423 193)"
          fill="white"
        />
      </g>
      <defs>
        <clipPath id="clip0_2_12">
          <rect width="512" height="512" fill="white" />
        </clipPath>
      </defs>
    </svg>
  );
}

interface LogoFullProps {
  className?: string;
  classNameLogo?: string;
  classNameText?: string;
}

export function LogoFull({
  className,
  classNameLogo,
  classNameText,
}: LogoFullProps) {
  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <LogoMini className={cn("size-8", classNameLogo)} />
      <span className={classNameText}>TrackFM</span>
    </div>
  );
}
