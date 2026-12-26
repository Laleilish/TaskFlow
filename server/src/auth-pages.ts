// Halaman gerbang login dan setup TaskFlow (HTML + CSS inline).
//
// Dipisah dari middleware.ts supaya logika sesi/auth dan tampilan tidak
// tercampur: ubah desain di sini tanpa menyentuh pemeriksaan cookie.
// Tampilan halaman login memakai token desain yang sama persis dengan
// aplikasi (client/src/theme.css): warna, font, radius, tombol, dan
// input mengikuti tema terang/gelap yang dipilih di aplikasi.

const PAGE_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex',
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
    --logo-bg: #18211d;
    --logo-border: transparent;
    --danger: #c64a32;
    --shadow: 0 18px 50px rgba(25, 38, 31, .11);
    --radius-sm: 10px;
    --radius-md: 12px;
    --radius-lg: 16px;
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
    --logo-bg: #202b25;
    --logo-border: #303c35;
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
      --logo-bg: #202b25;
      --logo-border: #303c35;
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
    transition: background-color .3s ease, color .3s ease;
  }
  ::placeholder { color: var(--faint); opacity: 1; }
  ::selection { background: color-mix(in srgb, var(--accent) 28%, transparent); }
  .card {
    width: min(390px, 100%);
    padding: 28px 24px 24px;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--surface);
    box-shadow: var(--shadow);
    animation: page-in .34s cubic-bezier(.22, 1, .36, 1) both;
  }
  .mark {
    width: 44px;
    height: 44px;
    display: block;
    margin-bottom: 18px;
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
    border-radius: var(--radius-md);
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
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--text);
    font: inherit;
    outline: 0;
  }
  .field input:focus {
    border-color: var(--accent);
  }
  .field input:-webkit-autofill {
    -webkit-text-fill-color: var(--text);
    box-shadow: inset 0 0 0 1000px var(--surface);
  }
  .button-primary {
    width: 100%;
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-top: 3px;
    padding: 0 16px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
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
    outline: 2px solid var(--accent);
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

const BRAND_FAVICON = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' fill='none'%3E%3Crect x='.5' y='.5' width='31' height='31' rx='8.5' fill='%2318211d' stroke='%23303c35'/%3E%3Crect x='7' y='7.5' width='18' height='3.6' rx='1.8' fill='%23f4f7f3'/%3E%3Crect x='7' y='13.8' width='6.8' height='3.6' rx='1.8' fill='%2362b1ca'/%3E%3Ccircle cx='8.8' cy='21.9' r='1.8' fill='%2362b1ca' fill-opacity='.55'/%3E%3Cpath d='M14.6 20.1 17.5 23 23.4 15.2' stroke='%236db88a' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E`;
const BRAND_MARK = `<svg aria-hidden="true" width="44" height="44" viewBox="0 0 32 32" fill="none"><rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="var(--logo-bg, #18211d)" stroke="var(--logo-border, transparent)" stroke-width="1"/><rect x="7" y="7.5" width="18" height="3.6" rx="1.8" fill="#f4f7f3"/><rect x="7" y="13.8" width="6.8" height="3.6" rx="1.8" fill="#62b1ca"/><circle cx="8.8" cy="21.9" r="1.8" fill="#62b1ca" fill-opacity="0.55"/><path d="M14.6 20.1 17.5 23 23.4 15.2" fill="none" stroke="#6db88a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function loginPage(error: boolean): Response {
  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="color-scheme" content="light dark" />
<meta name="theme-color" content="#f4f7f3" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#101613" media="(prefers-color-scheme: dark)" />
<link rel="icon" type="image/svg+xml" href="${BRAND_FAVICON}" />
<title>Masuk Â· TaskFlow</title>
${THEME_SCRIPT}
<style>${BASE_STYLE}</style>
</head>
<body>
  <main class="card">
    <div class="mark" aria-hidden="true">${BRAND_MARK}</div>
    <span class="kicker">Ruang kerja</span>
    <h1>Masuk ke TaskFlow</h1>
    <p class="subtitle">Masuk untuk membuka tugas, jadwal, dan kalendermu.</p>
    ${error ? '<p class="error" role="alert">Username atau password salah. Coba lagi ya.</p>' : ''}
    <form method="post" action="/api/login">
      <label class="field">
        <span>Username</span>
        <input name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus />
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

export function setupPage(): Response {
  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="color-scheme" content="light dark" />
<meta name="theme-color" content="#f4f7f3" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#101613" media="(prefers-color-scheme: dark)" />
<link rel="icon" type="image/svg+xml" href="${BRAND_FAVICON}" />
<title>TaskFlow belum dikunci</title>
${THEME_SCRIPT}
<style>${BASE_STYLE}</style>
</head>
<body>
  <main class="card">
    <div class="mark" aria-hidden="true">${BRAND_MARK}</div>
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
