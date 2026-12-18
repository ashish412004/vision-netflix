import { NextResponse } from "next/server";
import { database, settingsTable, subscribers } from "@/lib/vision-data";

export const dynamic = "force-dynamic";

export async function GET() {
  let ok = false;
  try {
    const db = database();
    const [settings, records] = await Promise.all([
      db.from(settingsTable).select("id").eq("id", 1).single(),
      db.from(subscribers).select("id").limit(1),
    ]);
    ok = !settings.error && !records.error;
  } catch {
    // Keep database configuration and error details out of the public response.
  }

  return NextResponse.json({ status: ok ? "ok" : "unavailable" }, {
    status: ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
