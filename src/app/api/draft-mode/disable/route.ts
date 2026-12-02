import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

/** "Leave preview": back to the published site. */
export async function GET(req: NextRequest) {
  (await draftMode()).disable();
  return NextResponse.redirect(new URL("/", req.url));
}
