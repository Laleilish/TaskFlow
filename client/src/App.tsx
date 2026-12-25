import { useEffect, useRef, useState, type DragEvent, type FormEvent, type PointerEvent, type ReactNode } from "react";
import gsap from "gsap";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";

type Workspace = ApiResponse<typeof api, "getWorkspace">;
type Task = Workspace["tasks"][number];
type Schedule = Workspace["schedules"][number];
type Category = Workspace["categories"][number];
type Page = "dashboard" | "tasks" | "schedule" | "calendar" | "settings";
type TaskPreset = "all" | "today" | "upcoming" | "completed";
type Priority = "high" | "medium" | "low";
type Status = "todo" | "in_progress" | "done";

type IconName =
  | "home"
  | "list"
  | "calendar"
  | "board"
  | "grip"
  | "settings"
  | "plus"
  | "search"
  | "check"
  | "clock"
  | "more"
  | "edit"
  | "trash"
  | "arrow"
  | "image"
  | "close"
  | "logout";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    home: <><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-7h6v7"/></>,
    list: <><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    board: <><rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="14" rx="1.5"/></>,
    grip: <><circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.08A1.7 1.7 0 0 0 8.96 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3.08 14H3v-4h.08A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 8.96 4.6 1.7 1.7 0 0 0 10 3.08V3h4v.08A1.7 1.7 0 0 0 15.04 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9 1.7 1.7 0 0 0 20.92 10H21v4h-.08A1.7 1.7 0 0 0 19.4 15Z"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/></>,
    arrow: <path d="m9 18 6-6-6-6"/>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

// Tombol keluar hanya relevan di deploy online (Vercel) yang punya sesi
// login; saat jalan lokal tidak ada sesi, jadi tombolnya disembunyikan.
const canLogout = typeof window !== "undefined" && !["localhost", "127.0.0.1"].includes(window.location.hostname);
function logout() { window.location.href = "/api/logout"; }

function useEscapeKey(onClose: () => void) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);
}

function useScrollLock() {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);
}

function motionAllowed(): boolean {
  return typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const priorityLabel: Record<Priority, string> = { high: "Tinggi", medium: "Sedang", low: "Rendah" };
const statusLabel: Record<Status, string> = { todo: "Belum mulai", in_progress: "Dikerjakan", done: "Selesai" };
const palette = ["#176b87", "#c64a32", "#417a59", "#b47814", "#765d9d", "#606a64"];
const scheduleDays = [
  { value: 1, label: "Senin", short: "Sen" },
  { value: 2, label: "Selasa", short: "Sel" },
  { value: 3, label: "Rabu", short: "Rab" },
  { value: 4, label: "Kamis", short: "Kam" },
  { value: 5, label: "Jumat", short: "Jum" },
  { value: 6, label: "Sabtu", short: "Sab" },
  { value: 7, label: "Minggu", short: "Min" },
] as const;

function localDateKey(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dateAtMidnight(key: string): Date {
  return new Date(`${key}T00:00:00`);
}

function addDays(date: Date, amount: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + amount);
  return copy;
}

function formatLongDate(value: string | Date): string {
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(typeof value === "string" ? new Date(value) : value);
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function toInputDateTime(value?: string): string {
  const date = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function compressTaskPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Pilih berkas gambar."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Foto tidak dapat dibaca."));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Foto tidak dapat dibaca."));
        return;
      }
      const image = new Image();
      image.onerror = () => reject(new Error("Format foto tidak didukung."));
      image.onload = () => {
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
        const width = Math.max(1, Math.round(image.naturalWidth * scale));
        const height = Math.max(1, Math.round(image.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Foto tidak dapat diproses."));
          return;
        }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        const result = canvas.toDataURL("image/jpeg", 0.8);
        if (result.length > 4_500_000) {
          reject(new Error("Foto masih terlalu besar setelah dikompres. Pilih foto lain."));
          return;
        }
        resolve(result);
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-mark"><Icon name="check" size={22}/></div><h3>{title}</h3><p>{body}</p>{action}</div>;
}

function TaskRow({ task, onToggle, onEdit, compact = false }: { task: Task; onToggle: (task: Task) => void; onEdit: (task: Task) => void; compact?: boolean }) {
  const overdue = task.status !== "done" && new Date(task.deadline_at).getTime() < Date.now();
  const checkRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = checkRef.current;
    if (!el || task.status !== "done" || !motionAllowed()) return;
    const tween = gsap.fromTo(el, { scale: .55 }, { scale: 1, duration: .4, ease: "back.out(3)", clearProps: "transform" });
    return () => { tween.kill(); };
  }, [task.status]);

  return <article className={`task-row ${task.status === "done" ? "is-done" : ""} ${compact ? "is-compact" : ""}`}>
    <button ref={checkRef} className="task-check" aria-label={task.status === "done" ? `Buka kembali ${task.title}` : `Selesaikan ${task.title}`} onClick={() => onToggle(task)}>
      {task.status === "done" ? <Icon name="check" size={15}/> : null}
    </button>
    <button className="task-main" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}>
      <span className="task-title">{task.title}</span>
      <span className="task-meta">
        <span className={`priority priority-${task.priority}`}><i />{priorityLabel[task.priority]}</span>
        {task.category_name ? <span className="category-dot"><i style={{ background: task.category_color ?? "#176b87" }} />{task.category_name}</span> : null}
        <span className={overdue ? "overdue" : ""}><Icon name="clock" size={13}/>{overdue ? "Terlambat · " : ""}{formatDateTime(task.deadline_at)}</span>
      </span>
      {task.photo_data_url ? <span className="task-photo-preview"><img src={task.photo_data_url} alt="Lampiran foto tugas"/><span><Icon name="image" size={13}/>Lampiran foto</span></span> : null}
    </button>
    <button className="icon-button edit-button" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}><Icon name="arrow" size={18}/></button>
  </article>;
}

