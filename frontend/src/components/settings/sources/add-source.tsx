import {
  AlertCircleIcon,
  Eye,
  EyeOff,
  Folder,
  FolderPlus,
  Loader,
  Plus,
} from "lucide-react";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { AddJellyfinServer } from "@services/internal/services/jellyfinprovider";
import { AddFolder } from "@services/internal/services/filesprovider";
import type { addJellyfinSchemaType } from "@/schemas/jellyfin";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { JellyfinIcon } from "@/components/jellyfin-icon";
import { addJellyfinSchema } from "@/schemas/jellyfin";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { toast } from "@/components/ui/toast";
import { tryCatch } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AddSource() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button>
            <Plus /> Add
          </Button>
        }
      />

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Music Source</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="local">
          <TabsList className="group-data-horizontal/tabs:h-9 w-full">
            <TabsTrigger value="local">
              <Folder fill="white" stroke="wite" /> Files
            </TabsTrigger>
            <TabsTrigger value="jellyfin">
              <JellyfinIcon className="size-5" /> Jellyfin
            </TabsTrigger>
          </TabsList>
          <TabsContent value="local">
            <LocalTab />
          </TabsContent>
          <TabsContent value="jellyfin">
            <JellyfinTab onSucces={() => setOpen(false)} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function LocalTab() {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleLocalFolderSelect = async () => {
    // TODO: method to select folder then pass it as path in the args to add it
    const { error } = await tryCatch(AddFolder());

    if (error) {
      toast.add({
        type: "error",
        title: "Failed to add local music folder",
        description: error.message,
      });
    } else {
      toast.add({
        type: "success",
        title: "Successfully added music folder",
      });
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.click()}
      className="h-42 flex flex-col justify-center items-center gap-2 border border-dashed rounded-lg mt-2 hover:cursor-pointer hover:opacity-70 transition-opacity duration-200"
    >
      <FolderPlus strokeWidth={1.5} />
      Add local music folder
    </div>
  );
}

interface JellyfinTabProps {
  onSucces: () => void;
}

function JellyfinTab({ onSucces }: JellyfinTabProps) {
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = useState(false);

  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: ({ name, url, username, password }: addJellyfinSchemaType) =>
      AddJellyfinServer(name, url, username, password),
    onSuccess: async () => {
      form.reset();
      onSucces();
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
            <Field data-invalid={isInvalid}>
              <FieldLabel>Name</FieldLabel>

              <Input
                name={field.name}
                placeholder="my beauitiful server"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />

              {isInvalid && <FieldError>{error?.message}</FieldError>}
            </Field>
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
            <Field data-invalid={isInvalid}>
              <FieldLabel>Server Address</FieldLabel>

              <Input
                name={field.name}
                placeholder="https://my.jellyfin.com"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />

              {isInvalid && <FieldError>{error?.message}</FieldError>}
            </Field>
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
            <Field data-invalid={isInvalid}>
              <FieldLabel>Username</FieldLabel>
              <Input
                name={field.name}
                placeholder="Server username"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {isInvalid && <FieldError>{error?.message}</FieldError>}
            </Field>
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
            <Field data-invalid={isInvalid}>
              <FieldLabel htmlFor={field.name}>Password</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  name={field.name}
                  type={showPassword ? "text" : "password"}
                  placeholder="Server password"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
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
            </Field>
          );
        }}
      />

      <form.Subscribe
        selector={(state) => [state.canSubmit]}
        children={([canSubmit]) => (
          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={!canSubmit || isPending}>
              {isPending ? (
                <>
                  <Loader className="size-5" />
                  Adding
                </>
              ) : (
                "Add"
              )}
            </Button>
          </div>
        )}
      />
    </form>
  );
}
