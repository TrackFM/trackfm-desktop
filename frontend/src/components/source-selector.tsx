import SourceIcon from "./icons/source-icon";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import type { Source } from "@services/internal/lib/player";
import { useSettings } from "@/stores/settings";

interface SourceSelectorProps {
  sources: Array<Source>;
  onChange: (s: Source) => void;
}

export default function SourceSelector({
  sources,
  onChange,
}: SourceSelectorProps) {
  const configuredSources = useSettings((state) => state.settings.sources);

  const getName = (s: Source) =>
    configuredSources?.find((c) => c.id === s.id)?.name ?? "Unknown Source";

  const items = sources.map((s) => ({
    label: getName(s),
    value: s.id,
  }));

  return (
    <Select
      items={items}
      defaultValue={items[0]?.value}
      onValueChange={(id) => {
        const source = sources.find((s) => s.id === id);
        if (source) onChange(source);
      }}
    >
      <SelectTrigger className="w-fit">
        <SelectValue>
          {(id: string | null) => {
            const source = sources.find((s) => s.id === id);
            if (!source) return null;
            return (
              <span className="flex items-center gap-2">
                <SourceIcon type={source.type} />
                {getName(source)}
              </span>
            );
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectGroup>
          <SelectLabel>Sources</SelectLabel>
          {sources.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              <SourceIcon type={s.type} />
              {getName(s)}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
