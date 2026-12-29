import { BodyPic } from '../ExoPic';

// Grand rond (4.93, G22C choisi par Gabin) : mannequin gris, muscles du jour allumés en néon, de face et de dos.
const MANNEQUIN = { skin: 's3', body: 'm', hair: 'short', hairColor: 'black', top: 'tank', topColor: 'black', bottom: 'shorts', bottomColor: 'graphite', shoeColor: 'white' };

/** Le mannequin (homme ou femme comme `look`) ; un nouvel objet à chaque appel. */
export const mannequin = look => { const woman = !!look && look.body === 'f'; return { ...MANNEQUIN, body: woman ? 'f' : 'm', hair: woman ? 'bun' : 'short' }; };

/** `own` : MON personnage (réglage « personnage sur l'accueil ») au lieu du mannequin. Toujours en noir et blanc :
 *  seuls les muscles sont en couleur, sinon une tenue de la couleur du néon les cache (4.93.1, Gabin). */
export function HeroBody({ main, second = [], own = false, look = null }) {
  const p = { main, second };
  const avatar = own ? null : mannequin(look);
  return (
    <span className="hero-body" data-testid="session-muscles">
      <BodyPic main={[]} avatar={avatar} className={`hero-grey h-full ${own ? 'hero-own' : ''}`} />
      <BodyPic {...p} avatar={avatar} className="lit-muscles only-muscles h-full" />
    </span>
  );
}

/** Une ligne, ou deux si c'est long (le micro et le « + » sont à droite). */
const nameRows = list => (list.join('   ').length > 25 ? [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))] : [list]);

/** Les noms, sous le rond : on sait en une seconde ce qu'on va travailler. */
export function HeroNames({ list }) {
  if (!list.length) return null;
  return (
    <p className="hero-names" data-testid="hero-names">
      {nameRows(list).map((row, r) => <span key={r} className="block">{row.map((n, i) => <span key={n}>{i > 0 && <i> · </i>}{n}</span>)}</span>)}
    </p>
  );
}
