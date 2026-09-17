import { useRef } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import useSettingsEdit from "@/hooks/use-settings-edit";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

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
    (s) => s.metadata.separator,
    (s, value) => ({ ...s, metadata: { ...s.metadata, separator: value } }),
  );

  return (
    <Field orientation="horizontal">
      <FieldLabel htmlFor="separator">Metadata Separator</FieldLabel>
      <Input id="separator" className="w-fit" {...metadataSeparatorField} />
    </Field>
  );
}

export function MetadataCacheImageField() {
  const metadataCacheImageField = useSettingsEdit(
    (s) => s.metadata.cacheImages,
    (s, value) => ({ ...s, metadata: { ...s.metadata, cacheImages: value } }),
  );

  return (
    <Field orientation="horizontal">
      <FieldLabel htmlFor="cacheImage">Cache Images</FieldLabel>
      <Switch
        id="cacheImage"
        checked={metadataCacheImageField.value}
        onCheckedChange={(e) => {
          metadataCacheImageField.onValueChange(e);
          metadataCacheImageField.onBlur();
        }}
      />
    </Field>
  );
}
