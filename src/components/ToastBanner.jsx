import { BottomCard } from './BottomCard';

export function ToastBanner({ dismissToast, toast, waiting = 0 }) {
  return (
    <BottomCard key={toast.id} rank={2} autoMs={4500} onClose={dismissToast} more={waiting} testId="toast"
      icon={<span className={toast.badge === '🏅' ? 'inline-block animate-bounce' : ''}>{toast.badge}</span>}
      title={<><span>{toast.title}</span>{toast.xpGain > 0 && <span className="msg-xp ml-2 whitespace-nowrap">+{toast.xpGain} EXP</span>}</>}>
      {toast.subtitle && <p className="text-xs text-slate-300 mt-0.5 line-clamp-3">{toast.subtitle}</p>}
    </BottomCard>
  );
}
