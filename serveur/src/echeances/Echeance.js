// Echeance (B2) : une date limite importée du calendrier universitaire.
// `date` est un jour « AAAA-MM-JJ » (heure de Montréal), ou null si elle n'est pas publiée.

export class Echeance {
  constructor({ libelle, date = null, source = null }) {
    this.libelle = libelle;
    this.date = date;
    this.source = source;
  }

  estConnue() {
    return this.date !== null;
  }

  /** Vrai si l'échéance est connue et passée. Le jour même est encore permis. */
  estPassee(instant) {
    return this.estConnue() && jourMontreal(instant) > this.date;
  }

  versJSON() {
    return { libelle: this.libelle, date: this.date, source: this.source };
  }
}

const FORMAT_JOUR = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit',
});

/** Jour « AAAA-MM-JJ » à Montréal, quel que soit le fuseau du serveur (UTC dans Docker). */
export function jourMontreal(instant) {
  const p = Object.fromEntries(FORMAT_JOUR.formatToParts(instant).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
