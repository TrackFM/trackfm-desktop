import { useRef } from "react";
import { useShallow } from "zustand/shallow";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import SourceIcon from "../icons/source-icon";
import type { MusicSource } from "@services/internal/services";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import useSettingsEdit from "@/hooks/use-settings-edit";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/stores/settings";

export function PreferedMusicSourceField() {
  const { sources, prefered } = useSettings(
    useShallow((state) => ({
      sources: state.settings.sources,
      prefered: state.settings.preferedMusicSource,
    })),
  );
  const preferedColorField = useSettingsEdit(
    (s) => s.preferedMusicSource,
    (s, value) => ({ ...s, preferedMusicSource: value }),
  );

  const items = sources?.map((s) => ({ label: s.name, value: s.id }));

  if (!sources || sources.length === 0) {
    return (
      <Field orientation="horizontal" className="justify-between">
        <div className="space-y-1.25">
          <FieldLabel htmlFor="preferedMusicSource">
            Prefered Music Source
          </FieldLabel>
          <FieldDescription>
            Music source from wich all displayed & played items will use data
            from.
          </FieldDescription>
        </div>
        <Select disabled>
          <SelectTrigger>
            <SelectValue placeholder="No source" />
          </SelectTrigger>
        </Select>
      </Field>
    );
  }

  return (
    <Field orientation="horizontal">
      <FieldLabel htmlFor="bind">Prefered Music Source</FieldLabel>
      <Select
        items={items}
        defaultValue={
          sources.find((s) => s.id == prefered) ? prefered : sources[0]?.id
        }
        onValueChange={(s) => preferedColorField.onValueChange(s as string)}
        disabled={sources.length === 1}
      >
        <SelectTrigger
          className="w-fit max-w-52"
          value={preferedColorField.value}
          onBlur={preferedColorField.onBlur}
        >
          <SelectValue>
            {(id: string | null) => {
              const source = sources?.find((s) => s.id === id) as MusicSource;
              if (!source) return null;

              return (
                <span className="flex items-center gap-2">
                  <SourceIcon type={source.provider} />
                  {source.name}
                </span>
              );
            }}
          </SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} align="end">
          <SelectGroup>
            <SelectLabel>Sources</SelectLabel>
            {sources?.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                <SourceIcon type={s.provider} />
                {s.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

export function PrimaryColorField() {
  const primaryColorField = useSettingsEdit(
    (s) => s.primaryColor,
    (s, value) => ({ ...s, primaryColor: value }),
  );

  const inputColorRef = useRef<HTMLInputElement>(null);

  return (
    <Field orientation="horizontal" className="justify-between">
      <div className="space-y-1.25">
        <FieldLabel htmlFor="bind">Primary Color</FieldLabel>
        <FieldDescription>Primary color used in the app.</FieldDescription>
      </div>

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
    <Field orientation="horizontal" className="justify-between">
      <div className="space-y-1.25">
        <FieldLabel htmlFor="separator">Metadata Separator</FieldLabel>
        <FieldDescription>
          String that split for instance album artist names (e.g. "artist1;
          artists2" )
        </FieldDescription>
      </div>
      <Input id="separator" className="w-25" {...metadataSeparatorField} />
    </Field>
  );
}

export function MetadataCacheImageField() {
  const metadataCacheImageField = useSettingsEdit(
    (s) => s.metadata.cacheImages,
    (s, value) => ({ ...s, metadata: { ...s.metadata, cacheImages: value } }),
  );

  return (
    <Field orientation="horizontal" className="justify-between">
      <div className="space-y-1.25">
        <FieldLabel htmlFor="cacheImage">Cache Images</FieldLabel>
        <FieldDescription>
          Write Album & Artists images to disk instead of fetching it over the
          internet.
        </FieldDescription>
      </div>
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

export function ShowBufferedField() {
  const showBufferedField = useSettingsEdit(
    (s) => s.showBuffered,
    (s, value) => ({ ...s, showBuffered: value }),
  );

  return (
    <Field orientation="horizontal" className="justify-between">
      <div className="space-y-1.25">
        <FieldLabel htmlFor="showBuffered">Show Player Buffer</FieldLabel>
        <FieldDescription>
          Display on the player bar how much of the song is downloaded in
          advance
        </FieldDescription>
      </div>
      <Switch
        id="showBuffered"
        checked={showBufferedField.value}
        onCheckedChange={(e) => {
          showBufferedField.onValueChange(e);
          showBufferedField.onBlur();
        }}
      />
    </Field>
  );
}
