import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import gsap from 'gsap';
import { api } from './api';
import type { Page, Schedule, Status, Task, TaskPreset } from './types';
import { motionAllowed } from './lib/motion';
import { BrandMark } from './components/BrandLogo';
import { Icon } from './components/Icon';
import { AppNav } from './components/AppNav';
import { TaskForm } from './components/TaskForm';
import { ScheduleForm } from './components/ScheduleForm';
import { Dashboard } from './pages/Dashboard';
import { TasksPage } from './pages/TasksPage';
import { SchedulePage } from './pages/SchedulePage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState<Page>('dashboard');
  const [preset, setPreset] = useState<TaskPreset>('all');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<Task | null | undefined>(undefined);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null | undefined>(undefined);
  const [toast, setToast] = useState('');

  const workspaceQuery = useQuery({ queryKey: ['workspace'], queryFn: () => api.getWorkspace({}) });
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['workspace'] });
  };
  const createTask = useMutation({
    mutationFn: (value: Parameters<typeof api.createTask>[0]) => api.createTask(value),
    onSuccess: async () => {
      setEditing(undefined);
      await refresh();
      showToast('Tugas ditambahkan');
    },
  });
  const updateTask = useMutation({
    mutationFn: (value: Parameters<typeof api.updateTask>[0]) => api.updateTask(value),
    onSuccess: async () => {
      setEditing(undefined);
      await refresh();
      showToast('Perubahan disimpan');
    },
  });
  const toggleTask = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Status }) =>
      api.setTaskStatus({ id, status }),
    onSuccess: refresh,
  });
  const createSchedule = useMutation({
    mutationFn: (value: Parameters<typeof api.createSchedule>[0]) => api.createSchedule(value),
    onSuccess: async () => {
      setEditingSchedule(undefined);
      await refresh();
      showToast('Jadwal ditambahkan');
    },
  });
  const updateSchedule = useMutation({
    mutationFn: (value: Parameters<typeof api.updateSchedule>[0]) => api.updateSchedule(value),
    onSuccess: async () => {
      setEditingSchedule(undefined);
      await refresh();
      showToast('Jadwal disimpan');
    },
  });
  const moveSchedule = useMutation({
    mutationFn: ({ schedule, dayOfWeek }: { schedule: Schedule; dayOfWeek: number }) =>
      api.moveSchedule({ id: schedule.id, day_of_week: dayOfWeek }),
    onSuccess: async () => {
      await refresh();
      showToast('Jadwal dipindahkan');
    },
  });
  const deleteSchedule = useMutation({
    mutationFn: (id: number) => api.deleteSchedule({ id }),
    onSuccess: async () => {
      setEditingSchedule(undefined);
      await refresh();
      showToast('Jadwal dihapus');
    },
  });
  const deleteTask = useMutation({
    mutationFn: (id: number) => api.deleteTask({ id }),
    onSuccess: async () => {
      setEditing(undefined);
      await refresh();
      showToast('Tugas dihapus');
    },
  });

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
      if (!el || !motionAllowed()) {
        setToast('');
        return;
      }
      el.style.animation = 'none';
      gsap.to(el, {
        opacity: 0,
        y: 8,
        xPercent: -50,
        duration: 0.2,
        ease: 'power1.in',
        onComplete: () => {
          if (toastSeq.current === seq) setToast('');
        },
      });
    }, 2400);
  }
  function navigate(next: Page, nextPreset: TaskPreset = 'all') {
    setPage(next);
    setPreset(nextPreset);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function toggle(task: Task) {
    toggleTask.mutate({ id: task.id, status: task.status === 'done' ? 'todo' : 'done' });
  }

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const el = pageRef.current;
    if (!el || !motionAllowed()) return;
    const items = el.querySelectorAll('.page > *');
    if (!items.length) return;
    const tween = gsap.fromTo(
      items,
      { opacity: 0, y: 10 },
      {
        opacity: 1,
        y: 0,
        duration: 0.32,
        stagger: 0.045,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
      },
    );
    return () => {
      tween.kill();
    };
  }, [page, preset]);

  useEffect(() => {
    const setting = workspaceQuery.data?.settings.appearance ?? 'system';
    if (setting === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = setting;
    if (workspaceQuery.data) {
      try {
        localStorage.setItem('taskflow-theme', setting);
      } catch {
        /* abaikan */
      }
    }
  }, [workspaceQuery.data?.settings.appearance]);

  const title =
    page === 'dashboard'
      ? 'Beranda'
      : page === 'tasks'
        ? 'Tugas'
        : page === 'schedule'
          ? 'Jadwal'
          : 'Pengaturan';
  const taskError =
    createTask.error ??
    updateTask.error ??
    deleteTask.error ??
    createSchedule.error ??
    updateSchedule.error ??
    moveSchedule.error ??
    deleteSchedule.error;

  if (workspaceQuery.isPending)
    return (
      <main className="loading-screen" role="status" aria-live="polite" aria-busy="true">
        <BrandMark size={44} className="loading-brand" />
        <div className="loading-line" />
        <p>Sedang Menyiapkan ruang kerja...</p>
      </main>
    );
  if (workspaceQuery.error || !workspaceQuery.data)
    return (
      <main className="error-screen" role="alert">
        <div className="empty-mark">
          <Icon name="close" />
        </div>
        <h1>Ruang kerja belum dapat dimuat</h1>
        <p>Coba muat ulang untuk menyambungkan kembali data tugasmu.</p>
        <button className="button button-primary" onClick={() => workspaceQuery.refetch()}>
          Muat ulang
        </button>
      </main>
    );

  const workspace = workspaceQuery.data;
  return (
    <div className="app-shell">
      <AppNav
        page={page}
        categories={workspace.categories}
        onNavigate={navigate}
        onAdd={() => (page === 'schedule' ? setEditingSchedule(null) : setEditing(null))}
      />
      <div className="content-shell">
        <header className="topbar">
          <button
            type="button"
            className="mobile-page-title"
            onClick={() => navigate('dashboard')}
            aria-label={`TaskFlow — ${title}`}
          >
            <BrandMark size={26} />
            <span>{title}</span>
          </button>
          <nav className="topbar-crumbs" aria-label="Breadcrumb">
            <button type="button" onClick={() => navigate('dashboard')}>
              Ruang kerja
            </button>
            <span className="crumb-sep" aria-hidden="true">
              /
            </span>
            <strong aria-current="page">{title}</strong>
          </nav>
          <div className={`search-box ${searchOpen ? 'open' : ''}`}>
            <Icon name="search" size={17} />
            <input
              ref={searchInputRef}
              aria-label="Cari tugas"
              placeholder="Cari judul, deskripsi, kategori"
              value={search}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearch(e.target.value);
                if (e.target.value) navigate('tasks', 'all');
              }}
            />
            {search ? (
              <button aria-label="Hapus pencarian" onClick={() => setSearch('')}>
                <Icon name="close" size={15} />
              </button>
            ) : null}
          </div>
          <button
            className="icon-button mobile-search"
            aria-label={searchOpen ? 'Tutup pencarian' : 'Cari tugas'}
            onClick={() => {
              if (searchOpen) setSearch('');
              setSearchOpen(!searchOpen);
            }}
          >
            <Icon name={searchOpen ? 'close' : 'search'} />
          </button>
        </header>
        <main className="main-content">
          <div key={`${page}-${preset}`} ref={pageRef} className="page-transition">
            {page === 'dashboard' ? (
              <Dashboard
                tasks={workspace.tasks}
                profileName={workspace.settings.profile_name}
                onToggle={toggle}
                onEdit={setEditing}
                onAdd={() => setEditing(null)}
                onSeeAll={() => navigate('tasks', 'upcoming')}
              />
            ) : null}
            {page === 'tasks' ? (
              <TasksPage
                tasks={workspace.tasks}
                categories={workspace.categories}
                preset={preset}
                query={search}
                onToggle={toggle}
                onEdit={setEditing}
                onAdd={() => setEditing(null)}
              />
            ) : null}
            {page === 'schedule' ? (
              <SchedulePage
                schedules={workspace.schedules}
                onEdit={setEditingSchedule}
                onAdd={() => setEditingSchedule(null)}
                onMove={(schedule, dayOfWeek) => moveSchedule.mutate({ schedule, dayOfWeek })}
                movingId={
                  moveSchedule.isPending ? (moveSchedule.variables?.schedule.id ?? null) : null
                }
              />
            ) : null}
            {page === 'settings' ? (
              <SettingsPage
                workspace={workspace}
                onSaved={() => showToast('Pengaturan disimpan')}
              />
            ) : null}
          </div>
        </main>
      </div>
      {editing !== undefined ? (
        <TaskForm
          task={editing}
          categories={workspace.categories}
          defaults={workspace.settings}
          busy={createTask.isPending || updateTask.isPending}
          onClose={() => setEditing(undefined)}
          onDelete={editing ? () => deleteTask.mutate(editing.id) : undefined}
          onSubmit={(value) =>
            editing ? updateTask.mutate({ id: editing.id, ...value }) : createTask.mutate(value)
          }
        />
      ) : null}
      {editingSchedule !== undefined ? (
        <ScheduleForm
          schedule={editingSchedule}
          busy={createSchedule.isPending || updateSchedule.isPending || deleteSchedule.isPending}
          onClose={() => setEditingSchedule(undefined)}
          onDelete={editingSchedule ? () => deleteSchedule.mutate(editingSchedule.id) : undefined}
          onSubmit={(value) =>
            editingSchedule
              ? updateSchedule.mutate({ id: editingSchedule.id, ...value })
              : createSchedule.mutate(value)
          }
        />
      ) : null}
      {toast ? (
        <div ref={toastRef} className="toast" role="status">
          <Icon name="check" size={16} />
          {toast}
        </div>
      ) : null}
      {taskError ? (
        <div className="error-toast" role="alert">
          Gagal menyimpan. Coba lagi.
        </div>
      ) : null}
    </div>
  );
}
