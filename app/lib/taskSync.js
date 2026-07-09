import { useEffect } from 'react';

export const TASK_SYNC_KEY = 'task-sync-refresh';

export function broadcastTaskRefresh() {
  if (typeof window === 'undefined') return;

  const message = {
    type: 'refresh-tasks',
    timestamp: Date.now(),
  };

  try {
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel('task-sync');
      channel.postMessage(message);
      channel.close();
    }
  } catch (error) {
    console.warn('BroadcastChannel unavailable:', error);
  }

  try {
    localStorage.setItem(TASK_SYNC_KEY, String(message.timestamp));
  } catch (error) {
    console.warn('localStorage unavailable:', error);
  }
}

export function useTaskSync(onRefresh) {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof onRefresh !== 'function') return undefined;

    const handleMessage = (event) => {
      if (event?.data?.type === 'refresh-tasks') {
        onRefresh();
      }
    };

    let channel;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('task-sync');
      channel.addEventListener('message', handleMessage);
    }

    const handleStorage = (event) => {
      if (event.key === TASK_SYNC_KEY) {
        onRefresh();
      }
    };

    window.addEventListener('storage', handleStorage);

    return () => {
      if (channel) {
        channel.removeEventListener('message', handleMessage);
        channel.close();
      }
      window.removeEventListener('storage', handleStorage);
    };
  }, [onRefresh]);
}
