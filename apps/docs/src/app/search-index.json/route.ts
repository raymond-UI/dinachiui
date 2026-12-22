import { NextResponse } from "next/server";
import { getSearchEntries } from "@/lib/search/entries";

export const dynamic = "force-static";

export async function GET() {
  return NextResponse.json(await getSearchEntries(), {
    headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
