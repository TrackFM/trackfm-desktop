import { Slider as SliderPrimitive } from "@base-ui/react/slider";

import { useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { cn } from "@/lib/utils";

interface SliderProps extends SliderPrimitive.Root.Props {
  formatter?: (value: number) => string;
  bufferedValue?: number;
}

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  bufferedValue,
  formatter,
  ...props
}: SliderProps) {
  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [min];

  const [tooltipVisible, setTooltipVisible] = useState(false);

  return (
    <SliderPrimitive.Root
      className={cn(
        "data-horizontal:w-full data-vertical:h-full group/slider",
        className,
      )}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="center"
      {...props}
    >
      <SliderPrimitive.Control
        onMouseEnter={() => setTooltipVisible(true)}
        onMouseLeave={() => setTooltipVisible(false)}
        className="relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col"
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative grow overflow-hidden rounded bg-background/70 select-none data-horizontal:h-1.75 data-horizontal:w-full data-vertical:h-full data-vertical:w-1"
        >
          {bufferedValue != null && (
            <div
              className="absolute h-full bg-white/15 select-none rounded transition-[width] duration-250 ease-out"
              style={{ width: `${bufferedValue}%` }}
            />
          )}
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className="group-hover/slider:bg-primary bg-white transition-colors duration-200 select-none data-horizontal:h-full data-vertical:w-full rounded"
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <Tooltip key={index} open={tooltipVisible}>
            <TooltipTrigger
              render={
                <SliderPrimitive.Thumb
                  data-slot="slider-thumb"
                  className="opacity-0 group-hover/slider:opacity-100 duration-200 relative block w-2 h-4 shrink-0 rounded-full border border-ring bg-primary ring-ring/50 transition-[color,box-shadow,opacity] select-none after:absolute after:-inset-2 hover:ring-2 focus-visible:ring-3 focus-visible:outline-hidden active:ring-3 disabled:pointer-events-none disabled:opacity-50"
                />
              }
            />
            {
              <TooltipContent>
                {formatter ? formatter(value as number) : value}
              </TooltipContent>
            }
          </Tooltip>
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider };
