import { useState, type FormEvent } from 'react';
import type { Schedule } from '../types';
import { scheduleDays } from '../lib/format';
import { Icon } from './Icon';
import { ConfirmDialog, Modal } from './Overlays';

export function ScheduleForm({
  schedule,
  onSubmit,
  onDelete,
  onClose,
  busy,
}: {
  schedule: Schedule | null;
  onSubmit: (value: {
    title: string;
    description: string;
    day_of_week: number;
    start_time: string;
    end_time: string | null;
  }) => void;
  onDelete?: () => void;
  onClose: () => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(schedule?.title ?? '');
  const [description, setDescription] = useState(schedule?.description ?? '');
  const [day, setDay] = useState(String(schedule?.day_of_week ?? 1));
  const [startTime, setStartTime] = useState(schedule?.start_time ?? '08:00');
  const [endTime, setEndTime] = useState(schedule?.end_time ?? '');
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

  return (
    <Modal
      label={schedule ? 'Edit jadwal' : 'Tambah jadwal'}
      onClose={() => {
        if (confirmDelete) {
          setConfirmDelete(false);
          return;
        }
        onClose();
      }}
    >
      <form onSubmit={submit} className="task-form">
        <div className="modal-heading">
          <span className="section-kicker">{schedule ? 'Rincian kegiatan' : 'Kegiatan rutin'}</span>
          <h2>{schedule ? 'Edit jadwal' : 'Tambah ke jadwal mingguan'}</h2>
        </div>
        <label className="field">
          <span>Kegiatan</span>
          <input
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={160}
            placeholder="Contoh: Kuliah Pemrograman Web"
            required
          />
        </label>
        <label className="field">
          <span>
            Deskripsi <em>opsional</em>
          </span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={1000}
            placeholder="Ruang, lokasi, atau catatan singkat"
            rows={3}
          />
        </label>
        <label className="field">
          <span>Hari</span>
          <select value={day} onChange={(event) => setDay(event.target.value)}>
            {scheduleDays.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <div className="form-grid schedule-time-fields">
          <label className="field">
            <span>Mulai</span>
            <input
              type="time"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>
              Selesai <em>opsional</em>
            </span>
            <input
              type="time"
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
            />
          </label>
        </div>
        <div className="form-actions">
          {schedule && onDelete ? (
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
            <button
              className="button button-primary"
              disabled={busy || !title.trim() || !startTime}
            >
              {busy ? 'Menyimpanâ€¦' : 'Simpan jadwal'}
            </button>
          </div>
        </div>
      </form>
      {confirmDelete && onDelete ? (
        <ConfirmDialog
          title="Hapus jadwal?"
          body="Kegiatan ini akan dihapus dari jadwal mingguan."
          busy={busy}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={onDelete}
        />
      ) : null}
    </Modal>
  );
}
