import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type { Task } from '../types';
import { addDays, dateAtMidnight, formatLongDate, getGreeting, localDateKey } from '../lib/format';
import { motionAllowed } from '../lib/motion';
import { CalendarPanel } from '../components/CalendarPanel';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { TaskRow } from '../components/TaskRow';

export function Dashboard({
  tasks,
  profileName,
  onToggle,
  onEdit,
  onAdd,
  onSeeAll,
}: {
  tasks: Task[];
  profileName: string;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onAdd: () => void;
  onSeeAll: () => void;
}) {
  const today = dateAtMidnight(localDateKey(new Date()));
  const weekEnd = addDays(today, 7);
  const weekTasks = tasks
    .filter((task) => {
      const deadline = new Date(task.deadline_at);
      return deadline >= today && deadline < weekEnd;
    })
    .sort((a, b) => new Date(a.deadline_at).getTime() - new Date(b.deadline_at).getTime());
  const activeThisWeek = weekTasks.filter((task) => task.status !== 'done');
  const doneThisWeek = weekTasks.filter((task) => task.status === 'done').length;
  const upcoming = tasks
    .filter((task) => task.status !== 'done' && new Date(task.deadline_at) >= weekEnd)
    .sort((a, b) => new Date(a.deadline_at).getTime() - new Date(b.deadline_at).getTime())
    .slice(0, 4);
  const completed = tasks.filter((task) => task.status === 'done').length;
  const progress = weekTasks.length ? Math.round((doneThisWeek / weekTasks.length) * 100) : 0;
  const name = profileName.trim();
  const ringRef = useRef<HTMLDivElement>(null);
  const ringValueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    if (!motionAllowed()) {
      ring.style.setProperty('--progress', `${progress * 3.6}deg`);
      if (ringValueRef.current) ringValueRef.current.textContent = `${progress}%`;
      return;
    }
    const counter = { value: 0 };
    const ringTween = gsap.fromTo(
      ring,
      { '--progress': '0deg' },
      { '--progress': `${progress * 3.6}deg`, duration: 1, ease: 'power2.out' },
    );
    const countTween = gsap.to(counter, {
      value: progress,
      duration: 1,
      ease: 'power2.out',
      onUpdate: () => {
        if (ringValueRef.current)
          ringValueRef.current.textContent = `${Math.round(counter.value)}%`;
      },
    });
    return () => {
      ringTween.kill();
      countTween.kill();
    };
  }, [progress]);

  return (
    <div className="page dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="eyebrow">{formatLongDate(new Date())}</p>
          <h1>
            {getGreeting()}
            {name ? `, ${name}` : ''}.
          </h1>
          <p>
            {activeThisWeek.length
              ? `${activeThisWeek.length} tugas menunggu perhatianmu dalam 7 hari ke depan.`
              : 'Tujuh hari ke depan masih lapang.'}
          </p>
        </div>
        <button className="button button-primary desktop-only" onClick={onAdd}>
          <Icon name="plus" />
          Tambah tugas
        </button>
      </header>

      <section className="summary-strip" aria-label="Ringkasan tugas">
        <div>
          <strong>{tasks.length}</strong>
          <span>Semua tugas</span>
        </div>
        <div>
          <strong>{tasks.length - completed}</strong>
          <span>Masih aktif</span>
        </div>
        <div>
          <strong>{completed}</strong>
          <span>Selesai</span>
        </div>
      </section>

      <div className="dashboard-main">
        <div className="dashboard-primary">
          <section className="focus-panel" aria-labelledby="week-title">
            <div className="focus-header">
              <div>
                <span className="section-kicker">Fokus utama</span>
                <h2 id="week-title">7 hari ke depan</h2>
                <p className="focus-caption">
                  {weekTasks.length
                    ? `${doneThisWeek} dari ${weekTasks.length} tugas selesai`
                    : 'Belum ada tugas pada rentang ini'}
                </p>
              </div>
              <div
                ref={ringRef}
                className="progress-ring"
                style={{ '--progress': `${progress * 3.6}deg` } as React.CSSProperties}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label="Progress penyelesaian tugas 7 hari ke depan"
              >
                <span ref={ringValueRef}>{progress}%</span>
              </div>
            </div>
            {weekTasks.length ? (
              <div className="focus-list">
                {weekTasks.map((task) => (
                  <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} compact />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Belum ada deadline dalam 7 hari"
                body="Tambahkan tugas untuk mengubah daftar kosong ini menjadi rencana yang jelas."
                action={
                  <button className="button button-secondary" onClick={onAdd}>
                    <Icon name="plus" />
                    Tambah tugas pertama
                  </button>
                }
              />
            )}
          </section>

          <section className="upcoming-section">
            <div className="section-heading">
              <div>
                <span className="section-kicker">Setelah 7 hari</span>
                <h2>Mendatang</h2>
              </div>
              <button className="text-button" onClick={onSeeAll}>
                Lihat semua <Icon name="arrow" size={15} />
              </button>
            </div>
            {upcoming.length ? (
              <div className="task-list">
                {upcoming.map((task) => (
                  <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} />
                ))}
              </div>
            ) : (
              <p className="quiet-note">Belum ada tugas setelah 7 hari ke depan.</p>
            )}
          </section>
        </div>

        <div className="dashboard-calendar">
          <CalendarPanel tasks={tasks} onToggle={onToggle} onEdit={onEdit} />
        </div>
      </div>
    </div>
  );
}
