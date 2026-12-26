import type { Category, IconName, Page, TaskPreset } from '../types';
import { canLogout, logout } from '../lib/session';
import { BrandLogo } from './BrandLogo';
import { Icon } from './Icon';

export function AppNav({
  page,
  categories,
  onNavigate,
  onAdd,
}: {
  page: Page;
  categories: Category[];
  onNavigate: (page: Page, preset?: TaskPreset) => void;
  onAdd: () => void;
}) {
  const item = (active: boolean, icon: IconName, label: string, action: () => void) => (
    <button
      className={`nav-item ${active ? 'active' : ''}`}
      aria-current={active ? 'page' : undefined}
      onClick={action}
    >
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
  return (
    <>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button
            type="button"
            className="brand-button"
            onClick={() => onNavigate('dashboard')}
            aria-label="TaskFlow — kembali ke Beranda"
          >
            <BrandLogo />
          </button>
        </div>
        <p className="sidebar-label">Ruang kerja</p>
        <nav aria-label="Navigasi utama">
          {item(page === 'dashboard', 'home', 'Beranda', () => onNavigate('dashboard'))}
          {item(page === 'tasks', 'list', 'Semua tugas', () => onNavigate('tasks', 'all'))}
          {item(page === 'schedule', 'board', 'Jadwal', () => onNavigate('schedule'))}
        </nav>
        {categories.length ? (
          <div className="sidebar-categories">
            <p className="sidebar-label">Kategori</p>
            {categories.slice(0, 6).map((category) => (
              <button key={category.id} onClick={() => onNavigate('tasks', 'all')}>
                <i style={{ background: category.color }} />
                {category.name}
              </button>
            ))}
          </div>
        ) : null}
        <div className="sidebar-settings">
          {item(page === 'settings', 'settings', 'Pengaturan', () => onNavigate('settings'))}
          {canLogout ? item(false, 'logout', 'Keluar', logout) : null}
        </div>
      </aside>
      <nav className="mobile-nav" aria-label="Navigasi utama seluler">
        {item(page === 'dashboard', 'home', 'Beranda', () => onNavigate('dashboard'))}
        {item(page === 'tasks', 'list', 'Tugas', () => onNavigate('tasks', 'all'))}
        {item(page === 'schedule', 'board', 'Jadwal', () => onNavigate('schedule'))}
        {item(page === 'settings', 'settings', 'Atur', () => onNavigate('settings'))}
      </nav>
      <button
        className="mobile-add"
        onClick={onAdd}
        aria-label={page === 'schedule' ? 'Tambah jadwal' : 'Tambah tugas'}
      >
        <Icon name="plus" size={25} />
      </button>
    </>
  );
}
