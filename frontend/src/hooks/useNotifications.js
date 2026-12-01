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

      // Supports both nested and direct API responses
      const data = res.data?.data || res.data || {};

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error('Notification fetch error:', error);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    fetchNotifications();

    const token = localStorage.getItem('cc_token');

    if (!token) {
      console.error('Socket: Login token not found');
      return;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL;

    if (!socketUrl) {
      console.error('VITE_SOCKET_URL is missing in frontend .env');
      return;
    }

    console.log('Connecting Socket.IO:', socketUrl);

    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true
    });

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      fetchNotifications();
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection failed:', error.message);
    });

    socket.on('notification:new', (notification) => {
      console.log('New notification:', notification);

      setNotifications((prev) => [
        notification,
        ...prev.filter((n) => n._id !== notification._id)
      ]);

      if (!notification.isRead) {
        setUnreadCount((prev) => prev + 1);

        toast.info(
          `${notification.title}: ${notification.message}`,
          { toastId: notification._id, autoClose: 5000 }
        );
      }
    });

    const timer = setInterval(fetchNotifications, 60000);

    return () => {
      clearInterval(timer);
      socket.disconnect();
    };
  }, [enabled, fetchNotifications]);

  const markRead = async (id) => {
    await notificationService.markRead(id);

    setNotifications((prev) =>
      prev.map((n) =>
        n._id === id ? { ...n, isRead: true } : n
      )
    );

    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const markAllRead = async () => {
    await notificationService.markAllRead();

    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true }))
    );

    setUnreadCount(0);
  };

  return {
    notifications,
    unreadCount,
    refreshNotifications: fetchNotifications,
    markRead,
    markAllRead
  };
};
