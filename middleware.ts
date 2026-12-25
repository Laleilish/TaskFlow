// Gerbang password (HTTP Basic Auth) untuk seluruh situs di Vercel.
//
// TaskFlow tidak punya login sendiri, dan URL Vercel itu publik: tanpa
// gerbang ini, siapa pun yang tahu URL-nya bisa melihat dan mengubah
// semua tugas. Atur environment variable ini di Vercel sebelum deploy:
//   TASKFLOW_USER      username bebas, mis. laleilish
//   TASKFLOW_PASSWORD  password yang kuat
// Kalau salah satunya belum diisi, situs sengaja ditutup (fail-closed)
// dengan pesan penjelasan, bukan dibuka untuk umum.

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default function middleware(request: Request): Response | undefined {
  const user = process.env.TASKFLOW_USER;
  const password = process.env.TASKFLOW_PASSWORD;
  if (!user || !password) {
    return new Response(
      "TaskFlow belum dikunci. Isi TASKFLOW_USER dan TASKFLOW_PASSWORD di environment variable Vercel, lalu redeploy.",
      { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }
  const expected = `Basic ${btoa(`${user}:${password}`)}`;
  const header = request.headers.get("authorization") ?? "";
  if (!safeEqual(header, expected)) {
    return new Response("Authentication required", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="TaskFlow", charset="UTF-8"' },
    });
  }
  return undefined;
}

export const config = {
  matcher: "/((?!_vercel/).*)",
};
