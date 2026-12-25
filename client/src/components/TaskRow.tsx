import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type { Task } from '../types';
import { formatDateTime, priorityLabel } from '../lib/format';
import { motionAllowed } from '../lib/motion';
import { Icon } from './Icon';

export function TaskRow({
  task,
  onToggle,
  onEdit,
  compact = false,
}: {
  task: Task;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  compact?: boolean;
}) {
  const overdue = task.status !== 'done' && new Date(task.deadline_at).getTime() < Date.now();
  const checkRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = checkRef.current;
    if (!el || task.status !== 'done' || !motionAllowed()) return;
    const tween = gsap.fromTo(
      el,
      { scale: 0.55 },
      { scale: 1, duration: 0.4, ease: 'back.out(3)', clearProps: 'transform' },
    );
    return () => {
      tween.kill();
    };
  }, [task.status]);

  return (
    <article
      className={`task-row ${task.status === 'done' ? 'is-done' : ''} ${compact ? 'is-compact' : ''}`}
    >
      <button
        ref={checkRef}
        className="task-check"
        aria-label={
          task.status === 'done' ? `Buka kembali ${task.title}` : `Selesaikan ${task.title}`
        }
        onClick={() => onToggle(task)}
      >
        {task.status === 'done' ? <Icon name="check" size={15} /> : null}
      </button>
      <button className="task-main" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}>
        <span className="task-title">{task.title}</span>
        <span className="task-meta">
          <span className={`priority priority-${task.priority}`}>
            <i />
            {priorityLabel[task.priority]}
          </span>
          {task.category_name ? (
            <span className="category-dot">
              <i style={{ background: task.category_color ?? '#176b87' }} />
              {task.category_name}
            </span>
          ) : null}
          <span className={overdue ? 'overdue' : ''}>
            <Icon name="clock" size={13} />
            {overdue ? 'Terlambat Â· ' : ''}
            {formatDateTime(task.deadline_at)}
          </span>
        </span>
        {task.photo_data_url ? (
          <span className="task-photo-preview">
            <img src={task.photo_data_url} alt="Lampiran foto tugas" />
            <span>
              <Icon name="image" size={13} />
              Lampiran foto
            </span>
          </span>
        ) : null}
      </button>
      <button
        className="icon-button edit-button"
        aria-label={`Edit ${task.title}`}
        onClick={() => onEdit(task)}
      >
        <Icon name="arrow" size={18} />
      </button>
    </article>
  );
}
