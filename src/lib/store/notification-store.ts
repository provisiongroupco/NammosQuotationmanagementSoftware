import { Notification, Role } from '@/types';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'nammos_notifications';

export function getNotifications(): Notification[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

function saveNotifications(notifications: Notification[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
}

export function addNotification(
  title: string,
  message: string,
  targetRole: Role,
  quotationId: string,
  quotationRef: string
): Notification {
  const notification: Notification = {
    id: uuidv4(),
    title,
    message,
    targetRole,
    quotationId,
    quotationRef,
    read: false,
    createdAt: new Date().toISOString(),
  };
  const notifications = getNotifications();
  notifications.unshift(notification);
  saveNotifications(notifications);
  return notification;
}

export function markAsRead(id: string) {
  const notifications = getNotifications();
  const idx = notifications.findIndex((n) => n.id === id);
  if (idx !== -1) {
    notifications[idx].read = true;
    saveNotifications(notifications);
  }
}

export function markAllAsRead(role: Role) {
  const notifications = getNotifications();
  notifications.forEach((n) => {
    if (n.targetRole === role) n.read = true;
  });
  saveNotifications(notifications);
}

export function getUnreadCount(role: Role): number {
  return getNotifications().filter((n) => n.targetRole === role && !n.read).length;
}

export function getNotificationsForRole(role: Role): Notification[] {
  return getNotifications().filter((n) => n.targetRole === role);
}
