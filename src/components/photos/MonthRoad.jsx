import { useMemo } from 'react';
import { Art } from '../Art';
import { snakeRoad } from '../../lib/snake';

const W = 336;
/** Le mois est une route : un jour par étape, les séances en grand, allumée jusqu'à aujourd'hui. Une photo prend la place du logo. */
export function MonthRoad({ days, today, kinds, byDay, onOpen }) {
  const road = useMemo(() => snakeRoad(days.length, { W }), [days.length]);
  const upTo = days.filter(d => d <= today).length;
  const lit = upTo ? road.pts[upTo - 1].len : 0;
  return (
    <div className="month-road" style={{ aspectRatio: `${W} / ${road.H}` }} data-testid="photo-grid">
      <svg viewBox={`0 0 ${W} ${road.H}`} aria-hidden="true">
        <path d={road.d} className="road-base" />
        <path d={road.d} className="road-dash" />
        {upTo > 1 && <path d={road.d} className="road-lit" strokeDasharray={`${lit} 99999`} />}
      </svg>
      {days.map((date, i) => {
        const p = road.pts[i];
        const list = byDay[date] || [];
        const kind = kinds[date];
        const n = Number(date.slice(8));
        const what = [kind && 'séance', list.length && `${list.length} photo${list.length > 1 ? 's' : ''}`].filter(Boolean).join(', ');
        return (
          <button key={date} type="button" onClick={() => onOpen(date)} data-day={date} data-done={kind ? 'true' : undefined} data-today={date === today ? 'true' : undefined}
            aria-label={`${n}${what ? ` : ${what}` : ''}`} className="month-stop" style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / road.H) * 100}%` }}>
            {list[0] ? <img src={list[0].img} alt="" /> : kind ? <span className="month-dot"><Art name={kind} size={20} bare /></span> : <span className="month-day">{n}</span>}
            {(list[0] || kind) && <small>{n}</small>}
            {list.length > 1 && <i>{list.length}</i>}
          </button>
        );
      })}
    </div>
  );
}
