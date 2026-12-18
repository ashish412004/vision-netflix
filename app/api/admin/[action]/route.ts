import { NextRequest, NextResponse } from "next/server";
import { ZodError, z } from "zod";
import { adminConfig, adminCookie, hasSession, newSession, sameValue, sessionSeconds } from "@/lib/admin-session";
import { database, fromSubscriberRow, settingsInput, settingsTable, subscriberInput, subscribers, toSubscriberRow } from "@/lib/vision-data";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ action: string }> };

function reply(payload: object, status = 200) {
  return NextResponse.json(payload, { status, headers: { "Cache-Control": "no-store" } });
}

function fail(message: string, status: number) {
  return reply({ ok: false, message }, status);
}

function validOrigin(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get("host") || request.nextUrl.host);
  } catch {
    return false;
  }
}

function writeError(error: { code: string } | null) {
  if (!error) return null;
  if (error.code === "23505") return fail("This mobile number is already registered.", 409);
  return fail("The database could not save that change. Check your Supabase setup and retry.", 503);
}

export async function GET(request: NextRequest, context: Context) {
  const { action } = await context.params;
  if (action !== "data" && action !== "activity") return fail("Not found.", 404);
  if (!hasSession(request)) return fail("Sign in to continue.", 401);
  try {
    const db = database();
    if (action === "activity") {
      const { data, error } = await db.from("vision_activity").select("id,occurred_at,entity,action")
        .order("occurred_at", { ascending: false }).order("id", { ascending: false }).limit(100);
      if (error) return fail("Activity is unavailable. Apply supabase/setup.sql to enable it.", 503);
      return reply({ ok: true, activity: data });
    }

    const settings = await db.from(settingsTable).select("company_name,support_email").eq("id", 1).single();
    if (settings.error) return fail("Database unavailable. Check the Supabase setup.", 503);

    const customers = [];
    const pageSize = 500;
    for (let start = 0; ; start += pageSize) {
      const page = await db.from(subscribers).select("*").order("id").range(start, start + pageSize - 1);
      if (page.error) return fail("Database unavailable. Check the Supabase setup.", 503);
      customers.push(...page.data.map(fromSubscriberRow));
      if (page.data.length < pageSize) break;
    }
    customers.sort((a, b) => a.mobile.localeCompare(b.mobile));

    return reply({ ok: true, data: {
      customers,
      settings: { companyName: settings.data.company_name, supportEmail: settings.data.support_email },
    } });
  } catch {
    return fail("Database unavailable. Check the Supabase setup.", 503);
  }
}

export async function POST(request: NextRequest, context: Context) {
  if (!validOrigin(request)) return fail("Invalid request origin.", 403);
  const { action } = await context.params;
  if (action === "logout") {
    const response = reply({ ok: true });
    response.cookies.set(adminCookie, "", { httpOnly: true, path: "/", sameSite: "strict", maxAge: 0 });
    return response;
  }
  if (action !== "login" && !hasSession(request)) return fail("Sign in to continue.", 401);
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return fail("Send the request as JSON.", 415);
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 500_000) return fail("The request is too large.", 413);
    body = JSON.parse(raw);
  } catch {
    return fail("Invalid JSON.", 400);
  }

  if (action === "login") {
    const config = adminConfig();
    if (!config) return fail("Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET to enable admin sign-in.", 503);
    const input = z.object({ password: z.string().max(1024) }).safeParse(body);
    if (!input.success || !sameValue(input.data.password, config.password)) {
      return fail("Invalid admin password.", 401);
    }

    const host = request.headers.get("host") || request.nextUrl.host;
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host);
    const response = reply({ ok: true });
    response.cookies.set(adminCookie, newSession(config), {
      httpOnly: true,
      secure: !local || request.nextUrl.protocol === "https:",
      sameSite: "strict",
      path: "/",
      maxAge: sessionSeconds,
    });
    return response;
  }

  try {
    const db = database();
    if (action === "customer") {
      const toggle = z.object({ id: z.uuid(), isBlocked: z.boolean() }).strict().safeParse(body);
      if (toggle.success) {
        const { data, error } = await db.from(subscribers).update({ is_blocked: toggle.data.isBlocked })
          .eq("id", toggle.data.id).select("id").maybeSingle();
        return writeError(error) ?? (data ? reply({ ok: true }) : fail("Subscriber not found.", 404));
      }
      const { id } = z.object({ id: z.uuid().nullish() }).parse(body);
      const row = toSubscriberRow(subscriberInput.parse(body));
      const query = id ? db.from(subscribers).update(row).eq("id", id) : db.from(subscribers).insert(row);
      const { data, error } = await query.select("*").maybeSingle();
      return writeError(error) ?? (data ? reply({ ok: true, customer: fromSubscriberRow(data) }) : fail("Subscriber not found.", 404));
    }

    if (action === "settings") {
      const settings = settingsInput.parse(body);
      const { error } = await db.from(settingsTable).upsert({
        id: 1, company_name: settings.companyName, support_email: settings.supportEmail,
      });
      return writeError(error) ?? reply({ ok: true, settings });
    }

    if (action === "bulk-import") {
      const { rows } = z.object({ rows: z.array(subscriberInput).min(1).max(500) }).parse(body);
      const unique = new Map(rows.map((input) => [input.mobile, toSubscriberRow(input)]));
      const { error } = await db.from(subscribers).upsert([...unique.values()], { onConflict: "mobile" });
      return writeError(error) ?? reply({ ok: true, message: `Saved ${unique.size} subscriber records.` });
    }

    return fail("Not found.", 404);
  } catch (error) {
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      const position = issue?.path.join(".");
      return fail(position ? `${position}: ${issue.message}` : issue?.message || "Invalid input.", 400);
    }
    return fail("Database unavailable. Check the Supabase setup.", 503);
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  if (!validOrigin(request)) return fail("Invalid request origin.", 403);
  const { action } = await context.params;
  if (action !== "customer") return fail("Not found.", 404);
  if (!hasSession(request)) return fail("Sign in to continue.", 401);
  const id = z.uuid().safeParse(request.nextUrl.searchParams.get("id"));
  if (!id.success) return fail("A valid subscriber ID is required.", 400);
  try {
    const { data, error } = await database().from(subscribers).delete().eq("id", id.data).select("id").maybeSingle();
    return writeError(error) ?? (data ? reply({ ok: true }) : fail("Subscriber not found.", 404));
  } catch {
    return fail("Database unavailable. Check the Supabase setup.", 503);
  }
}
