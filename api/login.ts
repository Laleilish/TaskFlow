// Endpoint login TaskFlow: POST /api/login
//
// Menerima form username + password dari halaman login (middleware.ts),
// memeriksanya terhadap env TASKFLOW_USER / TASKFLOW_PASSWORD, lalu
// memasang cookie sesi HttpOnly dan redirect ke beranda.
// Login gagal redirect kembali ke halaman login dengan ?error=1.
import {
  checkCredentials,
  createSessionToken,
  getCredentials,
  sessionCookie,
} from '../server/src/auth.js';

export async function POST(req: Request): Promise<Response> {
  if (!getCredentials()) {
    return new Response(
      'TASKFLOW_USER/TASKFLOW_PASSWORD belum diisi di environment variable Vercel.',
      { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } },
    );
  }
  const form = await req.formData().catch(() => null);
  const username = String(form?.get('username') ?? '');
  const password = String(form?.get('password') ?? '');
  if (!checkCredentials(username, password)) {
    // Jeda kecil supaya tebakan password beruntun jadi lambat.
    await new Promise((resolve) => setTimeout(resolve, 400));
    return new Response(null, {
      status: 303,
      headers: { Location: '/?error=1', 'Cache-Control': 'no-store' },
    });
  }
  const token = await createSessionToken();
  return new Response(null, {
    status: 303,
    headers: {
      Location: '/',
      'Set-Cookie': sessionCookie(token),
      'Cache-Control': 'no-store',
    },
  });
}

export async function GET(): Promise<Response> {
  return new Response(null, { status: 303, headers: { Location: '/' } });
}
