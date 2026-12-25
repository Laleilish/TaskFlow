import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import type { Priority, Workspace } from '../types';
import { palette, priorityLabel } from '../lib/format';
import { canLogout, logout } from '../lib/session';
import { Icon } from '../components/Icon';
import { ConfirmDialog } from '../components/Overlays';

export function SettingsPage({
  workspace,
  onSaved,
}: {
  workspace: Workspace;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const [appearance, setAppearance] = useState(workspace.settings.appearance);
  const [priority, setPriority] = useState<Priority>(workspace.settings.default_priority);
  const [category, setCategory] = useState(
    workspace.settings.default_category_id ? String(workspace.settings.default_category_id) : '',
  );
  const [name, setName] = useState(workspace.settings.profile_name);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(palette[0] ?? '#176b87');
  const [deleteCategoryId, setDeleteCategoryId] = useState<number | null>(null);

  const save = useMutation({
    mutationFn: () =>
      api.updateSettings({
        appearance,
        default_priority: priority,
        default_category_id: category ? Number(category) : null,
        profile_name: name,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['workspace'] });
      onSaved();
    },
  });
  const saveAppearance = useMutation({
    mutationFn: (nextAppearance: Workspace['settings']['appearance']) =>
      api.updateSettings({
        appearance: nextAppearance,
        default_priority: workspace.settings.default_priority,
        default_category_id: workspace.settings.default_category_id,
        profile_name: workspace.settings.profile_name,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['workspace'] });
    },
  });
  const create = useMutation({
    mutationFn: () => api.createCategory({ name: newName, color: newColor }),
    onSuccess: async () => {
      setNewName('');
      await queryClient.invalidateQueries({ queryKey: ['workspace'] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteCategory({ id }),
    onSuccess: async () => {
      setDeleteCategoryId(null);
      await queryClient.invalidateQueries({ queryKey: ['workspace'] });
    },
  });

  function changeAppearance(value: Workspace['settings']['appearance']) {
    setAppearance(value);
    if (value === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = value;
    try {
      localStorage.setItem('taskflow-theme', value);
    } catch {
      /* abaikan */
    }
    saveAppearance.mutate(value);
  }

  function submitCategory(event: FormEvent) {
    event.preventDefault();
    if (newName.trim()) create.mutate();
  }
  return (
    <div className="page settings-page">
      <header className="page-heading">
        <div>
          <span className="section-kicker">Preferensi</span>
          <h1>Pengaturan</h1>
          <p>Sesuaikan TaskFlow dengan caramu bekerja.</p>
        </div>
      </header>
      <section className="settings-section">
        <div className="settings-copy">
          <h2>Tampilan</h2>
          <p>Perubahan tema diterapkan dan disimpan seketika.</p>
        </div>
        <div className="segmented" role="group" aria-label="Pilihan tampilan">
          {(['light', 'dark', 'system'] as const).map((value) => (
            <button
              key={value}
              className={appearance === value ? 'active' : ''}
              aria-pressed={appearance === value}
              onClick={() => changeAppearance(value)}
            >
              {value === 'light' ? 'Terang' : value === 'dark' ? 'Gelap' : 'Sistem'}
            </button>
          ))}
        </div>
      </section>
      <section className="settings-section">
        <div className="settings-copy">
          <h2>Profil</h2>
          <p>Nama ini dipakai dalam sapaan dashboard.</p>
        </div>
        <label className="field settings-control">
          <span>Nama</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama panggilan"
            maxLength={80}
          />
        </label>
      </section>
      <section className="settings-section">
        <div className="settings-copy">
          <h2>Default tugas</h2>
          <p>Nilai awal saat membuat tugas baru.</p>
        </div>
        <div className="settings-control two-fields">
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
          <label className="field">
            <span>Kategori</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Tanpa kategori</option>
              {workspace.categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <section className="settings-section categories-setting">
        <div className="settings-copy">
          <h2>Kategori</h2>
          <p>Buat pengelompokan untuk kuliah, proyek, atau urusan pribadi.</p>
        </div>
        <div className="settings-control">
          <form className="category-form" onSubmit={submitCategory}>
            <input
              aria-label="Nama kategori"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nama kategori baru"
              maxLength={60}
            />
            <div className="color-picks">
              {palette.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`Pilih warna ${value}`}
                  className={newColor === value ? 'selected' : ''}
                  style={{ background: value }}
                  onClick={() => setNewColor(value)}
                />
              ))}
            </div>
            <button
              className="button button-secondary"
              disabled={!newName.trim() || create.isPending}
            >
              Tambah
            </button>
          </form>
          <div className="category-list">
            {workspace.categories.map((item) => (
              <div key={item.id}>
                <span>
                  <i style={{ background: item.color }} />
                  {item.name}
                </span>
                <button
                  className="icon-button"
                  aria-label={`Hapus kategori ${item.name}`}
                  onClick={() => setDeleteCategoryId(item.id)}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
      {canLogout ? (
        <section className="settings-section">
          <div className="settings-copy">
            <h2>Sesi</h2>
            <p>
              Keluar dari TaskFlow di perangkat ini. Kamu perlu masuk lagi untuk membuka ruang
              kerja.
            </p>
          </div>
          <div className="settings-control">
            <button className="button button-secondary" onClick={logout}>
              <Icon name="logout" size={16} />
              Keluar
            </button>
          </div>
        </section>
      ) : null}
      <div className="settings-save">
        <button
          className="button button-primary"
          onClick={() => save.mutate()}
          disabled={save.isPending}
        >
          {save.isPending ? 'Menyimpanâ€¦' : 'Simpan pengaturan'}
        </button>
      </div>
      {deleteCategoryId !== null ? (
        <ConfirmDialog
          title="Hapus kategori?"
          body="Tugas dalam kategori ini tetap ada, tetapi tidak lagi memiliki kategori."
          busy={remove.isPending}
          onCancel={() => setDeleteCategoryId(null)}
          onConfirm={() => remove.mutate(deleteCategoryId)}
        />
      ) : null}
    </div>
  );
}
