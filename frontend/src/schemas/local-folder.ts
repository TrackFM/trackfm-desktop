import { z } from "zod";

export const addLocalFolderSchema = z.object({
  name: z.string().min(3, { error: "Name must be at least 3 characters long" }),
  path: z.string().min(1, { error: "Please select a folder" }),
});

export type addLocalFolderType = z.output<typeof addLocalFolderSchema>;
