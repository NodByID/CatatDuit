import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  CatatDuitState,
  DebtRecord,
  QuickShortcut,
  RecurringBill,
  SavingsGoal,
  Transaction,
  Wallet,
} from './types/finance';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function fetchUserCloudState(uid: string): Promise<Partial<CatatDuitState> | null> {
  const userDocRef = doc(db, 'users', uid);
  let profileSnap;
  try {
    profileSnap = await getDoc(userDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (!profileSnap.exists()) {
    return null;
  }

  const profileData = profileSnap.data();

  const loadSubcollection = async <T>(subName: string): Promise<T[]> => {
    const subPath = `users/${uid}/${subName}`;
    try {
      const q = query(collection(db, subPath), limit(300));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as T);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, subPath);
    }
  };

  const [wallets, transactions, shortcuts, goals, bills, debts] = await Promise.all([
    loadSubcollection<Wallet>('wallets'),
    loadSubcollection<Transaction>('transactions'),
    loadSubcollection<QuickShortcut>('shortcuts'),
    loadSubcollection<SavingsGoal>('goals'),
    loadSubcollection<RecurringBill>('bills'),
    loadSubcollection<DebtRecord>('debts'),
  ]);

  return {
    wallets: wallets.length > 0 ? wallets : undefined,
    transactions,
    shortcuts: shortcuts.length > 0 ? shortcuts : undefined,
    goals,
    bills,
    debts,
    settings: {
      monthlyLimit: Number(profileData.monthlyLimit ?? 3500000),
      privacyMode: Boolean(profileData.privacyMode ?? false),
      theme: profileData.theme === 'light' ? 'light' : 'dark',
      pinHash: null,
    },
  };
}

export async function pushUserCloudState(uid: string, state: CatatDuitState): Promise<void> {
  const userRef = doc(db, 'users', uid);
  let existingProfile;
  try {
    existingProfile = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const batch = writeBatch(db);
  const nowTs = serverTimestamp();

  if (!existingProfile.exists()) {
    batch.set(userRef, {
      ownerId: uid,
      monthlyLimit: state.settings.monthlyLimit,
      privacyMode: state.settings.privacyMode,
      theme: state.settings.theme,
      createdAt: nowTs,
      updatedAt: nowTs,
    });
  } else {
    batch.update(userRef, {
      monthlyLimit: state.settings.monthlyLimit,
      privacyMode: state.settings.privacyMode,
      theme: state.settings.theme,
      updatedAt: nowTs,
    });
  }

  const syncSub = async <T extends { id: string }>(
    subName: string,
    items: T[],
    serialize: (item: T) => Record<string, unknown>
  ) => {
    const subPath = `users/${uid}/${subName}`;
    let existingDocs;
    try {
      existingDocs = await getDocs(query(collection(db, subPath), limit(300)));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, subPath);
    }

    const existingMap = new Map(existingDocs.docs.map((d) => [d.id, d.data()]));
    const nextIds = new Set(items.map((i) => i.id));

    for (const oldDoc of existingDocs.docs) {
      if (!nextIds.has(oldDoc.id)) {
        batch.delete(doc(db, subPath, oldDoc.id));
      }
    }

    for (const item of items) {
      const ref = doc(db, subPath, item.id);
      const prev = existingMap.get(item.id);
      if (subName === 'debts' && prev && prev.settled === true) {
        continue;
      }
      const payload = serialize(item);
      if (!prev) {
        batch.set(ref, {
          ...payload,
          id: item.id,
          ownerId: uid,
          createdAt: nowTs,
          updatedAt: nowTs,
        });
      } else {
        batch.set(ref, {
          ...payload,
          id: item.id,
          ownerId: uid,
          createdAt: prev.createdAt,
          updatedAt: nowTs,
        });
      }
    }
  };

  await Promise.all([
    syncSub('wallets', state.wallets, (w) => ({
      name: w.name.slice(0, 40),
      icon: w.icon.slice(0, 16),
      color: w.color,
      initialBalance: w.initialBalance,
    })),
    syncSub('transactions', state.transactions.slice(0, 200), (t) => ({
      type: t.type,
      amount: t.amount,
      walletId: t.walletId,
      ...(t.toWalletId ? { toWalletId: t.toWalletId } : {}),
      category: t.category.slice(0, 48),
      note: (t.note || '').slice(0, 200),
      timestamp: t.timestamp,
    })),
    syncSub('shortcuts', state.shortcuts, (s) => ({
      label: s.label.slice(0, 40),
      icon: s.icon.slice(0, 16),
      type: s.type,
      amount: s.amount,
      walletId: s.walletId,
      category: s.category.slice(0, 48),
    })),
    syncSub('goals', state.goals, (g) => ({
      name: g.name.slice(0, 60),
      icon: g.icon.slice(0, 16),
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      ...(g.deadline ? { deadline: g.deadline } : {}),
    })),
    syncSub('bills', state.bills, (b) => ({
      name: b.name.slice(0, 60),
      amount: b.amount,
      dueDay: b.dueDay,
      walletId: b.walletId,
      category: b.category.slice(0, 48),
      ...(b.lastPaidMonth ? { lastPaidMonth: b.lastPaidMonth } : {}),
    })),
    syncSub('debts', state.debts, (d) => ({
      kind: d.kind,
      person: d.person.slice(0, 60),
      title: d.title.slice(0, 80),
      amount: d.amount,
      ...(d.dueDate ? { dueDate: d.dueDate } : {}),
      settled: d.settled,
      ...(d.walletId ? { walletId: d.walletId } : {}),
    })),
  ]);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function upsertSingleUserSettings(
  uid: string,
  settings: CatatDuitState['settings']
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        ownerId: uid,
        monthlyLimit: settings.monthlyLimit,
        privacyMode: settings.privacyMode,
        theme: settings.theme,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        userRef,
        {
          ownerId: uid,
          monthlyLimit: settings.monthlyLimit,
          privacyMode: settings.privacyMode,
          theme: settings.theme,
          createdAt: snap.data().createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function deleteCloudCollectionItem(
  uid: string,
  subName: string,
  itemId: string
): Promise<void> {
  const path = `users/${uid}/${subName}/${itemId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
