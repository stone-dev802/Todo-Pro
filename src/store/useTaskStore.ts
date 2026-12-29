import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Category, CategoryFilter, FilterType, Priority, Task } from '../types';
import { CATEGORIES, PRIORITIES } from '../theme';
import {
  cancelTaskReminder,
  reconcileTaskReminders,
  scheduleTaskReminder,
} from '../services/notificationService';
import {
  deleteFirebaseTask,
  pullFirebaseTasks,
  pushFirebaseTasks,
} from '../services/firebaseSync';
import { isFirebaseConfigured } from '../services/firebaseClient';
import { newId, normalizeTask, now } from '../utils/tasks';

const DARK_KEY = '@todo_pro_dark';
const LOCAL_USER = 'local';

function tasksKey(uid: string | null) {
  return `@todo_pro_tasks_${uid ?? LOCAL_USER}`;
}

function deletedKey(uid: string | null) {
  return `@todo_pro_deleted_${uid ?? LOCAL_USER}`;
}

async function saveTasks(uid: string | null, tasks: Task[]) {
  await AsyncStorage.setItem(tasksKey(uid), JSON.stringify(tasks));
}

async function loadDeletedIds(uid: string | null): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(deletedKey(uid));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === 'string')
      : [];
  } catch {
    return [];
  }
}

async function saveDeletedIds(uid: string | null, ids: string[]) {
  await AsyncStorage.setItem(deletedKey(uid), JSON.stringify(Array.from(new Set(ids))));
}

/** Serializes task mutations so rapid taps cannot overwrite each other. */
let mutationChain: Promise<unknown> = Promise.resolve();
function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const run = mutationChain.then(operation, operation);
  mutationChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/** Serializes sync + reminder reconciliation without blocking local mutations. */
