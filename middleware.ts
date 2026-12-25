// Gerbang login TaskFlow untuk deploy Vercel.
//
// URL Vercel itu publik, jadi seluruh situs dilindungi halaman login.
// Kredensialnya dari environment variable:
//   TASKFLOW_USER      username bebas, mis. laleilish
//   TASKFLOW_PASSWORD  password yang kuat
// Login berhasil (POST /api/login) memasang cookie sesi HttpOnly
// berlaku 30 hari; middleware ini memeriksa cookie itu di tiap request.
// Request API tanpa sesi valid dibalas 401 JSON, halaman biasa dibalas
// halaman login. Kalau env belum diisi, situs sengaja ditutup
// (fail-closed) dengan pesan penjelasan, bukan dibuka untuk umum.
import {
  getCredentials,
  readSessionCookie,
  verifySessionToken,
} from "./server/src/auth.js";

import { loginPage, setupPage } from "./server/src/auth-pages.js";

export default async function middleware(
  request: Request,
): Promise<Response | undefined> {
  const url = new URL(request.url);
  // Endpoint login/logout harus bisa diakses tanpa sesi.
  if (url.pathname === "/api/login" || url.pathname === "/api/logout") {
    return undefined;
  }
  if (!getCredentials()) return setupPage();
  const token = readSessionCookie(request.headers.get("cookie"));
  if (await verifySessionToken(token)) return undefined;
  if (url.pathname.startsWith("/api/")) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }
  return loginPage(url.searchParams.get("error") === "1");
}

export const config = {
  matcher: "/((?!_vercel/).*)",
};