function Modal({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  useEscapeKey(onClose);
  useScrollLock();
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal" role="dialog" aria-modal="true" aria-label={label}>
      <button className="icon-button modal-close" aria-label="Tutup" onClick={onClose}><Icon name="close"/></button>
      {children}
    </section>
  </div>;
}

function PhotoViewer({ src, onClose }: { src: string; onClose: () => void }) {
  useEscapeKey(onClose);
  useScrollLock();
  return <div className="photo-viewer" role="dialog" aria-modal="true" aria-label="Pratinjau lampiran foto" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <button type="button" className="photo-viewer-close" aria-label="Tutup pratinjau foto" onClick={onClose}><Icon name="close"/></button>
    <img src={src} alt="Lampiran foto tugas ukuran penuh"/>
  </div>;
}

function ConfirmDialog({ title, body, busy = false, onCancel, onConfirm }: { title: string; body: string; busy?: boolean; onCancel: () => void; onConfirm: () => void }) {
  useEscapeKey(onCancel);
  useScrollLock();
  return <div className="confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
    <section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-body">
      <div className="confirm-icon"><Icon name="trash" size={20}/></div>
      <h3 id="confirm-title">{title}</h3>
      <p id="confirm-body">{body}</p>
      <div className="confirm-actions">
        <button type="button" className="button button-ghost" onClick={onCancel} disabled={busy}>Batal</button>
        <button type="button" className="button button-danger" onClick={onConfirm} disabled={busy}>{busy ? "Menghapus…" : "Hapus"}</button>
      </div>
    </section>
  </div>;
}

function TaskForm({ task, categories, defaults, onSubmit, onDelete, onClose, busy }: {
  task: Task | null;
  categories: Category[];
  defaults: Workspace["settings"];
  onSubmit: (value: { title: string; description: string; photo_data_url: string | null; deadline_at: string; deadline_timezone: string; priority: Priority; status: Status; category_id: number | null; category_name?: string; category_color?: string }) => void;
  onDelete?: () => void;
  onClose: () => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(task?.photo_data_url ?? null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [viewPhoto, setViewPhoto] = useState(false);
  const [deadline, setDeadline] = useState(toInputDateTime(task?.deadline_at));
  const [priority, setPriority] = useState<Priority>(task?.priority ?? defaults.default_priority);
  const [status, setStatus] = useState<Status>(task?.status ?? "todo");
  const [categoryId, setCategoryId] = useState(task?.category_id ? String(task.category_id) : defaults.default_category_id ? String(defaults.default_category_id) : "");
  const [newCategory, setNewCategory] = useState("");
  const [categoryColor, setCategoryColor] = useState(palette[0] ?? "#176b87");
  const [showCategory, setShowCategory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError("");
    try {
      setPhotoDataUrl(await compressTaskPhoto(file));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Foto tidak dapat diproses.");
    } finally {
      setPhotoBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const instant = new Date(deadline);
    if (!title.trim() || Number.isNaN(instant.getTime())) return;
    onSubmit({
      title,
      description,
      photo_data_url: photoDataUrl,
      deadline_at: instant.toISOString(),
      deadline_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      priority,
      status,
      category_id: newCategory.trim() ? null : categoryId ? Number(categoryId) : null,
      ...(newCategory.trim() ? { category_name: newCategory, category_color: categoryColor } : {}),
    });
  }

  return <Modal label={task ? "Edit tugas" : "Tambah tugas"} onClose={() => { if (viewPhoto) { setViewPhoto(false); return; } if (confirmDelete) { setConfirmDelete(false); return; } onClose(); }}>
    <form onSubmit={submit} className="task-form">
      <div className="modal-heading"><span className="section-kicker">{task ? "Rincian tugas" : "Tugas baru"}</span><h2>{task ? "Edit tugas" : "Apa yang perlu dikerjakan?"}</h2></div>
      <label className="field"><span>Judul</span><input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder="Contoh: Susun kerangka presentasi" required /></label>
      <div className="field description-field"><label htmlFor="task-description"><span>Deskripsi <em>opsional</em></span></label><textarea id="task-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} placeholder="Tambahkan catatan atau konteks" rows={3}/>
        <div className="photo-attachment-area">
          {photoDataUrl ? <div className="photo-attachment"><button type="button" className="photo-thumbnail" onClick={() => setViewPhoto(true)} aria-label="Lihat lampiran foto ukuran penuh"><img src={photoDataUrl} alt="Lampiran foto tugas"/></button><div><strong>Lampiran foto</strong><span>JPEG terkompresi · ketuk foto untuk melihat</span><button type="button" className="photo-remove" onClick={() => { setPhotoDataUrl(null); setPhotoError(""); }}>Hapus foto</button></div></div> : <label className={`photo-add-button ${photoBusy ? "is-busy" : ""}`}><Icon name="image" size={18}/><span>{photoBusy ? "Mengompres foto…" : "Lampirkan foto"}</span><input type="file" accept="image/*" disabled={photoBusy} aria-label="Pilih foto untuk dilampirkan" onChange={(event) => { void choosePhoto(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label>}
          {photoError ? <p className="photo-error" role="alert">{photoError}</p> : null}
        </div>
      </div>
      <div className="form-grid">
        <label className="field"><span>Deadline</span><input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} required /></label>
        <label className="field"><span>Prioritas</span><select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{Object.entries(priorityLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      </div>
      {task ? <label className="field"><span>Status</span><select value={status} onChange={(e) => setStatus(e.target.value as Status)}>{Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label> : null}
      <label className="field"><span>Kategori <em>opsional</em></span><select value={categoryId} disabled={showCategory} onChange={(e) => setCategoryId(e.target.value)}><option value="">Tanpa kategori</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      {showCategory ? <div className="new-category"><input aria-label="Nama kategori baru" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Nama kategori baru" maxLength={60}/><div className="color-picks" aria-label="Warna kategori">{palette.map((value) => <button key={value} type="button" aria-label={`Pilih warna ${value}`} className={categoryColor === value ? "selected" : ""} style={{ background: value }} onClick={() => setCategoryColor(value)}/>)}</div></div> : null}
      <button type="button" className="text-button" onClick={() => { setShowCategory(!showCategory); setNewCategory(""); }}>{showCategory ? "Pilih kategori yang ada" : <><Icon name="plus" size={14}/>Buat kategori baru</>}</button>
      <div className="form-actions">{task && onDelete ? <button type="button" className="delete-link" onClick={() => setConfirmDelete(true)}><Icon name="trash" size={16}/>Hapus</button> : <span/>}<div><button type="button" className="button button-ghost" onClick={onClose}>Batal</button><button className="button button-primary" disabled={busy || photoBusy || !title.trim()}>{busy ? "Menyimpan…" : photoBusy ? "Memproses foto…" : "Simpan tugas"}</button></div></div>
    </form>
    {confirmDelete && onDelete ? <ConfirmDialog title="Hapus tugas?" body="Tugas ini akan dihapus permanen dan tidak bisa dipulihkan." busy={busy} onCancel={() => setConfirmDelete(false)} onConfirm={onDelete}/> : null}
    {viewPhoto && photoDataUrl ? <PhotoViewer src={photoDataUrl} onClose={() => setViewPhoto(false)}/> : null}
  </Modal>;
}

function ScheduleForm({ schedule, onSubmit, onDelete, onClose, busy }: {
  schedule: Schedule | null;
  onSubmit: (value: { title: string; description: string; day_of_week: number; start_time: string; end_time: string | null }) => void;
  onDelete?: () => void;
  onClose: () => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(schedule?.title ?? "");
  const [description, setDescription] = useState(schedule?.description ?? "");
  const [day, setDay] = useState(String(schedule?.day_of_week ?? 1));
  const [startTime, setStartTime] = useState(schedule?.start_time ?? "08:00");
  const [endTime, setEndTime] = useState(schedule?.end_time ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !startTime) return;
    onSubmit({
      title,
      description,
      day_of_week: Number(day),
      start_time: startTime,
      end_time: endTime || null,
    });
  }

  return <Modal label={schedule ? "Edit jadwal" : "Tambah jadwal"} onClose={() => { if (confirmDelete) { setConfirmDelete(false); return; } onClose(); }}>
    <form onSubmit={submit} className="task-form">
      <div className="modal-heading"><span className="section-kicker">{schedule ? "Rincian kegiatan" : "Kegiatan rutin"}</span><h2>{schedule ? "Edit jadwal" : "Tambah ke jadwal mingguan"}</h2></div>
      <label className="field"><span>Kegiatan</span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder="Contoh: Kuliah Pemrograman Web" required /></label>
      <label className="field"><span>Deskripsi <em>opsional</em></span><textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} placeholder="Ruang, lokasi, atau catatan singkat" rows={3}/></label>
      <label className="field"><span>Hari</span><select value={day} onChange={(event) => setDay(event.target.value)}>{scheduleDays.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      <div className="form-grid schedule-time-fields">
        <label className="field"><span>Mulai</span><input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} required /></label>
        <label className="field"><span>Selesai <em>opsional</em></span><input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} /></label>
      </div>
      <div className="form-actions">{schedule && onDelete ? <button type="button" className="delete-link" onClick={() => setConfirmDelete(true)}><Icon name="trash" size={16}/>Hapus</button> : <span/>}<div><button type="button" className="button button-ghost" onClick={onClose}>Batal</button><button className="button button-primary" disabled={busy || !title.trim() || !startTime}>{busy ? "Menyimpan…" : "Simpan jadwal"}</button></div></div>
    </form>
    {confirmDelete && onDelete ? <ConfirmDialog title="Hapus jadwal?" body="Kegiatan ini akan dihapus dari jadwal mingguan." busy={busy} onCancel={() => setConfirmDelete(false)} onConfirm={onDelete}/> : null}
  </Modal>;
}

function AppNav({ page, categories, onNavigate, onAdd }: { page: Page; categories: Category[]; onNavigate: (page: Page, preset?: TaskPreset) => void; onAdd: () => void }) {
  const item = (active: boolean, icon: IconName, label: string, action: () => void) => <button className={`nav-item ${active ? "active" : ""}`} aria-current={active ? "page" : undefined} onClick={action}><Icon name={icon}/><span>{label}</span></button>;
  return <>
    <aside className="sidebar">
      <div className="sidebar-top"><p className="sidebar-label">Ruang kerja</p></div>
      <nav aria-label="Navigasi utama">
        {item(page === "dashboard", "home", "Beranda", () => onNavigate("dashboard"))}
        {item(page === "tasks", "list", "Semua tugas", () => onNavigate("tasks", "all"))}
        {item(page === "schedule", "board", "Jadwal", () => onNavigate("schedule"))}
        {item(page === "calendar", "calendar", "Kalender", () => onNavigate("calendar"))}
      </nav>
      {categories.length ? <div className="sidebar-categories"><p className="sidebar-label">Kategori</p>{categories.slice(0, 6).map((category) => <button key={category.id} onClick={() => onNavigate("tasks", "all")}><i style={{ background: category.color }}/>{category.name}</button>)}</div> : null}
      <div className="sidebar-settings">{item(page === "settings", "settings", "Pengaturan", () => onNavigate("settings"))}{canLogout ? item(false, "logout", "Keluar", logout) : null}</div>
    </aside>
    <nav className="mobile-nav" aria-label="Navigasi utama seluler">
      {item(page === "dashboard", "home", "Beranda", () => onNavigate("dashboard"))}
      {item(page === "tasks", "list", "Tugas", () => onNavigate("tasks", "all"))}
      {item(page === "schedule", "board", "Jadwal", () => onNavigate("schedule"))}
      {item(page === "calendar", "calendar", "Kalender", () => onNavigate("calendar"))}
      {item(page === "settings", "settings", "Atur", () => onNavigate("settings"))}
    </nav>
    <button className="mobile-add" onClick={onAdd} aria-label={page === "schedule" ? "Tambah jadwal" : "Tambah tugas"}><Icon name="plus" size={25}/></button>
  </>;
}

function Dashboard({ tasks, profileName, onToggle, onEdit, onAdd, onSeeAll }: { tasks: Task[]; profileName: string; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onAdd: () => void; onSeeAll: () => void }) {
  const today = dateAtMidnight(localDateKey(new Date()));
  const weekEnd = addDays(today, 7);
  const weekTasks = tasks.filter((task) => {
    const deadline = new Date(task.deadline_at);
    return deadline >= today && deadline < weekEnd;
  }).sort((a, b) => new Date(a.deadline_at).getTime() - new Date(b.deadline_at).getTime());
  const activeThisWeek = weekTasks.filter((task) => task.status !== "done");
  const doneThisWeek = weekTasks.filter((task) => task.status === "done").length;
  const upcoming = tasks.filter((task) => task.status !== "done" && new Date(task.deadline_at) >= weekEnd).sort((a, b) => new Date(a.deadline_at).getTime() - new Date(b.deadline_at).getTime()).slice(0, 4);
  const completed = tasks.filter((task) => task.status === "done").length;
  const progress = weekTasks.length ? Math.round(doneThisWeek / weekTasks.length * 100) : 0;
  const name = profileName.trim();
  const ringRef = useRef<HTMLDivElement>(null);
  const ringValueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    if (!motionAllowed()) {
      ring.style.setProperty("--progress", `${progress * 3.6}deg`);
      if (ringValueRef.current) ringValueRef.current.textContent = `${progress}%`;
      return;
    }
    const counter = { value: 0 };
    const ringTween = gsap.fromTo(ring, { "--progress": "0deg" }, { "--progress": `${progress * 3.6}deg`, duration: 1, ease: "power2.out" });
    const countTween = gsap.to(counter, { value: progress, duration: 1, ease: "power2.out", onUpdate: () => { if (ringValueRef.current) ringValueRef.current.textContent = `${Math.round(counter.value)}%`; } });
    return () => { ringTween.kill(); countTween.kill(); };
  }, [progress]);

  return <div className="page dashboard-page">
    <header className="dashboard-heading"><div><p className="eyebrow">{formatLongDate(new Date())}</p><h1>{getGreeting()}{name ? `, ${name}` : ""}.</h1><p>{activeThisWeek.length ? `${activeThisWeek.length} tugas menunggu perhatianmu dalam 7 hari ke depan.` : "Tujuh hari ke depan masih lapang."}</p></div><button className="button button-primary desktop-only" onClick={onAdd}><Icon name="plus"/>Tambah tugas</button></header>
    <section className="focus-panel" aria-labelledby="week-title">
      <div className="focus-header"><div><span className="section-kicker">Fokus utama</span><h2 id="week-title">7 hari ke depan</h2></div><div ref={ringRef} className="progress-ring" style={{ "--progress": `${progress * 3.6}deg` } as React.CSSProperties}><span ref={ringValueRef}>{progress}%</span></div></div>
      {weekTasks.length ? <div className="focus-list">{weekTasks.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} compact/>)}</div> : <EmptyState title="Belum ada deadline dalam 7 hari" body="Tambahkan tugas untuk mengubah daftar kosong ini menjadi rencana yang jelas." action={<button className="button button-secondary" onClick={onAdd}><Icon name="plus"/>Tambah tugas pertama</button>}/>} 
    </section>
    <section className="summary-strip" aria-label="Ringkasan tugas"><div><strong>{tasks.length}</strong><span>Semua tugas</span></div><div><strong>{tasks.length - completed}</strong><span>Masih aktif</span></div><div><strong>{completed}</strong><span>Selesai</span></div></section>
    <section className="upcoming-section"><div className="section-heading"><div><span className="section-kicker">Setelah 7 hari</span><h2>Mendatang</h2></div><button className="text-button" onClick={onSeeAll}>Lihat semua <Icon name="arrow" size={15}/></button></div>{upcoming.length ? <div className="task-list">{upcoming.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit}/>)}</div> : <p className="quiet-note">Belum ada tugas setelah 7 hari ke depan.</p>}</section>
  </div>;
}

function TasksPage({ tasks, categories, preset, query, onToggle, onEdit, onAdd }: { tasks: Task[]; categories: Category[]; preset: TaskPreset; query: string; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onAdd: () => void }) {
  const [status, setStatus] = useState<"all" | Status>(preset === "completed" ? "done" : "all");
  const [priority, setPriority] = useState<"all" | Priority>("all");
  const [category, setCategory] = useState("all");
  const [deadline, setDeadline] = useState<"all" | "today" | "week" | "upcoming" | "overdue">(preset === "today" ? "today" : preset === "upcoming" ? "upcoming" : "all");

  useEffect(() => {
    setStatus(preset === "completed" ? "done" : "all");
    setDeadline(preset === "today" ? "today" : preset === "upcoming" ? "upcoming" : "all");
  }, [preset]);

  const today = dateAtMidnight(localDateKey(new Date()));
  const weekEnd = addDays(today, 7);
  const filtered = tasks.filter((task) => {
    const haystack = `${task.title} ${task.description} ${task.category_name ?? ""}`.toLocaleLowerCase();
    const taskDate = new Date(task.deadline_at);
    if (query && !haystack.includes(query.toLocaleLowerCase())) return false;
    if (status !== "all" && task.status !== status) return false;
    if (priority !== "all" && task.priority !== priority) return false;
    if (category !== "all" && task.category_id !== Number(category)) return false;
    if (deadline === "today" && localDateKey(taskDate) !== localDateKey(today)) return false;
    if (deadline === "week" && !(taskDate >= today && taskDate < weekEnd)) return false;
    if (deadline === "upcoming" && taskDate < addDays(today, 1)) return false;
    if (deadline === "overdue" && !(taskDate < new Date() && task.status !== "done")) return false;
    return true;
  });

  const heading = preset === "completed" ? "Tugas selesai" : preset === "upcoming" ? "Tugas mendatang" : preset === "today" ? "Tugas hari ini" : "Semua tugas";
  return <div className="page"><header className="page-heading"><div><span className="section-kicker">Daftar kerja</span><h1>{heading}</h1><p>{filtered.length} tugas ditampilkan</p></div><button className="button button-primary desktop-only" onClick={onAdd}><Icon name="plus"/>Tambah tugas</button></header>
    <section className="filter-bar" aria-label="Filter tugas">
      <label><span>Status</span><select value={status} onChange={(e) => setStatus(e.target.value as "all" | Status)}><option value="all">Semua</option>{Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label><span>Prioritas</span><select value={priority} onChange={(e) => setPriority(e.target.value as "all" | Priority)}><option value="all">Semua</option>{Object.entries(priorityLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label><span>Kategori</span><select value={category} onChange={(e) => setCategory(e.target.value)}><option value="all">Semua</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label><span>Deadline</span><select value={deadline} onChange={(e) => setDeadline(e.target.value as typeof deadline)}><option value="all">Semua</option><option value="today">Hari ini</option><option value="week">7 hari</option><option value="upcoming">Mendatang</option><option value="overdue">Terlambat</option></select></label>
    </section>
    {filtered.length ? <div className="task-list task-list-page">{filtered.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit}/>)}</div> : <EmptyState title="Tidak ada tugas yang cocok" body={query ? "Coba kata kunci atau filter lain." : "Tambahkan tugas, lalu atur prioritas dan deadline-nya."} action={!query ? <button className="button button-secondary" onClick={onAdd}><Icon name="plus"/>Tambah tugas</button> : undefined}/>} 
  </div>;
}

function SchedulePage({ schedules, onEdit, onMove, onAdd, movingId }: { schedules: Schedule[]; onEdit: (schedule: Schedule) => void; onMove: (schedule: Schedule, dayOfWeek: number) => void; onAdd: () => void; movingId: number | null }) {
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverDay, setDragOverDay] = useState<number | null>(null);

  function scheduleForId(id: number): Schedule | undefined {
    return schedules.find((schedule) => schedule.id === id);
  }

  function finishPointerDrag(event: PointerEvent<HTMLButtonElement>, schedule: Schedule) {
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-schedule-day]");
    const dayOfWeek = Number(target?.dataset.scheduleDay);
    event.currentTarget.releasePointerCapture(event.pointerId);
    setDraggedId(null);
    setDragOverDay(null);
    if (dayOfWeek >= 1 && dayOfWeek <= 7 && dayOfWeek !== schedule.day_of_week) onMove(schedule, dayOfWeek);
  }

  function beginNativeDrag(event: DragEvent<HTMLElement>, schedule: Schedule) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(schedule.id));
    setDraggedId(schedule.id);
  }

  return <div className="page schedule-page">
    <header className="page-heading schedule-heading"><div><span className="section-kicker">Rutinitas mingguan</span><h1>Jadwal</h1><p>Atur kuliah, kerja, dan kegiatan rutin tanpa mencampurnya dengan tugas.</p></div><button className="button button-primary" onClick={onAdd}><Icon name="plus"/>Tambah jadwal</button></header>
    <div className="schedule-board-note"><span>Senin–Minggu</span><p>Geser papan ke samping untuk melihat hari lain. Pindahkan kartu dengan ikon titik.</p></div>
    <div className="week-board-scroll" aria-label="Papan jadwal mingguan">
      <div className={`week-board ${draggedId !== null ? "is-dragging" : ""}`}>
        {scheduleDays.map((day) => {
          const daySchedules = schedules.filter((schedule) => schedule.day_of_week === day.value);
          return <section
            className={`day-list ${dragOverDay === day.value ? "is-drag-over" : ""}`}
            key={day.value}
            data-schedule-day={day.value}
            onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setDragOverDay(day.value); }}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragOverDay(null); }}
            onDrop={(event) => {
              event.preventDefault();
              const id = Number(event.dataTransfer.getData("text/plain"));
              const schedule = scheduleForId(id);
              setDraggedId(null);
              setDragOverDay(null);
              if (schedule && day.value !== schedule.day_of_week) onMove(schedule, day.value);
            }}
          >
            <header className="day-list-header"><div><span>{day.label}</span></div><i>{daySchedules.length}</i></header>
            <div className="day-cards">
              {daySchedules.length ? daySchedules.map((schedule) => <article
                key={schedule.id}
                className={`schedule-card ${draggedId === schedule.id ? "is-dragged" : ""} ${movingId === schedule.id ? "is-saving" : ""}`}
                draggable
                onDragStart={(event) => beginNativeDrag(event, schedule)}
                onDragEnd={() => { setDraggedId(null); setDragOverDay(null); }}
              >
                <div className="schedule-card-top">
                  <span className="schedule-time"><Icon name="clock" size={13}/>{schedule.start_time}{schedule.end_time ? `–${schedule.end_time}` : ""}</span>
                  <button
                    className="drag-handle"
                    aria-label={`Geser ${schedule.title} ke hari lain`}
                    onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setDraggedId(schedule.id); }}
                    onPointerMove={(event) => {
                      if (draggedId !== schedule.id) return;
                      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-schedule-day]");
                      const nextDay = Number(target?.dataset.scheduleDay);
                      setDragOverDay(nextDay >= 1 && nextDay <= 7 ? nextDay : null);
                    }}
                    onPointerUp={(event) => finishPointerDrag(event, schedule)}
                    onPointerCancel={() => { setDraggedId(null); setDragOverDay(null); }}
                  ><Icon name="grip" size={18}/></button>
                </div>
                <button className="schedule-card-main" onClick={() => onEdit(schedule)} aria-label={`Edit ${schedule.title}`}>
                  <strong>{schedule.title}</strong>
                  <span>{schedule.description.trim() || "Belum ada deskripsi"}</span>
                </button>
              </article>) : <p className="day-empty">Belum ada kegiatan</p>}
            </div>
          </section>;
        })}
      </div>
    </div>
    {!schedules.length ? <div className="schedule-empty"><p>Jadwal mingguanmu masih kosong.</p><button className="text-button" onClick={onAdd}><Icon name="plus" size={14}/>Tambah kegiatan pertama</button></div> : null}
    <p className="schedule-hint" aria-live="polite">{movingId !== null ? "Menyimpan perpindahan jadwal…" : "Jadwal ini berulang setiap minggu dan terpisah dari tugas serta kalender."}</p>
  </div>;
}

