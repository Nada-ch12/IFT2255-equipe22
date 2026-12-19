import { useState } from 'react';

const CLE = 'etudiantId';

/** Identifiant de la personne étudiante, gardé dans le navigateur (confort d'affichage seulement). */
export function useEtudiantId() {
  const [etudiantId, setEtudiantId] = useState(() => {
    try {
      return localStorage.getItem(CLE) ?? 'E30';
    } catch {
      return 'E30';
    }
  });

  function changer(valeur) {
    setEtudiantId(valeur);
    try {
      localStorage.setItem(CLE, valeur);
    } catch {
      /* stockage indisponible : sans conséquence */
    }
  }
  return [etudiantId, changer];
}
