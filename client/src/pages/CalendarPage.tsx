import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Task } from '../types';
import { dateAtMidnight, formatLongDate, localDateKey } from '../lib/format';
import { motionAllowed } from '../lib/motion';
import { Icon } from '../components/Icon';
import { TaskRow } from '../components/TaskRow';

export function CalendarPage({
  tasks,
  onToggle,
  onEdit,
}: {
  tasks: Task[];
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
}) {
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [selected, setSelected] = useState(localDateKey(new Date()));
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !motionAllowed()) return;
    const tween = gsap.fromTo(
      grid.children,
      { opacity: 0, y: 6 },
      {
        opacity: 1,
        y: 0,
        duration: 0.25,
        stagger: 0.006,
        ease: 'power1.out',
        clearProps: 'opacity,transform',
      },
    );
    return () => {
      tween.kill();
    };
  }, [month]);
  const firstOffset = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: Array<number | null> = [
    ...Array.from({ length: firstOffset }, () => null),
    ...Array.from({ length: days }, (_, index) => index + 1),
  ];
  while (cells.length % 7) cells.push(null);
  const selectedTasks = tasks.filter((task) => localDateKey(task.deadline_at) === selected);
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
    month,
  );

  return (
    <div className="page calendar-page">
      <header className="page-heading">
        <div>
          <span className="section-kicker">Deadline</span>
          <h1>Kalender</h1>
          <p>Pilih tanggal untuk melihat tugasnya.</p>
        </div>
      </header>
      <div className="calendar-layout">
        <section className="calendar-card">
          <div className="calendar-toolbar">
            <button
              className="icon-button"
              aria-label="Bulan sebelumnya"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            >
              <Icon name="arrow" size={18} />
            </button>
            <h2>{monthLabel}</h2>
            <button
              className="icon-button"
              aria-label="Bulan berikutnya"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            >
              <Icon name="arrow" size={18} />
            </button>
          </div>
          <div className="calendar-grid weekday-row">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="calendar-grid" ref={gridRef}>
            {cells.map((day, index) => {
              if (!day) return <span className="calendar-blank" key={`blank-${index}`} />;
              const key = localDateKey(new Date(month.getFullYear(), month.getMonth(), day));
              const dayTasks = tasks.filter((task) => localDateKey(task.deadline_at) === key);
              const isToday = key === localDateKey(new Date());
              return (
                <button
                  key={key}
                  className={`${selected === key ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                  onClick={() => setSelected(key)}
                  aria-label={`${day} ${monthLabel}, ${dayTasks.length} tugas`}
                >
                  <span>{day}</span>
                  {dayTasks.length ? <i>{dayTasks.length}</i> : null}
                </button>
              );
            })}
          </div>
        </section>
        <section className="calendar-agenda">
          <span className="section-kicker">Agenda</span>
          <h2>{formatLongDate(dateAtMidnight(selected))}</h2>
          {selectedTasks.length ? (
            <div className="task-list">
              {selectedTasks.map((task) => (
                <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} compact />
              ))}
            </div>
          ) : (
            <p className="quiet-note">Tidak ada tugas pada tanggal ini.</p>
          )}
        </section>
      </div>
    </div>
  );
}