function CalendarPage({ tasks, onToggle, onEdit }: { tasks: Task[]; onToggle: (task: Task) => void; onEdit: (task: Task) => void }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState(localDateKey(new Date()));
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !motionAllowed()) return;
    const tween = gsap.fromTo(grid.children, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .25, stagger: .006, ease: "power1.out", clearProps: "opacity,transform" });
    return () => { tween.kill(); };
  }, [month]);
  const firstOffset = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: Array<number | null> = [...Array.from({ length: firstOffset }, () => null), ...Array.from({ length: days }, (_, index) => index + 1)];
  while (cells.length % 7) cells.push(null);
  const selectedTasks = tasks.filter((task) => localDateKey(task.deadline_at) === selected);
  const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(month);

  return <div className="page calendar-page"><header className="page-heading"><div><span className="section-kicker">Deadline</span><h1>Kalender</h1><p>Pilih tanggal untuk melihat tugasnya.</p></div></header>
    <div className="calendar-layout"><section className="calendar-card"><div className="calendar-toolbar"><button className="icon-button" aria-label="Bulan sebelumnya" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><Icon name="arrow" size={18}/></button><h2>{monthLabel}</h2><button className="icon-button" aria-label="Bulan berikutnya" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><Icon name="arrow" size={18}/></button></div><div className="calendar-grid weekday-row">{["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-grid" ref={gridRef}>{cells.map((day, index) => {
      if (!day) return <span className="calendar-blank" key={`blank-${index}`}/>;
      const key = localDateKey(new Date(month.getFullYear(), month.getMonth(), day));
      const dayTasks = tasks.filter((task) => localDateKey(task.deadline_at) === key);
      const isToday = key === localDateKey(new Date());
      return <button key={key} className={`${selected === key ? "selected" : ""} ${isToday ? "today" : ""}`} onClick={() => setSelected(key)} aria-label={`${day} ${monthLabel}, ${dayTasks.length} tugas`}><span>{day}</span>{dayTasks.length ? <i>{dayTasks.length}</i> : null}</button>;
    })}</div></section><section className="calendar-agenda"><span className="section-kicker">Agenda</span><h2>{formatLongDate(dateAtMidnight(selected))}</h2>{selectedTasks.length ? <div className="task-list">{selectedTasks.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} compact/>)}</div> : <p className="quiet-note">Tidak ada tugas pada tanggal ini.</p>}</section></div>
  </div>;
}

