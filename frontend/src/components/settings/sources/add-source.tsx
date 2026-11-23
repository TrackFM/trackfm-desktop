import {
  AlertCircleIcon,
  ArrowRight,
  Eye,
  EyeOff,
  Files,
  FolderOpen,
  Plus,
} from "lucide-react";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AddJellyfinServer } from "@services/internal/services/jellyfinprovider";
import { SelectFolder } from "@services/internal/services/settingsservice";
import { AddFolder } from "@services/internal/services/filesprovider";
import { Events } from "@wailsio/runtime";
import type { Dispatch, SetStateAction } from "react";
import type { addJellyfinSchemaType } from "@/schemas/jellyfin";
import type { addLocalFolderType } from "@/schemas/local-folder";
import { addLocalFolderSchema } from "@/schemas/local-folder";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { JellyfinIcon } from "@/components/icons/jellyfin-icon";
import { addJellyfinSchema } from "@/schemas/jellyfin";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import StepperList, {
  Step,
  Stepper,
  StepperContent,
} from "@/components/ui/stepper";
import { NavidromeIcon } from "@/components/icons/navifrome-icon";
import Loader from "@/components/icons/loader";
import { usePanels } from "@/stores/panels";

export default function AddSource() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [sourceType, setSourceType] = useState("local");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setStep(0);
        setSourceType("local");
        setOpen(next);
      }}
    >
      <DialogTrigger
        render={
          <Button>
            <Plus /> Add
          </Button>
        }
      />

      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg">Add a Music Source</DialogTitle>
        </DialogHeader>

        <Stepper value={step} onValueChange={setStep}>
          <StepperList>
            <Step value={0} label="Provider" />

            <Step value={1} label="Setup" />
          </StepperList>

          <StepperContent value={0}>
            <SourceTab
              source={sourceType}
              setSource={setSourceType}
              next={() => setStep(1)}
              close={() => setOpen(false)}
            />
          </StepperContent>

          <StepperContent value={1}>
            {sourceType === "local" && (
              <AddLocal close={() => setOpen(false)} />
            )}
            {sourceType === "jellyfin" && (
              <AddJellyfin close={() => setOpen(false)} />
            )}
          </StepperContent>
        </Stepper>
      </DialogContent>
    </Dialog>
  );
}

interface SourceTabProps {
  source: string;
  setSource: Dispatch<SetStateAction<string>>;
  next: () => void;
  close: () => void;
}

function SourceTab({ source, setSource, next, close }: SourceTabProps) {
  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="grid w-full gap-2 sm:grid-cols-2">
        <FieldLabel htmlFor="local-source" className="min-h-24">
          <Field orientation="horizontal" className="h-full">
            <FieldContent className="gap-2 h-full">
              <FieldTitle className="text-base">
                <Files className="size-6" strokeWidth={1.25} /> Local Files
              </FieldTitle>
              <FieldDescription className="flex h-full items-center">
                Enjoy your music from your own local files with the TrackFM
                experience
              </FieldDescription>
            </FieldContent>
            <Checkbox
              id="local-source"
              checked={source === "local"}
              onCheckedChange={(checked) => setSource(checked ? "local" : "")}
            />
          </Field>
        </FieldLabel>
        <FieldLabel htmlFor="jellyfin-source" className="min-h-24">
          <Field orientation="horizontal" className="h-full">
            <FieldContent className="gap-2 h-full">
              <FieldTitle className="text-base">
                <JellyfinIcon className="size-6" /> Jellyfin
              </FieldTitle>
              <FieldDescription className="flex h-full items-center">
                Connect your Jellyfin server and stream your music
              </FieldDescription>
            </FieldContent>
            <Checkbox
              id="jellyfin-source"
              checked={source === "jellyfin"}
              onCheckedChange={(checked) =>
                setSource(checked ? "jellyfin" : "")
              }
            />
          </Field>
        </FieldLabel>
        <FieldLabel htmlFor="navidrome-source" className="opacity-60 min-h-24">
          <Field orientation="horizontal" className="h-full">
            <FieldContent className="gap-2 h-full">
              <FieldTitle className="text-base">
                <NavidromeIcon className="size-6" /> Navidrome
              </FieldTitle>
              <FieldDescription className="flex h-full items-center">
                Connect your Navidrome server and stream your music, Coming Soon
              </FieldDescription>
            </FieldContent>
            <Checkbox id="navidrome-source" checked={false} disabled />
          </Field>
        </FieldLabel>
      </div>

      <div className="mt-auto flex items-center justify-end gap-2">
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button onClick={next} disabled={!source}>
          Next <ArrowRight />
        </Button>
      </div>
    </div>
  );
}