let syncChain: Promise<unknown> = Promise.resolve();
function serializeSync<T>(operation: () => Promise<T>): Promise<T> {
  const run = syncChain.then(operation, operation);
  syncChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/** Serializes read-modify-write cycles on the pending-deletions list. */
let queueChain: Promise<unknown> = Promise.resolve();
function serializeQueue<T>(operation: () => Promise<T>): Promise<T> {
  const run = queueChain.then(operation, operation);
  queueChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/** Keeps remote pushes in mutation order so a stale push cannot win a race. */
let pushChain: Promise<unknown> = Promise.resolve();
function serializePush(operation: () => Promise<ReturnType<typeof pushFirebaseTasks> extends Promise<infer R> ? R : never>) {
  const run = pushChain.then(operation, operation);
  pushChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export type AddTaskInput = {
  title: string;
  description: string;
  priority: Priority;
  category: Category;
  dueDate: string;
  dueAt?: string;
  reminderAt?: string;
  alarmSoundKey?: string;
  alarmSoundName?: string;
};

interface TaskStore {
  tasks: Task[];
  filter: FilterType;
  categoryFilter: CategoryFilter;
  searchQuery: string;
  darkMode: boolean;
  isLoaded: boolean;
  syncStatus: string;
  syncEnabled: boolean;
  syncOnline: boolean;
  uid: string | null;
  userEmail: string | null;

  setSession: (uid: string | null, email: string | null) => Promise<void>;
  loadData: () => Promise<void>;
  addTask: (input: AddTaskInput) => Promise<void>;
  updateTask: (id: string, updates: Partial<AddTaskInput>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  syncNow: () => Promise<void>;
  reconcileReminders: () => Promise<void>;
  setFilter: (f: FilterType) => void;
  setCategoryFilter: (f: CategoryFilter) => void;
  setSearchQuery: (q: string) => void;
  toggleDarkMode: () => Promise<void>;

  filteredTasks: () => Task[];
  counts: () => { all: number; active: number; done: number };
  categoryCounts: () => Record<CategoryFilter, number>;
}

async function withReminder(
  task: Task,
  options: { requestPermission?: boolean } = {},
): Promise<Task> {
  await cancelTaskReminder(task.alarmNotificationIds || task.notificationId);
  const ids = await scheduleTaskReminder(task, options);
  return { ...task, notificationId: ids?.[0], alarmNotificationIds: ids };
}

export const useTaskStore = create<TaskStore>((set, get) => {
  async function persistAndSync(tasks: Task[]) {
    const uid = get().uid;
    await saveTasks(uid, tasks);

    if (!isFirebaseConfigured() || !uid) {
      set({
        syncEnabled: isFirebaseConfigured(),
        syncOnline: false,
        syncStatus: isFirebaseConfigured() ? 'Connecte-toi pour synchroniser' : 'Mode local',
      });
      return;
    }

    void serializePush(() => pushFirebaseTasks(uid, tasks))
      .then(push => set({ syncEnabled: push.enabled, syncOnline: push.online, syncStatus: push.message }))
      .catch(() => set({ syncOnline: false, syncStatus: 'Sync indisponible' }));
  }

  async function queueDeletion(uid: string, taskId: string) {
    await serializeQueue(async () => {
      const pending = await loadDeletedIds(uid);
      if (!pending.includes(taskId)) {
        await saveDeletedIds(uid, [...pending, taskId]);
      }
    });
  }

  async function unqueueDeletion(uid: string, taskId: string) {
    await serializeQueue(async () => {
      const pending = await loadDeletedIds(uid);
      await saveDeletedIds(uid, pending.filter(id => id !== taskId));
    });
  }

  async function syncInternal() {
    if (!isFirebaseConfigured()) {
      set({ syncEnabled: false, syncOnline: false, syncStatus: 'Mode local' });
      return;
    }

    const uid = get().uid;
    if (!uid) {
      set({ syncEnabled: true, syncOnline: false, syncStatus: 'Connecte-toi pour synchroniser' });
      return;
    }

    set({ syncStatus: 'Synchronisation...' });

    const pending = await serializeQueue(() => loadDeletedIds(uid));
    const succeeded: string[] = [];
    for (const id of pending) {
      const result = await deleteFirebaseTask(uid, id);
      if (result.online) succeeded.push(id);
    }
    if (succeeded.length > 0) {
      await serializeQueue(async () => {
        const current = await loadDeletedIds(uid);
        await saveDeletedIds(uid, current.filter(id => !succeeded.includes(id)));
      });
    }
    const stillPending = pending.filter(id => !succeeded.includes(id));

    const pull = await pullFirebaseTasks(uid, get().tasks, stillPending);
    if (!pull.online || !pull.tasks) {
      set({ syncEnabled: pull.enabled, syncOnline: pull.online, syncStatus: pull.message });
      return;
    }

    // Notification ids are device-specific: cancel the ones attached to the
    // local state before replacing it, otherwise stale alarms stay scheduled.
    await Promise.all(
      get().tasks.map(task =>
        cancelTaskReminder(task.alarmNotificationIds || task.notificationId),
      ),
    );

    const remoteTasks = pull.tasks;
    set({ tasks: remoteTasks });
    await saveTasks(uid, remoteTasks);

    const push = await serializePush(() => pushFirebaseTasks(uid, remoteTasks));
    set({ syncEnabled: push.enabled, syncOnline: push.online, syncStatus: push.message });
  }

  async function reconcileInternal() {
    const tasks = get().tasks;
    const reconciled = await reconcileTaskReminders(tasks);
    if (reconciled === tasks) return;

    set({ tasks: reconciled });
    await saveTasks(get().uid, reconciled);
  }

  return {
    tasks: [],
    filter: 'all',
    categoryFilter: 'all',
    searchQuery: '',
    darkMode: true,
    isLoaded: false,
    syncStatus: isFirebaseConfigured() ? 'Connexion...' : 'Mode local',
    syncEnabled: isFirebaseConfigured(),
    syncOnline: false,
    uid: null,
    userEmail: null,

    setSession: async (uid, email) => {
      await Promise.all(
        get().tasks.map(task =>
          cancelTaskReminder(task.alarmNotificationIds || task.notificationId),
        ),
      );

      const firebase = isFirebaseConfigured();

      set({
        uid,
        userEmail: email,
        tasks: [],
        isLoaded: false,
        filter: 'all',
        categoryFilter: 'all',
        searchQuery: '',
        syncEnabled: firebase,
        syncOnline: false,
        syncStatus: firebase ? (uid ? 'Connexion...' : 'Non connecté') : 'Mode local',
      });

      if (firebase && !uid) {
        set({ isLoaded: true });
        return;
      }

      await get().loadData();
    },

    loadData: async () => {
      const uid = get().uid;

      try {
        const [rawTasks, rawDark] = await Promise.all([
          AsyncStorage.getItem(tasksKey(uid)),
          AsyncStorage.getItem(DARK_KEY),
        ]);

        let darkMode = get().darkMode;
        if (rawDark) {
          try {
            darkMode = JSON.parse(rawDark) === true;
          } catch {
            // Keep the current theme when the preference is corrupted.
          }
        }

        let localTasks: Task[] = [];
        if (rawTasks) {
          try {
            const parsed = JSON.parse(rawTasks);
            if (Array.isArray(parsed)) {
              localTasks = parsed.map(item => normalizeTask(item, { keepDeviceFields: true }));
            }
          } catch {
            // Keep a copy of the corrupted payload instead of silently losing it.
            await AsyncStorage.setItem(`${tasksKey(uid)}_corrupt_${Date.now()}`, rawTasks);
          }
        }

        set({ tasks: localTasks, darkMode, isLoaded: true });
      } catch {
        set({ tasks: [], isLoaded: true, syncStatus: 'Stockage local indisponible' });
      }

      void get().syncNow();
    },

    addTask: input =>
      serialize(async () => {
        const createdAt = now();
        const task = await withReminder({
          ...input,
          id: newId(),
          completed: false,
          createdAt,
          updatedAt: createdAt,
        });

        const tasks = [task, ...get().tasks];
        set({ tasks });
        await persistAndSync(tasks);
      }),

    updateTask: (id, updates) =>
      serialize(async () => {
        const previous = get().tasks.find(task => task.id === id);
        if (!previous) return;

        const merged: Task = { ...previous, ...updates, id: previous.id, updatedAt: now() };
        const reminderChanged =
          merged.reminderAt !== previous.reminderAt ||
          merged.completed !== previous.completed ||
          merged.alarmSoundKey !== previous.alarmSoundKey ||
          merged.title !== previous.title ||
          merged.description !== previous.description;

        const next = reminderChanged ? await withReminder(merged) : merged;
        const tasks = get().tasks.map(task => (task.id === id ? next : task));
        set({ tasks });
        await persistAndSync(tasks);
      }),

    deleteTask: id =>
      serialize(async () => {
        const task = get().tasks.find(item => item.id === id);
        if (!task) return;

        await cancelTaskReminder(task.alarmNotificationIds || task.notificationId);

        const tasks = get().tasks.filter(item => item.id !== id);
        set({ tasks });

        const uid = get().uid;
        if (!isFirebaseConfigured() || !uid) {
          await saveTasks(uid, tasks);
          set({
            syncEnabled: isFirebaseConfigured(),
            syncOnline: false,
            syncStatus: isFirebaseConfigured() ? 'Connecte-toi pour synchroniser' : 'Mode local',
          });
          return;
        }

        await queueDeletion(uid, id);
        await saveTasks(uid, tasks);

        void deleteFirebaseTask(uid, id)
          .then(async result => {
            if (result.online) {
              await unqueueDeletion(uid, id);
            }
            set({ syncEnabled: result.enabled, syncOnline: result.online, syncStatus: result.message });
          })
          .catch(() => set({ syncOnline: false, syncStatus: 'Sync indisponible' }));
      }),

    toggleTask: id =>
      serialize(async () => {
        const task = get().tasks.find(item => item.id === id);
        if (!task) return;

        const completed = !task.completed;
        let next: Task;

        if (completed) {
          await cancelTaskReminder(task.alarmNotificationIds || task.notificationId);
          next = {
            ...task,
            completed,
            notificationId: undefined,
            alarmNotificationIds: undefined,
            updatedAt: now(),
          };
        } else {
          const future = !!task.reminderAt && new Date(task.reminderAt).getTime() > Date.now();
          next = future
            ? await withReminder({ ...task, completed, updatedAt: now() })
            : {
                ...task,
                completed,
                notificationId: undefined,
                alarmNotificationIds: undefined,
                updatedAt: now(),
              };
        }

        const tasks = get().tasks.map(item => (item.id === id ? next : item));
        set({ tasks });
        await persistAndSync(tasks);
      }),

    syncNow: () =>
      serializeSync(async () => {
        try {
          await syncInternal();
          await reconcileInternal();
        } catch (error) {
          console.warn('Synchronisation impossible', error);
          set({ syncOnline: false, syncStatus: 'Sync indisponible' });
        }
      }),

    reconcileReminders: () => serializeSync(reconcileInternal),

    setFilter: filter => set({ filter }),
    setCategoryFilter: categoryFilter => set({ categoryFilter }),
    setSearchQuery: searchQuery => set({ searchQuery }),

    toggleDarkMode: async () => {
      const darkMode = !get().darkMode;
      set({ darkMode });
      await AsyncStorage.setItem(DARK_KEY, JSON.stringify(darkMode));
    },

    filteredTasks: () => {
      const { tasks, filter, categoryFilter, searchQuery } = get();
      let list = tasks;

      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        list = list.filter(task => {
          const categoryLabel =
            CATEGORIES.find(category => category.id === task.category)?.label ?? '';
          const priorityLabel =
            PRIORITIES.find(priority => priority.id === task.priority)?.label ?? '';

          return [
            task.title,
            task.description,
            task.dueDate,
            categoryLabel,
            priorityLabel,
          ].some(value => value.toLowerCase().includes(query));
        });
      }

      if (filter === 'active') list = list.filter(task => !task.completed);
      if (filter === 'done') list = list.filter(task => task.completed);
      if (categoryFilter !== 'all') {
        list = list.filter(task => task.category === categoryFilter);
      }

      return list;
    },

    counts: () => {
      const { tasks } = get();
      return {
        all: tasks.length,
        active: tasks.filter(task => !task.completed).length,
        done: tasks.filter(task => task.completed).length,
      };
    },

    categoryCounts: () => {
      const counts: Record<CategoryFilter, number> = {
        all: 0,
        personal: 0,
        work: 0,
        shopping: 0,
        health: 0,
        other: 0,
      };

      const tasks = get().tasks;
      tasks.forEach(task => {
        if (typeof counts[task.category] === 'number') {
          counts[task.category] += 1;
        }
      });
      counts.all = tasks.length;

      return counts;
    },
  };
});
