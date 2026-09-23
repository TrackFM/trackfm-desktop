import { useEffect, useRef, useState } from "react";

export function useScrollParent(deps: Array<any> = []) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollParent, setScrollParent] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const viewport = containerRef.current?.closest<HTMLElement>(
      '[data-slot="scroll-area-viewport"]',
    );

    if (viewport) setScrollParent(viewport);
  }, deps);

  return { containerRef, scrollParent };
}
