import { BottomCard, CardButton } from './BottomCard';

// en premier dans la pile : « Annuler » n'est possible que quelques secondes
export function UndoBar({ handleUndo, undoInfo, onClose }) {
  return (
    <BottomCard key={undoInfo.id} rank={1} onClose={onClose} testId="undo-card" tone="warn" title={undoInfo.label}
      action={<CardButton onClick={handleUndo}>Annuler</CardButton>} />
  );
}
