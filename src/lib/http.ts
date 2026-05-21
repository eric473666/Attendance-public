import { NextResponse } from "next/server";

export function redirectTo(path: string, status = 303) {
  if (!path.startsWith("/")) throw new Error("redirectTo only accepts app-relative paths");
  return new NextResponse(null, { status, headers: { Location: path } });
}
