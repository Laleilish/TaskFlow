import { useState, type FormEvent } from 'react';
import type { Category, Priority, Status, Task, Workspace } from '../types';
import { palette, priorityLabel, statusLabel, toInputDateTime } from '../lib/format';
import { Icon } from './Icon';
import { ConfirmDialog, Modal, PhotoViewer } from './Overlays';

function compressTaskPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Pilih berkas gambar.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Foto tidak dapat dibaca.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Foto tidak dapat dibaca.'));
        return;
      }
      const image = new Image();
      image.onerror = () => reject(new Error('Format foto tidak didukung.'));
      image.onload = () => {
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
        const width = Math.max(1, Math.round(image.naturalWidth * scale));
        const height = Math.max(1, Math.round(image.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Foto tidak dapat diproses.'));
          return;
        }
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        const result = canvas.toDataURL('image/jpeg', 0.8);
        if (result.length > 4_500_000) {
          reject(new Error('Foto masih terlalu besar setelah dikompres. Pilih foto lain.'));
          return;
        }
        resolve(result);
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function TaskForm({
  task,
  categories,
  defaults,
  onSubmit,
  onDelete,
  onClose,
  busy,
}: {
  task: Task | null;
  categories: Category[];
  defaults: Workspace['settings'];
  onSubmit: (value: {
    title: string;
    description: string;
    photo_data_url: string | null;
    deadline_at: string;
    deadline_timezone: string;
    priority: Priority;
    status: Status;
    category_id: number | null;
    category_name?: string;
    category_color?: string;
  }) => void;
  onDelete?: () => void;
  onClose: () => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(task?.photo_data_url ?? null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [viewPhoto, setViewPhoto] = useState(false);
  const [deadline, setDeadline] = useState(toInputDateTime(task?.deadline_at));
  const [priority, setPriority] = useState<Priority>(task?.priority ?? defaults.default_priority);
  const [status, setStatus] = useState<Status>(task?.status ?? 'todo');
  const [categoryId, setCategoryId] = useState(
    task?.category_id
      ? String(task.category_id)
      : defaults.default_category_id
        ? String(defaults.default_category_id)
        : '',
  );
  const [newCategory, setNewCategory] = useState('');
  const [categoryColor, setCategoryColor] = useState(palette[0] ?? '#176b87');
  const [showCategory, setShowCategory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      setPhotoDataUrl(await compressTaskPhoto(file));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Foto tidak dapat diproses.');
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
      deadline_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      priority,
      status,
      category_id: newCategory.trim() ? null : categoryId ? Number(categoryId) : null,
      ...(newCategory.trim() ? { category_name: newCategory, category_color: categoryColor } : {}),
    });
  }

  return (
    <Modal
      label={task ? 'Edit tugas' : 'Tambah tugas'}
      onClose={() => {
        if (viewPhoto) {
          setViewPhoto(false);
          return;
        }
        if (confirmDelete) {
          setConfirmDelete(false);
          return;
        }
        onClose();
      }}
    >
      <form onSubmit={submit} className="task-form">
        <div className="modal-heading">
          <span className="section-kicker">{task ? 'Rincian tugas' : 'Tugas baru'}</span>
          <h2>{task ? 'Edit tugas' : 'Apa yang perlu dikerjakan?'}</h2>
        </div>
        <label className="field">
          <span>Judul</span>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={160}
            placeholder="Contoh: Susun kerangka presentasi"
            required
          />
        </label>
        <div className="field description-field">
          <label htmlFor="task-description">
            <span>
              Deskripsi <em>opsional</em>
            </span>
          </label>
          <textarea
            id="task-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            placeholder="Tambahkan catatan atau konteks"
            rows={3}
          />
          <div className="photo-attachment-area">
            {photoDataUrl ? (
              <div className="photo-attachment">
                <button
                  type="button"
                  className="photo-thumbnail"
                  onClick={() => setViewPhoto(true)}
                  aria-label="Lihat lampiran foto ukuran penuh"
                >
                  <img src={photoDataUrl} alt="Lampiran foto tugas" />
                </button>
                <div>
                  <strong>Lampiran foto</strong>
                  <span>JPEG terkompresi Â· ketuk foto untuk melihat</span>
                  <button
                    type="button"
                    className="photo-remove"
                    onClick={() => {
                      setPhotoDataUrl(null);
                      setPhotoError('');
                    }}
                  >
                    Hapus foto
                  </button>
                </div>
              </div>
            ) : (
              <label className={`photo-add-button ${photoBusy ? 'is-busy' : ''}`}>
                <Icon name="image" size={18} />
                <span>{photoBusy ? 'Mengompres fotoâ€¦' : 'Lampirkan foto'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={photoBusy}
                  aria-label="Pilih foto untuk dilampirkan"
                  onChange={(event) => {
                    void choosePhoto(event.target.files?.[0]);
                    event.currentTarget.value = '';
                  }}
                />
              </label>
            )}
            {photoError ? (
              <p className="photo-error" role="alert">
                {photoError}
              </p>
            ) : null}
          </div>
        </div>
        <div className="form-grid">
          <label className="field">
            <span>Deadline</span>
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Prioritas</span>
            <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {Object.entries(priorityLabel).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {task ? (
          <label className="field">
            <span>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              {Object.entries(statusLabel).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="field">
          <span>
            Kategori <em>opsional</em>
          </span>
          <select
            value={categoryId}
            disabled={showCategory}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">Tanpa kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        {showCategory ? (
          <div className="new-category">
            <input
              aria-label="Nama kategori baru"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Nama kategori baru"
              maxLength={60}
            />
            <div className="color-picks" aria-label="Warna kategori">
              {palette.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`Pilih warna ${value}`}
                  className={categoryColor === value ? 'selected' : ''}
                  style={{ background: value }}
                  onClick={() => setCategoryColor(value)}
                />
              ))}
            </div>
          </div>
        ) : null}
        <button
          type="button"
          className="text-button"
          onClick={() => {
            setShowCategory(!showCategory);
            setNewCategory('');
          }}
        >
          {showCategory ? (
            'Pilih kategori yang ada'
          ) : (
            <>
              <Icon name="plus" size={14} />
              Buat kategori baru
            </>
          )}
        </button>
        <div className="form-actions">
          {task && onDelete ? (
            <button type="button" className="delete-link" onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={16} />
              Hapus
            </button>
          ) : (
            <span />
          )}
          <div>
            <button type="button" className="button button-ghost" onClick={onClose}>
              Batal
            </button>
            <button className="button button-primary" disabled={busy || photoBusy || !title.trim()}>
              {busy ? 'Menyimpanâ€¦' : photoBusy ? 'Memproses fotoâ€¦' : 'Simpan tugas'}
            </button>
          </div>
        </div>
      </form>
      {confirmDelete && onDelete ? (
        <ConfirmDialog
          title="Hapus tugas?"
          body="Tugas ini akan dihapus permanen dan tidak bisa dipulihkan."
          busy={busy}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={onDelete}
        />
      ) : null}
      {viewPhoto && photoDataUrl ? (
        <PhotoViewer src={photoDataUrl} onClose={() => setViewPhoto(false)} />
      ) : null}
    </Modal>
  );
}
