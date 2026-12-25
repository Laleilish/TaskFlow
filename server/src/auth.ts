// Autentikasi sesi TaskFlow untuk deploy Vercel.
//
// Kredensial tetap dari environment variable TASKFLOW_USER dan
// TASKFLOW_PASSWORD (sama seperti gerbang Basic Auth sebelumnya).
// Setelah login berhasil, browser menerima cookie sesi HttpOnly berisi
// token bertanda tangan HMAC-SHA256. Kunci tanda tangannya diturunkan
// dari kredensial itu sendiri, jadi tidak perlu env secret tambahan,
// dan mengganti password otomatis membatalkan semua sesi lama.
//
// Modul ini hanya memakai Web API (crypto.subtle, btoa, TextEncoder)
// supaya bisa jalan di Edge middleware maupun serverless function.

export const SESSION_COOKIE = "taskflow_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 hari, dalam detik

export function getCredentials(): { user: string; password: string } | null {
  const user = process.env.TASKFLOW_USER;
  const password = process.env.TASKFLOW_PASSWORD;
  if (!user || !password) return null;
  return { user, password };
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function checkCredentials(username: string, password: string): boolean {
  const creds = getCredentials();
  if (!creds) return false;
  // Keduanya selalu dievaluasi supaya timing tidak membocorkan
  // apakah username atau password yang salah.
  const userOk = safeEqual(username, creds.user);
  const passOk = safeEqual(password, creds.password);
  return userOk && passOk;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function sign(payload: string): Promise<string> {
  const creds = getCredentials();
  if (!creds) throw new Error("TASKFLOW_USER/TASKFLOW_PASSWORD belum diisi");
  const material = new TextEncoder().encode(
    `taskflow-session:v1:${creds.user}:${creds.password}`,
  );
  const digest = await crypto.subtle.digest("SHA-256", material);
  const key = await crypto.subtle.importKey(
    "raw",
    digest,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload),
  );
  return base64UrlEncode(new Uint8Array(signature));
}

export async function createSessionToken(): Promise<string> {
  const expiry = Date.now() + SESSION_MAX_AGE * 1000;
  const payload = `v1.${expiry}`;
  return `${payload}.${await sign(payload)}`;
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<boolean> {
  if (!token || !getCredentials()) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [version, expiryText, signature] = parts;
  if (version !== "v1" || !expiryText || !signature) return false;
  const expiry = Number(expiryText);
  if (!Number.isFinite(expiry) || expiry < Date.now()) return false;
  const expected = await sign(`v1.${expiryText}`);
  return safeEqual(signature, expected);
}

export function readSessionCookie(
  cookieHeader: string | null,
): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return rest.join("=");
  }
  return undefined;
}

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE}`;
}

export function clearedSessionCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}
