import "server-only";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export const subscribers = "vision_subscribers";
export const settingsTable = "vision_settings";

export function database() {
  const url = process.env.SUPABASE_URL?.trim();
  const secret = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !secret) throw new Error("Supabase is unconfigured");
  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

export const subscriberInput = z.object({
  mobile: z.string().trim().regex(/^\+?[0-9]{7,15}$/, "Enter a valid mobile number with 7 to 15 digits"),
  service: z.string().trim().min(1).max(80),
  subscriptionDate: z.iso.date(),
  validity: z.string().trim().max(40).default("Custom"),
  expiryDate: z.iso.date(),
  isBlocked: z.boolean().default(false),
}).refine((row) => row.expiryDate >= row.subscriptionDate, {
  message: "Expiry date must be on or after the subscription date",
});

export const settingsInput = z.object({
  companyName: z.string().trim().min(1).max(100),
  supportEmail: z.string().trim().max(254).pipe(z.union([z.email(), z.literal("")])),
});

export function toSubscriberRow(input: z.infer<typeof subscriberInput>) {
  return {
    mobile: input.mobile,
    service: input.service,
    subscription_date: input.subscriptionDate,
    validity: input.validity,
    expiry_date: input.expiryDate,
    is_blocked: input.isBlocked,
  };
}

export function fromSubscriberRow(row: ReturnType<typeof toSubscriberRow> & { id: string }) {
  return {
    id: row.id,
    mobile: row.mobile,
    service: row.service,
    subscriptionDate: row.subscription_date,
    validity: row.validity,
    expiryDate: row.expiry_date,
    isBlocked: row.is_blocked,
  };
}

export async function getPublicSupportEmail() {
  try {
    const { data, error } = await database().from(settingsTable).select("support_email").eq("id", 1).single();
    return error ? "" : data.support_email;
  } catch {
    return "";
  }
}
