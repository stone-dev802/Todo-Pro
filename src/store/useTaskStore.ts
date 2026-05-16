import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Task, FilterType, Priority, Category } from '../types';

const TASKS_KEY = '@todo_pro_tasks';
const DARK_KEY  = '@todo_pro_dark';

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function defaultTasks(): Task[] {
  return [
    {
      id: uid(),
      title: 'Apprendre React Native',
      description: 'Étudier la navigation, les hooks et Zustand',
      priority: 'high',
      category: 'work',
      dueDate: "Aujourd'hui",
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: uid(),
      title: 'Faire du sport',
      description: '30 min de cardio + étirements',
      priority: 'medium',
      category: 'health',
      dueDate: 'Demain',
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: uid(),
      title: 'Faire les courses',
      description: 'Pain, légumes, fruits, eau',
      priority: 'low',
      category: 'shopping',
      dueDate: 'Ce weekend',
      completed: true,
      createdAt: new Date().toISOString(),
    },
  ];
}

export type AddTaskInput = {
  title: string;
  description: string;
  priority: Priority;
  category: Category;
  dueDate: string;
};

interface TaskStore {
  tasks: Task[];
  filter: FilterType;
  searchQuery: string;
  darkMode: boolean;
  isLoaded: boolean;

  loadData: () => Promise<void>;
  addTask: (input: AddTaskInput) => Promise<void>;
  updateTask: (id: string, updates: Partial<AddTaskInput>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  setFilter: (f: FilterType) => void;
  setSearchQuery: (q: string) => void;
  toggleDarkMode: () => Promise<void>;

  filteredTasks: () => Task[];
  counts: () => { all: number; active: number; done: number };
}

async function saveTasks(tasks: Task[]) {
  await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  filter: 'all',
  searchQuery: '',
  darkMode: false,
  isLoaded: false,

  loadData: async () => {
    try {
      const [tj, dj] = await Promise.all([
        AsyncStorage.getItem(TASKS_KEY),
        AsyncStorage.getItem(DARK_KEY),
      ]);
      set({
        tasks:    tj ? JSON.parse(tj) : defaultTasks(),
        darkMode: dj ? JSON.parse(dj) : false,
        isLoaded: true,
      });
    } catch {
      set({ tasks: defaultTasks(), isLoaded: true });
    }
  },

  addTask: async (input) => {
    const task: Task = {
      ...input,
      id: uid(),
      completed: false,
      createdAt: new Date().toISOString(),
    };
    const tasks = [task, ...get().tasks];
    set({ tasks });
    await saveTasks(tasks);
  },

  updateTask: async (id, updates) => {
    const tasks = get().tasks.map(t => (t.id === id ? { ...t, ...updates } : t));
    set({ tasks });
    await saveTasks(tasks);
  },

  deleteTask: async (id) => {
    const tasks = get().tasks.filter(t => t.id !== id);
    set({ tasks });
    await saveTasks(tasks);
  },

  toggleTask: async (id) => {
    const tasks = get().tasks.map(t =>
      t.id === id ? { ...t, completed: !t.completed } : t,
    );
    set({ tasks });
    await saveTasks(tasks);
  },

  setFilter: (filter) => set({ filter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  toggleDarkMode: async () => {
    const darkMode = !get().darkMode;
    set({ darkMode });
    await AsyncStorage.setItem(DARK_KEY, JSON.stringify(darkMode));
  },

  filteredTasks: () => {
    const { tasks, filter, searchQuery } = get();
    let list = tasks;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        t =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q),
      );
    }

    if (filter === 'active') list = list.filter(t => !t.completed);
    if (filter === 'done')   list = list.filter(t => t.completed);

    return list;
  },

  counts: () => {
    const { tasks } = get();
    return {
      all:    tasks.length,
      active: tasks.filter(t => !t.completed).length,
      done:   tasks.filter(t => t.completed).length,
    };
  },
}));
