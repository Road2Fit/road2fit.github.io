import { useState } from 'react';

// Messages courts : un seul affiché, les suivants attendent leur tour. La fermeture automatique est dans la carte
// (BottomCard), qui ne compte le temps que lorsqu'elle est vraiment visible.
export function useToast() {
  const [queue, setQueue] = useState([]);
  const triggerToast = (title, subtitle, xpGain = 0, badge = '🎵') => {
    const t = { title, subtitle, xpGain, badge, id: Date.now() + Math.random() };
    setQueue(q => [...q, t]);
  };
  const dismissToast = () => setQueue(q => q.slice(1));
  return { toast: queue[0] || null, triggerToast, dismissToast, toastsWaiting: Math.max(0, queue.length - 1) };
}
