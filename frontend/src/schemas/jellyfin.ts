import { z } from "zod";

export const addJellyfinSchema = z.object({
  name: z
    .string()
    .min(3, { error: "Name must be at least 3 characters long" })
    .trim(),
  // TODO: refine to check if jellyfin server by querying public endpoint (system info ?)
  url: z.url({ error: "Please enter a valid URL" }).trim(),
  username: z.string().trim().min(1, { error: "Provide a server username" }),
  password: z.string().trim().min(1, { error: "Provide a server password" }),
});

export type addJellyfinSchemaType = z.output<typeof addJellyfinSchema>;
