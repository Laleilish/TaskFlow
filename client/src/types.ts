import { api, type ApiResponse } from './api';

export type Workspace = ApiResponse<typeof api, 'getWorkspace'>;

export type Task = Workspace['tasks'][number];

export type Schedule = Workspace['schedules'][number];

export type Category = Workspace['categories'][number];

export type Page = 'dashboard' | 'tasks' | 'schedule' | 'calendar' | 'settings';

export type TaskPreset = 'all' | 'today' | 'upcoming' | 'completed';

export type Priority = 'high' | 'medium' | 'low';

export type Status = 'todo' | 'in_progress' | 'done';

export type IconName =
  | 'home'
  | 'list'
  | 'calendar'
  | 'board'
  | 'grip'
  | 'settings'
  | 'plus'
  | 'search'
  | 'check'
  | 'clock'
  | 'more'
  | 'edit'
  | 'trash'
  | 'arrow'
  | 'image'
  | 'close'
  | 'logout';
