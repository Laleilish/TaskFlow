import { useState, type DragEvent, type PointerEvent } from 'react';
import type { Schedule } from '../types';
import { scheduleDays } from '../lib/format';
import { Icon } from '../components/Icon';

export function SchedulePage({
  schedules,
  onEdit,
  onMove,
  onAdd,
  movingId,
}: {
  schedules: Schedule[];
  onEdit: (schedule: Schedule) => void;
  onMove: (schedule: Schedule, dayOfWeek: number) => void;
  onAdd: () => void;
  movingId: number | null;
}) {
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverDay, setDragOverDay] = useState<number | null>(null);

  function scheduleForId(id: number): Schedule | undefined {
    return schedules.find((schedule) => schedule.id === id);
  }

  function finishPointerDrag(event: PointerEvent<HTMLButtonElement>, schedule: Schedule) {
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>('[data-schedule-day]');
    const dayOfWeek = Number(target?.dataset.scheduleDay);
    event.currentTarget.releasePointerCapture(event.pointerId);
    setDraggedId(null);
    setDragOverDay(null);
    if (dayOfWeek >= 1 && dayOfWeek <= 7 && dayOfWeek !== schedule.day_of_week)
      onMove(schedule, dayOfWeek);
  }

  function beginNativeDrag(event: DragEvent<HTMLElement>, schedule: Schedule) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(schedule.id));
    setDraggedId(schedule.id);
  }

  return (
    <div className="page schedule-page">
      <header className="page-heading schedule-heading">
        <div>
          <span className="section-kicker">Rutinitas mingguan</span>
          <h1>Jadwal</h1>
          <p>Atur kuliah, kerja, dan kegiatan rutin tanpa mencampurnya dengan tugas.</p>
        </div>
        <button className="button button-primary" onClick={onAdd}>
          <Icon name="plus" />
          Tambah jadwal
        </button>
      </header>
      <div className="schedule-board-note">
        <span>Seninâ€“Minggu</span>
        <p>Geser papan ke samping untuk melihat hari lain. Pindahkan kartu dengan ikon titik.</p>
      </div>
      <div className="week-board-scroll" aria-label="Papan jadwal mingguan">
        <div className={`week-board ${draggedId !== null ? 'is-dragging' : ''}`}>
          {scheduleDays.map((day) => {
            const daySchedules = schedules.filter((schedule) => schedule.day_of_week === day.value);
            return (
              <section
                className={`day-list ${dragOverDay === day.value ? 'is-drag-over' : ''}`}
                key={day.value}
                data-schedule-day={day.value}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'move';
                  setDragOverDay(day.value);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null))
                    setDragOverDay(null);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const id = Number(event.dataTransfer.getData('text/plain'));
                  const schedule = scheduleForId(id);
                  setDraggedId(null);
                  setDragOverDay(null);
                  if (schedule && day.value !== schedule.day_of_week) onMove(schedule, day.value);
                }}
              >
                <header className="day-list-header">
                  <div>
                    <span>{day.label}</span>
                  </div>
                  <i>{daySchedules.length}</i>
                </header>
                <div className="day-cards">
                  {daySchedules.length ? (
                    daySchedules.map((schedule) => (
                      <article
                        key={schedule.id}
                        className={`schedule-card ${draggedId === schedule.id ? 'is-dragged' : ''} ${movingId === schedule.id ? 'is-saving' : ''}`}
                        draggable
                        onDragStart={(event) => beginNativeDrag(event, schedule)}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverDay(null);
                        }}
                      >
                        <div className="schedule-card-top">
                          <span className="schedule-time">
                            <Icon name="clock" size={13} />
                            {schedule.start_time}
                            {schedule.end_time ? `â€“${schedule.end_time}` : ''}
                          </span>
                          <button
                            className="drag-handle"
                            aria-label={`Geser ${schedule.title} ke hari lain`}
                            onPointerDown={(event) => {
                              event.preventDefault();
                              event.currentTarget.setPointerCapture(event.pointerId);
                              setDraggedId(schedule.id);
                            }}
                            onPointerMove={(event) => {
                              if (draggedId !== schedule.id) return;
                              const target = document
                                .elementFromPoint(event.clientX, event.clientY)
                                ?.closest<HTMLElement>('[data-schedule-day]');
                              const nextDay = Number(target?.dataset.scheduleDay);
                              setDragOverDay(nextDay >= 1 && nextDay <= 7 ? nextDay : null);
                            }}
                            onPointerUp={(event) => finishPointerDrag(event, schedule)}
                            onPointerCancel={() => {
                              setDraggedId(null);
                              setDragOverDay(null);
                            }}
                          >
                            <Icon name="grip" size={18} />
                          </button>
                        </div>
                        <button
                          className="schedule-card-main"
                          onClick={() => onEdit(schedule)}
                          aria-label={`Edit ${schedule.title}`}
                        >
                          <strong>{schedule.title}</strong>
                          <span>{schedule.description.trim() || 'Belum ada deskripsi'}</span>
                        </button>
                      </article>
                    ))
                  ) : (
                    <p className="day-empty">Belum ada kegiatan</p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      {!schedules.length ? (
        <div className="schedule-empty">
          <p>Jadwal mingguanmu masih kosong.</p>
          <button className="text-button" onClick={onAdd}>
            <Icon name="plus" size={14} />
            Tambah kegiatan pertama
          </button>
        </div>
      ) : null}
      <p className="schedule-hint" aria-live="polite">
        {movingId !== null
          ? 'Menyimpan perpindahan jadwalâ€¦'
          : 'Jadwal ini berulang setiap minggu dan terpisah dari tugas serta kalender.'}
      </p>
    </div>
  );
}
