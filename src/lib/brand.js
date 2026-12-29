// Les deux logos de Road2Fit (dessinés par tools/make-neutral-icons.mjs), pour l'en-tête et les images à partager.
import { useEffect, useState } from 'react';

export const BRAND = { icon: './neutral/icon-192-e.png', name: './neutral/logo-2g.png' };
export const NAME_RATIO = 480 / 230; // logo du nom, halo compris

let ready = null; // images déjà chargées : { icon, name }
const load = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });

/** Images des logos pour un canvas, ou null tant qu'elles ne sont pas là (le dessin écrit alors « ROAD2FIT »). */
export function useBrand() {
  const [brand, setBrand] = useState(ready);
  useEffect(() => {
    if (brand) return undefined;
    let on = true;
    Promise.all([load(BRAND.icon), load(BRAND.name)]).then(([icon, name]) => { ready = { icon, name }; if (on) setBrand(ready); }, () => {});
    return () => { on = false; };
  }, [brand]);
  return brand;
}
