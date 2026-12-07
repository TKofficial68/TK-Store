import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";

/** New binary uploads are disabled. Existing local assets remain accessible for migration. */
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ error: "Local uploads are disabled. Host files externally and add a verified HTTPS URL." }, { status: 410 });
}
