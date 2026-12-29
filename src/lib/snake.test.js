import { describe, expect, it } from 'vitest';
import { snakeRoad } from './snake';
import { cleanSummary, dayWord, friendPoster } from './friendPoster';
import { cardScores } from './playerCard';

describe('route du mois', () => {
  it('une étape par jour, une rangée sur deux repart en sens inverse, distance toujours croissante', () => {
    const r = snakeRoad(31);
    expect(r.pts).toHaveLength(31);
    expect(r.pts[6].x).toBeCloseTo(r.pts[7].x); // le virage : juste en dessous
    expect(r.pts[7].y).toBeGreaterThan(r.pts[6].y);
    r.pts.slice(1).forEach((p, i) => expect(p.len).toBeGreaterThan(r.pts[i].len));
    expect(r.total).toBe(r.pts[30].len);
    expect(r.H).toBeGreaterThan(r.pts[30].y);
  });
});

describe('affiche d’un ami', () => {
  const summary = { lastSession: { date: '2026-12-28', items: [{ name: 'Crunch', icon: 'a', text: '3 × 15 reps' }, { name: 'Squat (barre)', icon: 'b', text: '4 × 8 à 60 kg' }] }, exercises: [{ name: 'Crunch', muscle: 'Abdominaux' }, { name: 'Squat (barre)', muscle: 'Quadriceps' }] };
  it('titre et résultat d’après ce qui est déjà partagé ; jamais les abdos en vedette', () => {
    expect(friendPoster(summary, '2026-12-29')).toMatchObject({ when: 'hier', line: 'Squat · 4 × 8 à 60 kg', cardio: false });
  });
  it('profil vide, abîmé ou course seule', () => {
    expect(friendPoster(null, '2026-12-29')).toBeNull();
    expect(friendPoster({ lastSession: { date: '2026-12-28', items: [null] } }, '2026-12-29')).toBeNull();
    expect(friendPoster({ lastSession: { date: '2026-12-29', items: [{ name: 'Course', text: '5 km' }] }, exercises: [{ name: 'Course', muscle: 'Cardio' }] }, '2026-12-29')).toMatchObject({ title: 'Course', line: '5 km', when: 'aujourd’hui', cardio: true });
    expect(dayWord('2026-11-02', '2026-12-29')).toBe('2 novembre');
  });
});

describe('résumé écrit par un autre compte', () => {
  it('personnage d’un ami : choix connus seulement', () => {
    const a = cleanSummary({ avatar: { skin: 's6', top: '"><script>', topColor: 'url(x)', number: '<b>9', items: { head: 'zz', shoes: 'shoes_gold' } } }).avatar;
    expect(a).toMatchObject({ skin: 's6', top: 'tank', topColor: 'blue', items: { shoes: 'shoes_gold' } });
    expect(JSON.stringify(a)).not.toMatch(/[<>]|url|zz/);
  });

  it('n’importe quelle forme abîmée donne un profil lisible, jamais un plantage', () => {
    const bad = { toString: 1, valueOf: 1 };
    [null, 'x', 3, [], { name: bad, level: bad, rank: bad, lastSession: { date: bad, items: 'x' }, maxima: {}, exercises: [bad, null] }, { lastSession: { date: '2026-12-28', items: [{ name: bad, icon: {}, text: [] }] } }].forEach(raw => {
      const s = cleanSummary(raw);
      expect(typeof s.name).toBe('string');
      expect(s.level).toBeGreaterThan(0);
      expect(s.avatar.skin).toBe('s3');
      expect(() => friendPoster(s, '2026-12-29')).not.toThrow();
    });
  });
});

describe('ma carte', () => {
  it('sans aucune séance : pas de chiffre inventé, notes toujours entre 0 et 100', () => {
    const s = cardScores({ quests: [], coach: {}, weightHistory: [] }, '2026-12-29');
    expect(s.map(x => x.id)).toEqual(['force', 'regularity', 'endurance', 'balance']);
    s.forEach(x => { if (x.value !== null) { expect(x.value).toBeGreaterThanOrEqual(0); expect(x.value).toBeLessThanOrEqual(100); } });
  });
});
