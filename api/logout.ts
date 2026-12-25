// Endpoint logout TaskFlow: GET/POST /api/logout
// Menghapus cookie sesi lalu redirect ke halaman login.
import { clearedSessionCookie } from "../server/src/auth.js";

async function logout(): Promise<Response> {
  return new Response(null, {
    status: 303,
    headers: {
      Location: "/",
      "Set-Cookie": clearedSessionCookie(),
      "Cache-Control": "no-store",
    },
  });
}

export const GET = logout;
export const POST = logout;
