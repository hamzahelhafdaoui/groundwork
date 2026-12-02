import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { lookupMatrixUserByHandle } from "@/lib/messaging/matrix";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const handle = request.nextUrl.searchParams.get("handle") ?? "";
  const result = await lookupMatrixUserByHandle(handle);
  if (!result) {
    return NextResponse.json({ found: false }, { status: 404 });
  }

  return NextResponse.json({
    found: true,
    handle: result.handle,
    name: result.name,
    matrixUserId: result.matrixUserId,
  });
}