interface SetupStepProps {
  close: () => void;
}

function AddJellyfin({ close }: SetupStepProps) {
  const queryClient = useQueryClient();
  const openPanel = usePanels((state) => state.open);
  const [showPassword, setShowPassword] = useState(false);

  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: ({ name, url, username, password }: addJellyfinSchemaType) =>
      AddJellyfinServer(name, url, username, password),
    onSuccess: async () => {
      form.reset();
      close();
      // TODO: open do not toggle
      openPanel("tasks");
      await queryClient.invalidateQueries({
        queryKey: ["albums-home"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["recent-albums"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["most-played-tracks"],
      });
    },
  });

  const form = useForm({
    defaultValues: {
      name: "",
      url: "",
      username: "",
      password: "",
    } satisfies addJellyfinSchemaType,
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
    validators: {
      onDynamic: addJellyfinSchema,
    },
    onSubmit: ({ value }) => mutate(value),
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      {isError && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Failed to add Jellyfin Server</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <form.Field
        name="name"
        children={(field) => {
          const error = field.state.meta.errors[0];
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid;

          return (
            <FieldGroup>
              <Field data-invalid={isInvalid} orientation="responsive">
                <FieldContent>
                  <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                  <FieldDescription>
                    Label to identify uniquely this source among others
                  </FieldDescription>
                </FieldContent>
                <div className="flex w-full flex-col gap-2 @md/field-group:w-56!">
                  <Input
                    className="w-full"
                    name={field.name}
                    placeholder="my beauitiful server"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                  />

                  {isInvalid && <FieldError>{error?.message}</FieldError>}
                </div>
              </Field>
            </FieldGroup>
          );
        }}
      />

      <form.Field
        name="url"
        children={(field) => {
          const error = field.state.meta.errors[0];
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid;

          return (
            <FieldGroup>
              <Field data-invalid={isInvalid} orientation="responsive">
                <FieldContent>
                  <FieldLabel htmlFor={field.name}>Server Address</FieldLabel>
                  <FieldDescription>
                    Reachable URL of the Jellyfin server
                  </FieldDescription>
                </FieldContent>

                <div className="flex w-full flex-col gap-2 @md/field-group:w-56!">
                  <Input
                    className="w-full"
                    name={field.name}
                    placeholder="https://my.jellyfin.com"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                  />

                  {isInvalid && <FieldError>{error?.message}</FieldError>}
                </div>
              </Field>
            </FieldGroup>
          );
        }}
      />
      <form.Field
        name="username"
        children={(field) => {
          const error = field.state.meta.errors[0];
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid;

          return (
            <FieldGroup>
              <Field data-invalid={isInvalid} orientation="responsive">
                <FieldContent>
                  <FieldLabel htmlFor={field.name}>Username</FieldLabel>
                  <FieldDescription>
                    Server account username to use for login
                  </FieldDescription>
                </FieldContent>

                <div className="flex w-full flex-col gap-2 @md/field-group:w-56!">
                  <Input
                    className="w-full"
                    name={field.name}
                    placeholder="Server username"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                  />
                  {isInvalid && <FieldError>{error?.message}</FieldError>}
                </div>
              </Field>
            </FieldGroup>
          );
        }}
      />
      <form.Field
        name="password"
        children={(field) => {
          const error = field.state.meta.errors[0];
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid;

          return (
            <FieldGroup>
              <Field data-invalid={isInvalid} orientation="responsive">
                <FieldContent>
                  <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                  <FieldDescription>
                    Account password used for login
                  </FieldDescription>
                </FieldContent>

                <div className="flex w-full flex-col gap-2 @md/field-group:w-56!">
                  <InputGroup className="w-full">
                    <InputGroupInput
                      name={field.name}
                      type={showPassword ? "text" : "password"}
                      placeholder="Server password"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                    />
                    <InputGroupAddon align="inline-end">
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        {showPassword ? <EyeOff /> : <Eye />}
                      </Button>
                    </InputGroupAddon>
                  </InputGroup>
                  {isInvalid && <FieldError>{error?.message}</FieldError>}
                </div>
              </Field>
            </FieldGroup>
          );
        }}
      />

      <form.Subscribe
        selector={(state) => [state.canSubmit]}
        children={([canSubmit]) => (
          <div className="mt-auto flex justify-end gap-2">
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit || isPending}>
              {isPending ? (
                <>
                  <Loader />
                  Adding
                </>
              ) : (
                <>
                  Add
                  <Plus />
                </>
              )}
            </Button>
          </div>
        )}
      />
    </form>
  );
}

function AddLocal({ close }: SetupStepProps) {
  const queryClient = useQueryClient();
  const openPanel = usePanels((state) => state.open);

  const { mutate, isError, error, isPending } = useMutation({
    mutationFn: ({ name, path }: addLocalFolderType) => AddFolder(name, path),
    onSuccess: async () => {
      form.reset();
      close();
      openPanel("tasks");
      await queryClient.invalidateQueries({
        queryKey: ["albums-home"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["recent-albums"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["most-played-tracks"],
      });
    },
  });

  const form = useForm({
    defaultValues: {
      name: "",
      path: "",
    } satisfies addLocalFolderType,
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
    validators: {
      onDynamic: addLocalFolderSchema,
    },
    onSubmit: ({ value }) => mutate(value),
  });

  useEffect(() => {
    const unsub = Events.On("files:dropped", ({ data }) => {
      if (data.targetId !== "add-local-folder") return;

      if (data?.files?.[0]) {
        form.setFieldValue("name", data.files[0].base);
        form.setFieldValue("path", data.files[0].path);
      }
    });

    return () => unsub();
  }, []);

  const { mutate: selectFolder } = useMutation({
    mutationFn: () => SelectFolder("Select a Music Folder"),
    onSuccess: (data) => {
      if (data) {
        if (!form.state.values.name) {
          form.setFieldValue("name", () => data.name);
        }
        form.setFieldValue("path", () => data.path);
      }
    },
  });

  return (
    <div className="flex flex-col gap-4 h-full">
      <form
        className="flex flex-col gap-4 h-full"
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
      >
        {isError && (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>Failed to add Local Folder</AlertTitle>
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )}
        <form.Field
          name="name"
          children={(field) => {
            const error = field.state.meta.errors[0];
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;

            return (
              <FieldGroup>
                <Field data-invalid={isInvalid} orientation="responsive">
                  <FieldContent>
                    <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                    <FieldDescription>
                      Label to identify uniquely this source among others
                    </FieldDescription>
                  </FieldContent>
                  <div className="flex w-full flex-col gap-2 @md/field-group:w-56!">
                    <Input
                      className="w-full"
                      name={field.name}
                      placeholder="my beauitiful folder"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                    />

                    {isInvalid && <FieldError>{error?.message}</FieldError>}
                  </div>
                </Field>
              </FieldGroup>
            );
          }}
        />

        <form.Field
          name="path"
          children={(field) => {
            const error = field.state.meta.errors[0];
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;

            return (
              <Field data-invalid={isInvalid} orientation="vertical">
                <FieldContent>
                  <FieldLabel htmlFor={field.name}>Folder</FieldLabel>
                  <FieldDescription>
                    Select a folder on your device
                  </FieldDescription>
                </FieldContent>

                <button
                  id="add-local-folder"
                  data-file-drop-target
                  type="button"
                  onClick={() => selectFolder()}
                  disabled={isPending}
                  aria-invalid={isInvalid}
                  className="flex w-full shrink-0 flex-col gap-2 border h-30 border-dashed rounded p-2 justify-center items-center text-center opacity-70 hover:opacity-100 transition-opacity duration-200 hover:cursor-pointer aria-invalid:border-destructive"
                >
                  <FolderOpen strokeWidth={1.5} />
                  {field.state.value ? (
                    <>
                      <span className="break-all text-sm font-medium">
                        {field.state.value}
                      </span>
                      <span className="text-xs">Click to change folder</span>
                    </>
                  ) : (
                    "Select a Folder (click or drag & drop)"
                  )}
                </button>
                {isInvalid && <FieldError>{error?.message}</FieldError>}
              </Field>
            );
          }}
        />

        <form.Subscribe
          selector={(state) => [state.canSubmit]}
          children={([canSubmit]) => (
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={!canSubmit || isPending}>
                {isPending ? (
                  <>
                    <Loader />
                    Adding
                  </>
                ) : (
                  <>
                    Add
                    <Plus />
                  </>
                )}
              </Button>
            </div>
          )}
        />
      </form>
    </div>
  );
}
