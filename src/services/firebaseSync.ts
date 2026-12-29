import { Task } from '../types';
import { mergeTasks, normalizeTask } from '../utils/tasks';
import { getFirebaseDb, isFirebaseConfigured } from './firebaseClient';

declare const require: (moduleName: string) => any;

export type SyncResult = {
  enabled: boolean;
  online: boolean;
  message: string;
  tasks?: Task[];
};

function offline(message = 'Hors ligne — sync en attente'): SyncResult {
  return { enabled: true, online: false, message };
}

function disabled(message = 'Sync non configurée'): SyncResult {
  return { enabled: false, online: false, message };
}

function userPath(uid: string, ...segments: string[]): string[] {
  return ['users', uid, ...segments];
}

function toRemoteTask(task: Task) {
  const { notificationId, alarmNotificationIds, ...remote } = task;
  // JSON round-trip drops undefined values, which Firestore rejects.
  return JSON.parse(JSON.stringify(remote));
}

function isDeleted(
  task: Task,
  tombstones: Map<string, number>,
  pendingDeletes: string[],
): boolean {
  if (pendingDeletes.includes(task.id)) return true;

  const deletedAt = tombstones.get(task.id);
  if (deletedAt == null) return false;

  return new Date(task.updatedAt || 0).getTime() <= deletedAt;
}

export async function pullFirebaseTasks(
  uid: string | null,
  localTasks: Task[],
  pendingDeletes: string[] = [],
): Promise<SyncResult> {
  if (!isFirebaseConfigured()) return disabled();
  if (!uid) return { enabled: true, online: false, message: 'Connecte-toi pour synchroniser' };

  try {
    const { collection, getDocs } = require('firebase/firestore');
    const db = getFirebaseDb();

    const [tasksSnapshot, tombstonesSnapshot] = await Promise.all([
      getDocs(collection(db, ...userPath(uid, 'tasks'))),
      getDocs(collection(db, ...userPath(uid, 'tombstones'))),
    ]);

    const tombstones = new Map<string, number>();
    tombstonesSnapshot.docs.forEach((item: any) => {
      tombstones.set(item.id, Number(item.data()?.deletedAt) || 0);
    });

    const remote: Task[] = (tasksSnapshot.docs as any[]).map(item =>
      normalizeTask({ ...item.data(), id: item.id }),
    );
    const local = localTasks.map(task => normalizeTask(task, { keepDeviceFields: true }));

    const tasks = mergeTasks(
      local.filter(task => !isDeleted(task, tombstones, pendingDeletes)),
      remote.filter(task => !isDeleted(task, tombstones, pendingDeletes)),
    );

    return { enabled: true, online: true, message: 'Synchronisé', tasks };
  } catch (error) {
    console.warn('Pull Firestore impossible', error);
    return offline();
  }
}

export async function pushFirebaseTasks(uid: string | null, tasks: Task[]): Promise<SyncResult> {
  if (!isFirebaseConfigured()) return disabled();
  if (!uid) return { enabled: true, online: false, message: 'Connecte-toi pour synchroniser' };

  try {
    const { doc, writeBatch } = require('firebase/firestore');
    const db = getFirebaseDb();
    const chunkSize = 450;

    for (let index = 0; index < tasks.length; index += chunkSize) {
      const batch = writeBatch(db);
      tasks.slice(index, index + chunkSize).forEach(task => {
        batch.set(doc(db, ...userPath(uid, 'tasks', task.id)), toRemoteTask(task));
      });
      await batch.commit();
    }

    return { enabled: true, online: true, message: 'Synchronisé' };
  } catch (error) {
    console.warn('Push Firestore impossible', error);
    return offline();
  }
}

export async function deleteFirebaseTask(uid: string | null, taskId: string): Promise<SyncResult> {
  if (!isFirebaseConfigured()) return disabled();
  if (!uid) return { enabled: true, online: false, message: 'Connecte-toi pour synchroniser' };

  try {
    const { doc, writeBatch } = require('firebase/firestore');
    const db = getFirebaseDb();
    const batch = writeBatch(db);

    batch.delete(doc(db, ...userPath(uid, 'tasks', taskId)));
    batch.set(doc(db, ...userPath(uid, 'tombstones', taskId)), { deletedAt: Date.now() });
    await batch.commit();

    return { enabled: true, online: true, message: 'Synchronisé' };
  } catch (error) {
    console.warn('Suppression Firestore impossible', error);
    return offline();
  }
}
