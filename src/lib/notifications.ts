import { collection, addDoc, query, where, onSnapshot, orderBy, limit, updateDoc, doc, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { AppNotification } from '../types';

export const createNotification = async (notification: Omit<AppNotification, 'id' | 'read'>) => {
  try {
    const docRef = await addDoc(collection(db, 'notifications'), {
      timestamp: new Date().toISOString(),
      ...notification,
      read: false
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'notifications');
  }
};

export const markNotificationAsRead = async (id: string) => {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
};

export const markAllNotificationsAsRead = async (userId: string, uncontrolledNotifications: AppNotification[]) => {
  try {
    const batch = writeBatch(db);
    uncontrolledNotifications
      .filter(n => !n.read)
      .forEach(n => {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
};
