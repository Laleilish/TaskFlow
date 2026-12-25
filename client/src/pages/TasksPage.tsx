import { useEffect, useState } from 'react';
import type { Category, Priority, Status, Task, TaskPreset } from '../types';
import { addDays, dateAtMidnight, localDateKey, priorityLabel, statusLabel } from '../lib/format';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { TaskRow } from '../components/TaskRow';

export function TasksPage({
  tasks,
  categories,
  preset,
  query,
  onToggle,
  onEdit,
  onAdd,
}: {
  tasks: Task[];
  categories: Category[];
  preset: TaskPreset;
  query: string;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onAdd: () => void;
}) {
  const [status, setStatus] = useState<'all' | Status>(preset === 'completed' ? 'done' : 'all');
  const [priority, setPriority] = useState<'all' | Priority>('all');
  const [category, setCategory] = useState('all');
  const [deadline, setDeadline] = useState<'all' | 'today' | 'week' | 'upcoming' | 'overdue'>(
    preset === 'today' ? 'today' : preset === 'upcoming' ? 'upcoming' : 'all',
  );

  useEffect(() => {
    setStatus(preset === 'completed' ? 'done' : 'all');
    setDeadline(preset === 'today' ? 'today' : preset === 'upcoming' ? 'upcoming' : 'all');
  }, [preset]);

  const today = dateAtMidnight(localDateKey(new Date()));
  const weekEnd = addDays(today, 7);
  const filtered = tasks.filter((task) => {
    const haystack =
      `${task.title} ${task.description} ${task.category_name ?? ''}`.toLocaleLowerCase();
    const taskDate = new Date(task.deadline_at);
    if (query && !haystack.includes(query.toLocaleLowerCase())) return false;
    if (status !== 'all' && task.status !== status) return false;
    if (priority !== 'all' && task.priority !== priority) return false;
    if (category !== 'all' && task.category_id !== Number(category)) return false;
    if (deadline === 'today' && localDateKey(taskDate) !== localDateKey(today)) return false;
    if (deadline === 'week' && !(taskDate >= today && taskDate < weekEnd)) return false;
    if (deadline === 'upcoming' && taskDate < addDays(today, 1)) return false;
    if (deadline === 'overdue' && !(taskDate < new Date() && task.status !== 'done')) return false;
    return true;
  });

  const heading =
    preset === 'completed'
      ? 'Tugas selesai'
      : preset === 'upcoming'
        ? 'Tugas mendatang'
        : preset === 'today'
          ? 'Tugas hari ini'
          : 'Semua tugas';
  return (
    <div className="page">
      <header className="page-heading">
        <div>
          <span className="section-kicker">Daftar kerja</span>
          <h1>{heading}</h1>
          <p>{filtered.length} tugas ditampilkan</p>
        </div>
        <button className="button button-primary desktop-only" onClick={onAdd}>
          <Icon name="plus" />
          Tambah tugas
        </button>
      </header>
      <section className="filter-bar" aria-label="Filter tugas">
        <label>
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as 'all' | Status)}>
            <option value="all">Semua</option>
            {Object.entries(statusLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Prioritas</span>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as 'all' | Priority)}
          >
            <option value="all">Semua</option>
            {Object.entries(priorityLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Kategori</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">Semua</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Deadline</span>
          <select value={deadline} onChange={(e) => setDeadline(e.target.value as typeof deadline)}>
            <option value="all">Semua</option>
            <option value="today">Hari ini</option>
            <option value="week">7 hari</option>
            <option value="upcoming">Mendatang</option>
            <option value="overdue">Terlambat</option>
          </select>
        </label>
      </section>
      {filtered.length ? (
        <div className="task-list task-list-page">
          {filtered.map((task) => (
            <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Tidak ada tugas yang cocok"
          body={
            query
              ? 'Coba kata kunci atau filter lain.'
              : 'Tambahkan tugas, lalu atur prioritas dan deadline-nya.'
          }
          action={
            !query ? (
              <button className="button button-secondary" onClick={onAdd}>
                <Icon name="plus" />
                Tambah tugas
              </button>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
