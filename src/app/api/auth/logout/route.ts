import { cookies } from "next/headers";
import { sessionCookieForRequest } from "@shared/server/auth/crypto";
import { sameOrigin } from "@shared/server/auth/session";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return Response.json({ error: "Solicitação inválida." }, { status: 403 });
  const sessionCookie = sessionCookieForRequest(request);
  (await cookies()).set(sessionCookie.name, "", {
    httpOnly: true,
    secure: sessionCookie.secure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return Response.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
