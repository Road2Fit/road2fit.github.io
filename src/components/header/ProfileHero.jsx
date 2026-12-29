import { BodyPic } from '../ExoPic';

/** Le personnage en grand, debout devant son cercle de néon. */
export function ProfileHero({ locked = false }) {
  return (
    <div className="profile-hero" data-testid="profile-hero">
      <i className="ph-ring" aria-hidden="true" />
      <BodyPic main={[]} side="front" className="ph-body" />
      {locked && <span className="ph-lock" aria-hidden="true">🔒</span>}
    </div>
  );
}
