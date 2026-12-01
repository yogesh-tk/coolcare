import { useCallback, useEffect, useState } from 'react';
import { notificationService } from '../services/domainServices';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';

export const useNotifications = (enabled = true) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await notificationService.list();
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Ignore transient polling errors
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    fetchNotifications();
    const token = localStorage.getItem('cc_token');
    const apiBase = import.meta.env.VITE_API_URL || '/api';
    const socketUrl = import.meta.env.VITE_SOCKET_URL || apiBase.replace(/\/api\/?$/, '');
    const socket = io(socketUrl, { auth: { token }, transports: ['websocket', 'polling'] });
    socket.on('notification:new', (notification) => {
      setNotifications((prev) => [notification, ...prev.filter((n) => n._id !== notification._id)]);
      if (!notification.isRead) {
        setUnreadCount((prev) => prev + 1);
        toast.info(`${notification.title}: ${notification.message}`, { toastId: notification._id, autoClose: 5000 });
      }
    });
    socket.on('connect', fetchNotifications);
    const timer = setInterval(fetchNotifications, 60000);
    return () => { clearInterval(timer); socket.disconnect(); };
  }, [fetchNotifications, enabled]);

  const markRead = async (id) => {
    await notificationService.markRead(id);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const markAllRead = async () => {
    await notificationService.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return { notifications, unreadCount, refreshNotifications: fetchNotifications, markRead, markAllRead };
};
