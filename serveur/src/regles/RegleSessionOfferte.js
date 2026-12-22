// RegleSessionOfferte : le cours est-il habituellement offert à cette session ?
// Planifium donne une habitude, pas une garantie (un cours marqué « pas offert l'hiver »
// peut avoir un horaire d'hiver) : un « non » devient donc INCONNU, jamais un refus.

import { RegleProgramme } from './RegleProgramme.js';
import { StatutVerification } from './ResultatRegle.js';

const TRIMESTRES = { A: ['autumn', "à l'automne"], H: ['winter', "à l'hiver"], E: ['summer', "à l'été"] };

export class RegleSessionOfferte extends RegleProgramme {
  constructor() {
    super('Session');
  }

  evaluer(etudiant, plan, activite) {
    if (activite.getType() !== 'COURS') return this.resultat(StatutVerification.SATISFAIT, 'Offre proposée pour cette session.');
    const [cle, texte] = TRIMESTRES[plan.session[0]];
    return activite.sessionsOffertes?.[cle] === true
      ? this.resultat(StatutVerification.SATISFAIT, `Habituellement offert ${texte}.`)
      : this.resultat(StatutVerification.INCONNU, `Planifium n'indique pas que ce cours est habituellement offert ${texte} : à vérifier.`);
  }
}
