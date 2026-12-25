// Tombol keluar hanya relevan di deploy online (Vercel) yang punya sesi
// login; saat jalan lokal tidak ada sesi, jadi tombolnya disembunyikan.
export const canLogout =
  typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname);

export function logout() {
  window.location.href = '/api/logout';
}
