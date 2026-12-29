export type Priority = 'high' | 'medium' | 'low';
export type Category = 'personal' | 'work' | 'shopping' | 'health' | 'other';
export type FilterType = 'all' | 'active' | 'done';
export type CategoryFilter = Category | 'all';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  category: Category;
  dueDate: string;
  dueAt?: string;
  reminderAt?: string;
  alarmSoundName?: string;
  alarmSoundKey?: string;
  notificationId?: string;
  alarmNotificationIds?: string[];
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}
