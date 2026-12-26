import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Task } from '../types';
import { dateAtMidnight, formatLongDate, localDateKey } from '../lib/format';
import { motionAllowed } from '../lib/motion';
import { Icon } from './Icon';
import { TaskRow } from './TaskRow';

export function CalendarPanel({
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
  const [selected, setSelected] = useState(() => localDateKey(new Date()));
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

  const taskCounts = new Map<string, number>();
  for (const task of tasks) {
    const key = localDateKey(task.deadline_at);
    taskCounts.set(key, (taskCounts.get(key) ?? 0) + 1);
  }
  const selectedTasks = tasks
    .filter((task) => localDateKey(task.deadline_at) === selected)
    .sort((a, b) => new Date(a.deadline_at).getTime() - new Date(b.deadline_at).getTime());
  const todayKey = localDateKey(new Date());
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
    month,
  );

  const goToday = () => {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(localDateKey(now));
  };

  return (
    <section className="calendar-card" aria-labelledby="calendar-title">
      <div className="calendar-toolbar">
        <div>
          <span className="section-kicker">Kalender</span>
          <h2 id="calendar-title">{monthLabel}</h2>
        </div>
        <div className="calendar-controls">
          <button
            className="icon-button calendar-prev"
            aria-label="Bulan sebelumnya"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
          >
            <Icon name="arrow" size={16} />
          </button>
          <button className="text-button calendar-today-button" onClick={goToday}>
            Hari ini
          </button>
          <button
            className="icon-button"
            aria-label="Bulan berikutnya"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          >
            <Icon name="arrow" size={16} />
          </button>
        </div>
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
          const count = taskCounts.get(key) ?? 0;
          const isToday = key === todayKey;
          return (
            <button
              key={key}
              className={`${selected === key ? 'selected' : ''} ${isToday ? 'today' : ''}`}
              onClick={() => setSelected(key)}
              aria-pressed={selected === key}
              aria-label={`${day} ${monthLabel}, ${count} tugas`}
            >
              <span>{day}</span>
              {count ? <i>{count}</i> : null}
            </button>
          );
        })}
      </div>
      <div className="calendar-agenda">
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
      </div>
    </section>
  );
}
