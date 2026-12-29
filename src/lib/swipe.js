/** Glissé assez loin (ou assez vite) pour compter comme un geste ? */
export const isSwipe = (dx, ms) => Math.abs(dx) > 90 || (Math.abs(dx) > 35 && Math.abs(dx) / Math.max(1, ms) > 0.5);
