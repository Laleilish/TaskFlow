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
//
// Tampilan halaman login memakai token desain yang sama persis dengan
// aplikasi (client/src/theme.css): warna, font, radius, tombol, dan
// input mengikuti tema terang/gelap yang dipilih di aplikasi.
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

// Token dan gaya dasar disalin dari client/src/theme.css supaya halaman
// login terasa satu aplikasi dengan TaskFlow, bukan halaman asing.
const BASE_STYLE = `
  :root {
    color-scheme: light;
    --bg: #f4f7f3;
    --surface: #ffffff;
    --surface-2: #e9eee9;
    --text: #18211d;
    --dim: #66706a;
    --faint: #8c958f;
    --border: #d8dfd9;
    --accent: #176b87;
    --danger: #c64a32;
    --shadow: 0 18px 50px rgba(25, 38, 31, .11);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  :root[data-theme="dark"] {
    color-scheme: dark;
    --bg: #101613;
    --surface: #17201b;
    --surface-2: #202b25;
    --text: #edf3ee;
    --dim: #a0aca4;
    --faint: #79857d;
    --border: #303c35;
    --accent: #62b1ca;
    --danger: #e47b65;
    --shadow: 0 20px 60px rgba(0, 0, 0, .32);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      color-scheme: dark;
      --bg: #101613;
      --surface: #17201b;
      --surface-2: #202b25;
      --text: #edf3ee;
      --dim: #a0aca4;
      --faint: #79857d;
      --border: #303c35;
      --accent: #62b1ca;
      --danger: #e47b65;
      --shadow: 0 20px 60px rgba(0, 0, 0, .32);
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: 24px 18px;
    background: var(--bg);
    color: var(--text);
  }
  .card {
    width: min(390px, 100%);
    padding: 28px 24px 24px;
    border: 1px solid var(--border);
    border-radius: 16px;
    background: var(--surface);
    box-shadow: var(--shadow);
    animation: page-in .34s cubic-bezier(.22, 1, .36, 1) both;
  }
  .mark {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    margin-bottom: 18px;
    border-radius: 50%;
    background: var(--surface-2);
    color: var(--accent);
  }
  .kicker {
    color: var(--dim);
    font-size: 12px;
    font-weight: 750;
    letter-spacing: .08em;
    text-transform: uppercase;
  }
  h1 {
    margin: 5px 0 0;
    font-family: "Avenir Next", "Segoe UI", system-ui, sans-serif;
    font-size: 28px;
    line-height: 1.08;
    letter-spacing: -.028em;
  }
  .subtitle { margin: 8px 0 0; color: var(--dim); font-size: 14px; line-height: 1.5; }
  .error {
    margin: 18px 0 0;
    padding: 11px 13px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--danger) 12%, var(--surface));
    color: var(--danger);
    font-size: 13px;
    font-weight: 650;
    line-height: 1.45;
  }
  form { margin-top: 22px; display: grid; gap: 15px; }
  .field { display: block; }
  .field > span {
    display: block;
    margin-bottom: 6px;
    color: var(--dim);
    font-size: 12px;
    font-weight: 700;
  }
  .field input {
    width: 100%;
    height: 44px;
    padding: 0 12px;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--surface);
    color: var(--text);
    font: inherit;
    outline: 0;
  }
  .field input:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 15%, transparent);
  }
  .button-primary {
    width: 100%;
    min-height: 42px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-top: 3px;
    padding: 0 16px;
    border: 1px solid transparent;
    border-radius: 10px;
    background: var(--text);
    color: var(--bg);
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    transition: background-color .24s ease, transform .22s cubic-bezier(.22, 1, .36, 1);
  }
  .button-primary:hover { background: color-mix(in srgb, var(--text) 88%, var(--accent)); }
  .button-primary:active { transform: scale(.97); }
  button:focus-visible, input:focus-visible {
    outline: 3px solid color-mix(in srgb, var(--accent) 35%, transparent);
    outline-offset: 2px;
  }
  code {
    padding: 1px 6px;
    border-radius: 6px;
    background: var(--surface-2);
    font-size: 13px;
  }
  @keyframes page-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
  }
`;

// Samakan tema dengan pilihan tampilan di aplikasi (disimpan aplikasi
// ke localStorage); tanpa pilihan tersimpan, ikut tema sistem.
const THEME_SCRIPT = `<script>try{var t=localStorage.getItem("taskflow-theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t;}catch(e){}</script>`;

const CHECK_ICON = `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>`;

function loginPage(error: boolean): Response {
  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="color-scheme" content="light dark" />
<link rel="icon" href="data:," />
<title>Masuk · TaskFlow</title>
${THEME_SCRIPT}
<style>${BASE_STYLE}</style>
</head>
<body>
  <main class="card">
    <div class="mark" aria-hidden="true">${CHECK_ICON}</div>
    <span class="kicker">Ruang kerja</span>
    <h1>Masuk ke TaskFlow</h1>
    <p class="subtitle">Masuk untuk melanjutkan ke tugas, jadwal, dan deadline-mu.</p>
    ${error ? '<p class="error" role="alert">Username atau password salah. Coba lagi ya.</p>' : ""}
    <form method="post" action="/api/login">
      <label class="field">
        <span>Username</span>
        <input name="username" type="text" autocomplete="username" required autofocus />
      </label>
      <label class="field">
        <span>Password</span>
        <input name="password" type="password" autocomplete="current-password" required />
      </label>
      <button class="button-primary" type="submit">Masuk</button>
    </form>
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
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="color-scheme" content="light dark" />
<link rel="icon" href="data:," />
<title>TaskFlow belum dikunci</title>
${THEME_SCRIPT}
<style>${BASE_STYLE}</style>
</head>
<body>
  <main class="card">
    <div class="mark" aria-hidden="true">${CHECK_ICON}</div>
    <span class="kicker">Ruang kerja</span>
    <h1>TaskFlow belum dikunci</h1>
    <p class="subtitle">Isi <code>TASKFLOW_USER</code> dan <code>TASKFLOW_PASSWORD</code> di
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
