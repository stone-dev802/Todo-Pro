import { Category, Priority, Task } from '../types';

const PRIORITIES: Priority[] = ['high', 'medium', 'low'];
const CATEGORIES: Category[] = ['personal', 'work', 'shopping', 'health', 'other'];

export function now(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function normalizeTask(
  raw: any,
  options: { keepDeviceFields?: boolean } = {},
): Task {
  const keepDeviceFields = options.keepDeviceFields ?? false;
  const createdAt = asString(raw?.createdAt) ?? now();
  const updatedAt = asString(raw?.updatedAt) ?? createdAt;

  return {
    id: asString(raw?.id) ?? '',
    title: asString(raw?.title) ?? '',
    description: typeof raw?.description === 'string' ? raw.description : '',
    priority: PRIORITIES.includes(raw?.priority) ? (raw.priority as Priority) : 'medium',
    category: CATEGORIES.includes(raw?.category) ? (raw.category as Category) : 'other',
    dueDate: typeof raw?.dueDate === 'string' ? raw.dueDate : '',
    dueAt: asString(raw?.dueAt) ?? asString(raw?.reminderAt),
    reminderAt: asString(raw?.reminderAt),
    alarmSoundKey: asString(raw?.alarmSoundKey),
    alarmSoundName: asString(raw?.alarmSoundName),
    notificationId: keepDeviceFields ? asString(raw?.notificationId) : undefined,
    alarmNotificationIds: keepDeviceFields && Array.isArray(raw?.alarmNotificationIds)
      ? raw.alarmNotificationIds.filter((value: unknown): value is string => typeof value === 'string')
      : undefined,
    completed: raw?.completed === true,
    createdAt,
    updatedAt,
  };
}

export function mergeTasks(local: Task[], remote: Task[]): Task[] {
  const byId = new Map<string, Task>();

  [...remote, ...local].forEach(task => {
    const previous = byId.get(task.id);
    if (!previous) {
      byId.set(task.id, task);
      return;
    }

    const localWins =
      new Date(task.updatedAt || 0).getTime() >= new Date(previous.updatedAt || 0).getTime();
    byId.set(task.id, localWins ? task : previous);
  });

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
  );
}
