import { useState } from 'react';
import { Art } from '../Art';
import { BottomCard, CardButton } from '../BottomCard';
import { getTodayISODate } from '../../lib/dates';
import { usePhotos } from '../../lib/photos';
import { isStartEntry } from '../../lib/quests';

// Rappel : séance faite aujourd'hui mais pas de photo
export function PhotoReminder({ gameState, onGo }) {
  const photos = usePhotos();
  const today = getTodayISODate();
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem('rondoufit_photo_snooze') === today; } catch (e) { return false; } });
  const done = (gameState.quests || []).some(q => (q.history || []).some(h => h.date === today && !isStartEntry(h)));
  if (hidden || !done || photos.some(p => p.date === today)) return null;
  return (
    <BottomCard rank={6} z={60} testId="photo-reminder" icon={<Art name="camera" size={30} bare />} title="Séance faite !" closeLabel="Plus tard"
      onClose={() => { try { localStorage.setItem('rondoufit_photo_snooze', today); } catch (e) { /* rien */ } setHidden(true); }}
      action={<CardButton onClick={onGo} aria-label="Ouvrir mes souvenirs">Photo</CardButton>}>
      <p className="text-xs text-slate-300 mt-0.5">Une photo souvenir ?</p>
    </BottomCard>
  );
}
