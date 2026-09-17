import { useRef } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import useSettingsEdit from "@/hooks/use-settings-edit";
import { Button } from "@/components/ui/button";

export function PrimaryColorField() {
  const primaryColorField = useSettingsEdit(
    (s) => s.primaryColor,
    (s, value) => ({ ...s, primaryColor: value }),
  );

  const inputColorRef = useRef<HTMLInputElement>(null);

  return (
    <Field orientation="horizontal">
      <FieldLabel htmlFor="bind">Primary Color</FieldLabel>
      <Button
        variant="outline"
        className="active:not-aria-[haspopup]:translate-y-0"
        onClick={() => inputColorRef.current?.click()}
      >
        <span
          style={{ backgroundColor: primaryColorField.value }}
          className="rounded-full size-4"
          onClick={() => inputColorRef.current?.click()}
        />
        {primaryColorField.value}
      </Button>
      <input
        type="color"
        className="sr-only"
        ref={inputColorRef}
        onChange={(e) => {
          primaryColorField.onValueChange(e.target.value);
          primaryColorField.onBlur();
        }}
      />
    </Field>
  );
}

export function MetadataSeparatorField() {
  const metadataSeparatorField = useSettingsEdit(
    (s) => s.metadataSeparator,
    (s, value) => ({ ...s, metadataSeparator: value }),
  );

  return (
    <Field orientation="horizontal">
      <FieldLabel htmlFor="bind">Metadata Separator</FieldLabel>
      <Input id="bind" className="w-fit" {...metadataSeparatorField} />
    </Field>
  );
}
