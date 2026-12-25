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

const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store",
  "x-robots-tag": "noindex",
};

function loginPage(error: boolean): Response {
  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark" />
<title>Masuk · TaskFlow</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: 24px 16px;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #f4f4f6;
    background:
      radial-gradient(720px 420px at 50% -10%, rgba(99, 102, 241, 0.28), transparent 65%),
      #101014;
  }
  .card {
    width: 100%;
    max-width: 380px;
    padding: 36px 32px 28px;
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.04);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  }
  .logo {
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    border-radius: 14px;
    background: linear-gradient(135deg, #6366f1, #8b5cf6);
    margin-bottom: 18px;
  }
  h1 { font-size: 24px; font-weight: 700; letter-spacing: -0.02em; }
  .subtitle { margin-top: 6px; font-size: 14px; color: #a1a1b3; }
  .error {
    margin-top: 20px;
    padding: 11px 14px;
    border: 1px solid rgba(248, 113, 113, 0.4);
    border-radius: 12px;
    background: rgba(248, 113, 113, 0.12);
    color: #fca5a5;
    font-size: 14px;
  }
  form { margin-top: 24px; display: grid; gap: 16px; }
  label { display: grid; gap: 7px; font-size: 13px; font-weight: 600; color: #d4d4de; }
  input {
    width: 100%;
    padding: 12px 14px;
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: 12px;
    background: rgba(0, 0, 0, 0.35);
    color: #f4f4f6;
    font-size: 15px;
    outline: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  input:focus {
    border-color: #818cf8;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.35);
  }
  button {
    margin-top: 4px;
    padding: 13px 14px;
    border: 0;
    border-radius: 12px;
    background: linear-gradient(135deg, #6366f1, #8b5cf6);
    color: #fff;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    transition: filter 0.15s ease, transform 0.05s ease;
  }
  button:hover { filter: brightness(1.12); }
  button:active { transform: scale(0.99); }
  .note { margin-top: 20px; font-size: 12.5px; line-height: 1.55; color: #8b8b9e; text-align: center; }
</style>
</head>
<body>
  <main class="card">
    <div class="logo" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
    </div>
    <h1>TaskFlow</h1>
    <p class="subtitle">Masuk untuk melanjutkan ke tugas-tugasmu.</p>
    ${error ? '<p class="error" role="alert">Username atau password salah. Coba lagi ya.</p>' : ""}
    <form method="post" action="/api/login">
      <label>
        Username
        <input name="username" type="text" autocomplete="username" required autofocus />
      </label>
      <label>
        Password
        <input name="password" type="password" autocomplete="current-password" required />
      </label>
      <button type="submit">Masuk</button>
    </form>
    <p class="note">Sesi login berlaku 30 hari di perangkat ini.<br />Keluar kapan saja lewat <strong>/api/logout</strong>.</p>
  </main>
</body>
</html>`;
  return new Response(html, { status: 200, headers: PAGE_HEADERS });
}

function setupPage(): Response {
  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark" />
<title>TaskFlow belum dikunci</title>
<style>
  body { min-height: 100dvh; display: grid; place-items: center; margin: 0; padding: 24px 16px;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #f4f4f6; background: #101014; }
  main { max-width: 440px; line-height: 1.65; font-size: 15px; color: #c9c9d6; }
  h1 { font-size: 22px; color: #f4f4f6; }
  code { background: rgba(255,255,255,0.09); padding: 1px 6px; border-radius: 6px; font-size: 13.5px; }
</style>
</head>
<body>
  <main>
    <h1>TaskFlow belum dikunci</h1>
    <p>Isi <code>TASKFLOW_USER</code> dan <code>TASKFLOW_PASSWORD</code> di
    environment variable Vercel, lalu redeploy. Selama keduanya kosong,
    situs sengaja ditutup supaya tugasmu tidak terbuka untuk umum.</p>
  </main>
</body>
</html>`;
  return new Response(html, { status: 503, headers: PAGE_HEADERS });
}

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
