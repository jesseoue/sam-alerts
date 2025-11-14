import { z } from "zod";

export const watchlistSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name is too long"),
  keywords: z.string().optional(),
  states: z.array(z.string()).optional().default([]),
  naicsCodes: z.array(z.string()).optional().default([]),
  procurementTypes: z.array(z.string()).optional().default([]),
  setAsideCodes: z.array(z.string()).optional().default([]),
  orgNames: z.array(z.string()).optional().default([]),
  notificationFrequency: z.enum(["immediate", "daily", "weekly"]).default("daily"),
});

export const updateWatchlistSchema = watchlistSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type WatchlistInput = z.infer<typeof watchlistSchema>;
export type UpdateWatchlistInput = z.infer<typeof updateWatchlistSchema>;

