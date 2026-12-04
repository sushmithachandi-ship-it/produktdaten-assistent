// Simple password gate for the whole app (browser login prompt, HTTP Basic Auth).
// The app calls paid AI models, so a public URL must not be open to everyone.
// Set DEMO_PASSWORD in the environment; any username works. Without it, the app is open (local dev).
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const password = process.env.DEMO_PASSWORD;
  if (!password) return NextResponse.next();

  const header = request.headers.get("authorization") ?? "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    const decoded = atob(encoded); // "username:password"
    if (decoded.slice(decoded.indexOf(":") + 1) === password) return NextResponse.next();
  }

  return new NextResponse("Zugang nur mit Passwort", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Produktdaten-Assistent"' },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
