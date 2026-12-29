/** Partage une image : menu de partage du téléphone, sinon téléchargement. Rend le message à afficher ('' = rien à dire). */
export async function shareImage(blob, name) {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return ''; } catch (e) { if (e && e.name === 'AbortError') return ''; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'Image enregistrée dans tes téléchargements.';
}
