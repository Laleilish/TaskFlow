import type { ReactNode } from 'react';
import { useEscapeKey, useScrollLock } from '../lib/motion';
import { Icon } from './Icon';

export function Modal({
  children,
  onClose,
  label,
}: {
  children: ReactNode;
  onClose: () => void;
  label: string;
}) {
  useEscapeKey(onClose);
  useScrollLock();
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-label={label}>
        <button className="icon-button modal-close" aria-label="Tutup" onClick={onClose}>
          <Icon name="close" />
        </button>
        {children}
      </section>
    </div>
  );
}

export function PhotoViewer({ src, onClose }: { src: string; onClose: () => void }) {
  useEscapeKey(onClose);
  useScrollLock();
  return (
    <div
      className="photo-viewer"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau lampiran foto"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        className="photo-viewer-close"
        aria-label="Tutup pratinjau foto"
        onClick={onClose}
      >
        <Icon name="close" />
      </button>
      <img src={src} alt="Lampiran foto tugas ukuran penuh" />
    </div>
  );
}

export function ConfirmDialog({
  title,
  body,
  busy = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  body: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEscapeKey(onCancel);
  useScrollLock();
  return (
    <div
      className="confirm-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <section
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
      >
        <div className="confirm-icon">
          <Icon name="trash" size={20} />
        </div>
        <h3 id="confirm-title">{title}</h3>
        <p id="confirm-body">{body}</p>
        <div className="confirm-actions">
          <button type="button" className="button button-ghost" onClick={onCancel} disabled={busy}>
            Batal
          </button>
          <button
            type="button"
            className="button button-danger"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Menghapusâ€¦' : 'Hapus'}
          </button>
        </div>
      </section>
    </div>
  );
}
