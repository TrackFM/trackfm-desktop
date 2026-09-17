import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import useSettingsEdit from "@/hooks/use-settings-edit";

export function PlayerServerBindField() {
  const bindField = useSettingsEdit(
    (s) => s.player.bind,
    (s, value) => ({ ...s, player: { ...s.player, bind: value } }),
  );

  return (
    <Field orientation="horizontal" className="justify-between">
      <div className="space-y-1.25">
        <FieldLabel htmlFor="port">Player Server Bind</FieldLabel>
        <FieldDescription>
          Set the bind where the player server will listen on
        </FieldDescription>
      </div>
      <Input id="bind" className="w-fit" {...bindField} />
    </Field>
  );
}

export function PlayerServerPortField() {
  const bindField = useSettingsEdit(
    (s) => s.player.port,
    (s, value) => ({ ...s, player: { ...s.player, port: value } }),
  );

  return (
    <Field orientation="horizontal" className="justify-between">
      <div className="space-y-1.25">
        <FieldLabel htmlFor="port">Player Server Port</FieldLabel>
        <FieldDescription>
          Set the port on which the player server will listen on
        </FieldDescription>
      </div>
      <Input id="port" type="number" className="w-fit" {...bindField} />
    </Field>
  );
}
