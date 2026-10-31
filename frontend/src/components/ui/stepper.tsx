import { createContext, useContext, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "./button";
import { Separator } from "./separator";
import type { Dispatch, PropsWithChildren, SetStateAction } from "react";
import { cn } from "@/lib/utils";

interface StepperContextProps {
  step: number;
  setStep: Dispatch<SetStateAction<number>>;
}

const StepperContext = createContext<StepperContextProps | null>(null);

function useStepper() {
  const context = useContext(StepperContext);

  if (!context) throw new Error("useStepper must be used within a Stepper.");

  return context;
}

interface StepperProps extends PropsWithChildren {
  defaultStep?: number;
  className?: string;
  value?: number;
  onValueChange?: Dispatch<SetStateAction<number>>;
}

export function Stepper({
  className,
  defaultStep,
  value,
  onValueChange,
  children,
}: StepperProps) {
  const [step, setStep] = useState(defaultStep ?? 0);

  return (
    <StepperContext.Provider
      value={{ step: value ?? step, setStep: onValueChange ?? setStep }}
    >
      <div className={cn("flex flex-col gap-4", className)}>{children}</div>
    </StepperContext.Provider>
  );
}

interface StepperListProps extends PropsWithChildren {
  className?: string;
}

export default function StepperList({ className, children }: StepperListProps) {
  return (
    <div className={cn("flex gap-1 items-center", className)}>{children}</div>
    // if not last add seprtor
  );
}

interface StepProps {
  value: number;
  label: string;
}

export function Step({ value, label }: StepProps) {
  const { step, setStep } = useStepper();

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => setStep(value)}
        className="flex items-center gap-2 py-5 px-2"
      >
        <div
          className={cn(
            "rounded flex items-center justify-center size-5 aspect-square p-3 border border-primary/40",
            step >= value && "bg-primary",
          )}
        >
          {step > value ? <Check /> : value + 1}
        </div>
        <p className="hidden xs:block">{label}</p>
      </Button>
      <Separator className="shrink data-horizontal:h-0.5 last:hidden" />
    </>
  );
}

interface StepperContentProps extends PropsWithChildren {
  value: number;
}

export function StepperContent({ value, children }: StepperContentProps) {
  const { step } = useStepper();

  return step === value ? children : null;
}
