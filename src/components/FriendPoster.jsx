import { Art } from './Art';
import { BodyPic, ExoPic } from './ExoPic';
import { cleanText } from '../edition';

/** Dernière séance d'un ami en affiche, avec SON personnage (debout s'il n'y a pas de geste à montrer : cardio, pas de séance) ; « Bravo » en dessous (absent si le serveur ne le gère pas). */
export function FriendPoster({ id, name, rank, poster, summary, bravo, onOpen, onBravo }) {
  const s = summary;
  const body = <span aria-hidden="true"><BodyPic main={[]} side="front" avatar={s.avatar} className="friend-body" /></span>;
  return (
    <div className="poster friend-poster" data-empty={poster ? undefined : 'true'}>
      {poster && !poster.cardio ? <ExoPic name={poster.name} avatar={s.avatar} className="poster-pic" fallback={body} /> : body}
      <button type="button" onClick={onOpen} data-testid={`friend-${id}`} className="absolute inset-0 z-[2] w-full text-left"><span className="poster-text">
        <span className="text-xs font-black uppercase tracking-wide text-slate-200 truncate">{name}{poster ? ` · ${poster.when}` : ''}</span>
        <span className="disp text-[1.75rem] leading-none text-white mt-1 friend-title">{poster ? cleanText(poster.title) : 'Pas encore de séance'}</span>
        {poster && <span className="text-xs font-bold text-slate-300 mt-1 truncate">{cleanText(poster.line)}</span>}
        <span className="text-[11px] text-slate-400 truncate mt-0.5">{rank && <span data-testid="friend-rank" className="c-neon font-bold">{rank}</span>}{rank ? ' · ' : ''}Niv. {s.level || 1}{s.gameBest > 0 && <span data-testid="friend-row-game" title="Record au jeu du repos"> · <Art name="gamepad" />{s.gameBest}</span>}</span>
      </span></button>
      {poster && bravo && (
        <button type="button" onClick={onBravo} aria-pressed={bravo.mine} data-testid={`bravo-${id}`} className="bravo" data-on={bravo.mine || undefined}><Art name="muscle" size={18} bare />Bravo{bravo.total > 0 ? ` ${bravo.total}` : ''}</button>
      )}
    </div>
  );
}
