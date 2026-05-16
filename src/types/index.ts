export type Priority = 'high' | 'medium' | 'low';
export type Category = 'personal' | 'work' | 'shopping' | 'health' | 'other';
export type FilterType = 'all' | 'active' | 'done';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  category: Category;
  dueDate: string;
  completed: boolean;
  createdAt: string;
}