function SettingsPage({ workspace, onSaved }: { workspace: Workspace; onSaved: () => void }) {
  const queryClient = useQueryClient();
  const [appearance, setAppearance] = useState(workspace.settings.appearance);
  const [priority, setPriority] = useState<Priority>(workspace.settings.default_priority);
  const [category, setCategory] = useState(workspace.settings.default_category_id ? String(workspace.settings.default_category_id) : "");
  const [name, setName] = useState(workspace.settings.profile_name);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(palette[0] ?? "#176b87");
  const [deleteCategoryId, setDeleteCategoryId] = useState<number | null>(null);

  const save = useMutation({ mutationFn: () => api.updateSettings({ appearance, default_priority: priority, default_category_id: category ? Number(category) : null, profile_name: name }), onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["workspace"] }); onSaved(); }});
  const saveAppearance = useMutation({ mutationFn: (nextAppearance: Workspace["settings"]["appearance"]) => api.updateSettings({ appearance: nextAppearance, default_priority: workspace.settings.default_priority, default_category_id: workspace.settings.default_category_id, profile_name: workspace.settings.profile_name }), onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["workspace"] }); }});
  const create = useMutation({ mutationFn: () => api.createCategory({ name: newName, color: newColor }), onSuccess: async () => { setNewName(""); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); }});
  const remove = useMutation({ mutationFn: (id: number) => api.deleteCategory({ id }), onSuccess: async () => { setDeleteCategoryId(null); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); }});

  function changeAppearance(value: Workspace["settings"]["appearance"]) {
    setAppearance(value);
    if (value === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = value;
    try { localStorage.setItem("taskflow-theme", value); } catch { /* abaikan */ }
    saveAppearance.mutate(value);
  }

  function submitCategory(event: FormEvent) { event.preventDefault(); if (newName.trim()) create.mutate(); }
  return <div className="page settings-page"><header className="page-heading"><div><span className="section-kicker">Preferensi</span><h1>Pengaturan</h1><p>Sesuaikan TaskFlow dengan caramu bekerja.</p></div></header>
    <section className="settings-section"><div className="settings-copy"><h2>Tampilan</h2><p>Perubahan tema diterapkan dan disimpan seketika.</p></div><div className="segmented" role="group" aria-label="Pilihan tampilan">{(["light", "dark", "system"] as const).map((value) => <button key={value} className={appearance === value ? "active" : ""} aria-pressed={appearance === value} onClick={() => changeAppearance(value)}>{value === "light" ? "Terang" : value === "dark" ? "Gelap" : "Sistem"}</button>)}</div></section>
    <section className="settings-section"><div className="settings-copy"><h2>Profil</h2><p>Nama ini dipakai dalam sapaan dashboard.</p></div><label className="field settings-control"><span>Nama</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama panggilan" maxLength={80}/></label></section>
    <section className="settings-section"><div className="settings-copy"><h2>Default tugas</h2><p>Nilai awal saat membuat tugas baru.</p></div><div className="settings-control two-fields"><label className="field"><span>Prioritas</span><select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{Object.entries(priorityLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="field"><span>Kategori</span><select value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Tanpa kategori</option>{workspace.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div></section>
    <section className="settings-section categories-setting"><div className="settings-copy"><h2>Kategori</h2><p>Buat pengelompokan untuk kuliah, proyek, atau urusan pribadi.</p></div><div className="settings-control"><form className="category-form" onSubmit={submitCategory}><input aria-label="Nama kategori" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nama kategori baru" maxLength={60}/><div className="color-picks">{palette.map((value) => <button key={value} type="button" aria-label={`Pilih warna ${value}`} className={newColor === value ? "selected" : ""} style={{ background: value }} onClick={() => setNewColor(value)}/>)}</div><button className="button button-secondary" disabled={!newName.trim() || create.isPending}>Tambah</button></form><div className="category-list">{workspace.categories.map((item) => <div key={item.id}><span><i style={{ background: item.color }}/>{item.name}</span><button className="icon-button" aria-label={`Hapus kategori ${item.name}`} onClick={() => setDeleteCategoryId(item.id)}><Icon name="trash" size={16}/></button></div>)}</div></div></section>
    {canLogout ? <section className="settings-section"><div className="settings-copy"><h2>Sesi</h2><p>Keluar dari TaskFlow di perangkat ini. Kamu perlu masuk lagi untuk membuka ruang kerja.</p></div><div className="settings-control"><button className="button button-secondary" onClick={logout}><Icon name="logout" size={16}/>Keluar</button></div></section> : null}
    <div className="settings-save"><button className="button button-primary" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Menyimpan…" : "Simpan pengaturan"}</button></div>
    {deleteCategoryId !== null ? <ConfirmDialog title="Hapus kategori?" body="Tugas dalam kategori ini tetap ada, tetapi tidak lagi memiliki kategori." busy={remove.isPending} onCancel={() => setDeleteCategoryId(null)} onConfirm={() => remove.mutate(deleteCategoryId)}/> : null}
  </div>;
}

export function App() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState<Page>("dashboard");
  const [preset, setPreset] = useState<TaskPreset>("all");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<Task | null | undefined>(undefined);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null | undefined>(undefined);
  const [toast, setToast] = useState("");

  const workspaceQuery = useQuery({ queryKey: ["workspace"], queryFn: () => api.getWorkspace({}) });
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["workspace"] }); };
  const createTask = useMutation({ mutationFn: (value: Parameters<typeof api.createTask>[0]) => api.createTask(value), onSuccess: async () => { setEditing(undefined); await refresh(); showToast("Tugas ditambahkan"); }});
  const updateTask = useMutation({ mutationFn: (value: Parameters<typeof api.updateTask>[0]) => api.updateTask(value), onSuccess: async () => { setEditing(undefined); await refresh(); showToast("Perubahan disimpan"); }});
  const toggleTask = useMutation({ mutationFn: ({ id, status }: { id: number; status: Status }) => api.setTaskStatus({ id, status }), onSuccess: refresh });
  const createSchedule = useMutation({ mutationFn: (value: Parameters<typeof api.createSchedule>[0]) => api.createSchedule(value), onSuccess: async () => { setEditingSchedule(undefined); await refresh(); showToast("Jadwal ditambahkan"); }});
  const updateSchedule = useMutation({ mutationFn: (value: Parameters<typeof api.updateSchedule>[0]) => api.updateSchedule(value), onSuccess: async () => { setEditingSchedule(undefined); await refresh(); showToast("Jadwal disimpan"); }});
  const moveSchedule = useMutation({
    mutationFn: ({ schedule, dayOfWeek }: { schedule: Schedule; dayOfWeek: number }) => api.moveSchedule({ id: schedule.id, day_of_week: dayOfWeek }),
    onSuccess: async () => { await refresh(); showToast("Jadwal dipindahkan"); },
  });
  const deleteSchedule = useMutation({ mutationFn: (id: number) => api.deleteSchedule({ id }), onSuccess: async () => { setEditingSchedule(undefined); await refresh(); showToast("Jadwal dihapus"); }});
  const deleteTask = useMutation({ mutationFn: (id: number) => api.deleteTask({ id }), onSuccess: async () => { setEditing(undefined); await refresh(); showToast("Tugas dihapus"); }});

  const toastRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | null>(null);
  const toastSeq = useRef(0);

  function showToast(message: string) {
    const seq = ++toastSeq.current;
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    if (toastRef.current) {
      gsap.killTweensOf(toastRef.current);
      gsap.set(toastRef.current, { opacity: 1, y: 0, xPercent: -50 });
    }
    setToast(message);
    toastTimer.current = window.setTimeout(() => {
      const el = toastRef.current;
      if (!el || !motionAllowed()) { setToast(""); return; }
      el.style.animation = "none";
      gsap.to(el, { opacity: 0, y: 8, xPercent: -50, duration: .2, ease: "power1.in", onComplete: () => { if (toastSeq.current === seq) setToast(""); } });
    }, 2400);
  }
  function navigate(next: Page, nextPreset: TaskPreset = "all") { setPage(next); setPreset(nextPreset); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function toggle(task: Task) { toggleTask.mutate({ id: task.id, status: task.status === "done" ? "todo" : "done" }); }

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const el = pageRef.current;
    if (!el || !motionAllowed()) return;
    const items = el.querySelectorAll(".page > *");
    if (!items.length) return;
    const tween = gsap.fromTo(items, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .32, stagger: .045, ease: "power2.out", clearProps: "opacity,transform" });
    return () => { tween.kill(); };
  }, [page, preset]);

  useEffect(() => {
    const setting = workspaceQuery.data?.settings.appearance ?? "system";
    if (setting === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = setting;
    if (workspaceQuery.data) { try { localStorage.setItem("taskflow-theme", setting); } catch { /* abaikan */ } }
  }, [workspaceQuery.data?.settings.appearance]);

  const title = page === "dashboard" ? "Beranda" : page === "tasks" ? "Tugas" : page === "schedule" ? "Jadwal" : page === "calendar" ? "Kalender" : "Pengaturan";
  const taskError = createTask.error ?? updateTask.error ?? deleteTask.error ?? createSchedule.error ?? updateSchedule.error ?? moveSchedule.error ?? deleteSchedule.error;

  if (workspaceQuery.isPending) return <main className="loading-screen" role="status" aria-live="polite" aria-busy="true"><div className="loading-line"/><p>Menyiapkan ruang kerja…</p></main>;
  if (workspaceQuery.error || !workspaceQuery.data) return <main className="error-screen" role="alert"><div className="empty-mark"><Icon name="close"/></div><h1>Ruang kerja belum dapat dimuat</h1><p>Coba muat ulang untuk menyambungkan kembali data tugasmu.</p><button className="button button-primary" onClick={() => workspaceQuery.refetch()}>Muat ulang</button></main>;

  const workspace = workspaceQuery.data;
  return <div className="app-shell">
    <AppNav page={page} categories={workspace.categories} onNavigate={navigate} onAdd={() => page === "schedule" ? setEditingSchedule(null) : setEditing(null)}/>
    <div className="content-shell">
      <header className="topbar"><div className="mobile-page-title">{title}</div><div className={`search-box ${searchOpen ? "open" : ""}`}><Icon name="search" size={17}/><input ref={searchInputRef} aria-label="Cari tugas" placeholder="Cari judul, deskripsi, kategori…" value={search} onFocus={() => setSearchOpen(true)} onChange={(e) => { setSearch(e.target.value); if (e.target.value) navigate("tasks", "all"); }}/>{search ? <button aria-label="Hapus pencarian" onClick={() => setSearch("")}><Icon name="close" size={15}/></button> : null}</div><button className="icon-button mobile-search" aria-label={searchOpen ? "Tutup pencarian" : "Cari tugas"} onClick={() => { if (searchOpen) setSearch(""); setSearchOpen(!searchOpen); }}><Icon name={searchOpen ? "close" : "search"}/></button></header>
      <main className="main-content">
        <div key={`${page}-${preset}`} ref={pageRef} className="page-transition">
          {page === "dashboard" ? <Dashboard tasks={workspace.tasks} profileName={workspace.settings.profile_name} onToggle={toggle} onEdit={setEditing} onAdd={() => setEditing(null)} onSeeAll={() => navigate("tasks", "upcoming")}/> : null}
          {page === "tasks" ? <TasksPage tasks={workspace.tasks} categories={workspace.categories} preset={preset} query={search} onToggle={toggle} onEdit={setEditing} onAdd={() => setEditing(null)}/> : null}
          {page === "schedule" ? <SchedulePage schedules={workspace.schedules} onEdit={setEditingSchedule} onAdd={() => setEditingSchedule(null)} onMove={(schedule, dayOfWeek) => moveSchedule.mutate({ schedule, dayOfWeek })} movingId={moveSchedule.isPending ? moveSchedule.variables?.schedule.id ?? null : null}/> : null}
          {page === "calendar" ? <CalendarPage tasks={workspace.tasks} onToggle={toggle} onEdit={setEditing}/> : null}
          {page === "settings" ? <SettingsPage workspace={workspace} onSaved={() => showToast("Pengaturan disimpan")}/> : null}
        </div>
      </main>
    </div>
    {editing !== undefined ? <TaskForm task={editing} categories={workspace.categories} defaults={workspace.settings} busy={createTask.isPending || updateTask.isPending} onClose={() => setEditing(undefined)} onDelete={editing ? () => deleteTask.mutate(editing.id) : undefined} onSubmit={(value) => editing ? updateTask.mutate({ id: editing.id, ...value }) : createTask.mutate(value)}/> : null}
    {editingSchedule !== undefined ? <ScheduleForm schedule={editingSchedule} busy={createSchedule.isPending || updateSchedule.isPending || deleteSchedule.isPending} onClose={() => setEditingSchedule(undefined)} onDelete={editingSchedule ? () => deleteSchedule.mutate(editingSchedule.id) : undefined} onSubmit={(value) => editingSchedule ? updateSchedule.mutate({ id: editingSchedule.id, ...value }) : createSchedule.mutate(value)}/> : null}
    {toast ? <div ref={toastRef} className="toast" role="status"><Icon name="check" size={16}/>{toast}</div> : null}
    {taskError ? <div className="error-toast" role="alert">Gagal menyimpan. Coba lagi.</div> : null}
  </div>;
}
