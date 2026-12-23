// Tests unitaires des règles vérifiées avant un ajout : aucune entrée-sortie.

import { describe, it, expect } from 'vitest';
import { Cours } from '../../src/catalogue/Cours.js';
import { EtatDemande } from '../../src/demandes/Demande.js';
import { Etudiant } from '../../src/profils/Etudiant.js';
import { MoteurRegles } from '../../src/regles/MoteurRegles.js';
import { RegleChargeHebdo } from '../../src/regles/RegleChargeHebdo.js';
import { RegleDoublon } from '../../src/regles/RegleDoublon.js';
import { ReglePlafondCredits } from '../../src/regles/ReglePlafondCredits.js';
import { ReglePrealables } from '../../src/regles/ReglePrealables.js';
import { RegleSessionOfferte } from '../../src/regles/RegleSessionOfferte.js';
import { COURS, releveAvec } from '../outils/demandes.js';
import { CINQ_COURS, demande, planAvec } from '../outils/plans.js';

const VIDE = planAvec([]);
const etudiant = (sigles, profil) => new Etudiant({ matricule: 'JD-30', releve: sigles && releveAvec(sigles), profil });
const coursDe = (json) => Cours.depuisCopie({ jsonBrut: json });
const coursAvec = (requirements) => coursDe({ id: 'TST1000', name: 'Test', credits: 3, requirements });
const exige = (prerequisites, reste = {}) => coursAvec({ prerequisites, status: 'exact', unparsed: [], ...reste });
const IFT1015 = { type: 'course', id: 'IFT1015' };
const MANUEL = { type: 'manual', text: 'permission du professeur' };

describe('ReglePrealables', () => {
  it('T05 — sans arbre de Planifium, le texte officiel suffit à bloquer un préalable manquant', () => {
    // Arrange
    const cours = coursDe({ id: 'IFT2015', name: 'Structures de données', credits: 3, requirements: null, requirement_text: 'prerequisite_courses :  IFT1025 et IFT1065' });

    // Act
    const r = new ReglePrealables().evaluer(etudiant(['IFT1025']), planAvec([]), cours);

    // Assert
    expect(r).toMatchObject({ statut: 'NON_SATISFAIT', bloquant: true, message: 'Préalable manquant : IFT1065.' });
  });

  const regle = new ReglePrealables();

  it('T04 — préalable réussi : SATISFAIT', () => {
    // Arrange
    const personne = etudiant(['IFT1015']);

    // Act
    const r = regle.evaluer(personne, VIDE, coursDe(COURS.IFT1025));

    // Assert
    expect(r.statut).toBe('SATISFAIT');
    expect(r.bloquant).toBe(false);
  });

  it('T05 (cas A) — préalable manquant : bloquant, et le message nomme les choix possibles', () => {
    // Arrange
    const personne = etudiant(['MAT1978']);

    // Act
    const r = regle.evaluer(personne, VIDE, coursDe(COURS.IFT1025));

    // Assert
    expect(r).toMatchObject({ statut: 'NON_SATISFAIT', bloquant: true });
    expect(r.message).toBe('Préalable manquant : IFT1015 ou IFT1016.');
  });

  it('T05 (cas B) — arbre imbriqué : désigne la branche non satisfaite, puis SATISFAIT avec STT1700', () => {
    // Arrange
    const sans = etudiant(['IFT2125', 'MAT1600', 'MAT1720']);
    const avec = etudiant(['IFT2125', 'MAT1600', 'MAT1720', 'STT1700']);

    // Act
    const refus = regle.evaluer(sans, VIDE, coursDe(COURS.IFT3395));
    const accord = regle.evaluer(avec, VIDE, coursDe(COURS.IFT3395));

    // Assert
    expect(refus.message).toBe('Préalable manquant : MAT1978 ou STT1700.');
    expect(accord.statut).toBe('SATISFAIT');
  });

  it('T06 (cas A) — sans relevé : INCONNU, jamais un refus', () => {
    // Arrange
    const personne = etudiant(null);

    // Act
    const r = regle.evaluer(personne, VIDE, coursDe(COURS.IFT1025));

    // Assert
    expect(r).toMatchObject({ statut: 'INCONNU', bloquant: false });
    expect(r.message).toContain('Relevé non importé');
  });

  it('T06 (cas B) — condition manuelle : INCONNU, avec son texte', () => {
    // Arrange
    const cours = coursAvec({ prerequisites: MANUEL, status: 'manual', unparsed: [] });

    // Act
    const r = regle.evaluer(etudiant(['IFT1015']), VIDE, cours);

    // Assert
    expect(r.statut).toBe('INCONNU');
    expect(r.message).toContain('permission du professeur');
  });

  it('T06 (cas C) — « IFT1015 ou compétence équivalente » : INCONNU sans IFT1015, SATISFAIT avec', () => {
    // Arrange
    const cours = coursAvec({ prerequisites: { type: 'any', items: [IFT1015, MANUEL] }, status: 'partial', unparsed: [] });

    // Act
    const sans = regle.evaluer(etudiant([]), VIDE, cours);
    const avec = regle.evaluer(etudiant(['IFT1015']), VIDE, cours);

    // Assert
    expect(sans.statut).toBe('INCONNU');
    expect(avec.statut).toBe('SATISFAIT');
  });

  it('T06 (cas D) — moyenne minimale : INCONNU sans moyenne, sinon comparée au seuil', () => {
    // Arrange
    const cours = exige({ type: 'gpa', min: 3 });

    // Act
    const statuts = [null, 3, 2.9].map((gpa) => regle.evaluer(etudiant([], { gpa }), VIDE, cours).statut);

    // Assert
    expect(statuts).toEqual(['INCONNU', 'SATISFAIT', 'NON_SATISFAIT']);
  });

  it('un manque certain l’emporte sur une inconnue dans un « et »', () => {
    // Arrange
    const cours = exige({ type: 'all', items: [IFT1015, MANUEL] });

    // Act
    const r = regle.evaluer(etudiant([]), VIDE, cours);

    // Assert
    expect(r.message).toBe('Préalable manquant : IFT1015.');
  });

  it('crédits exigés, type nouveau ou texte non lu par Planifium : INCONNU', () => {
    // Arrange
    const cas = [
      exige({ type: 'credits', min: 30, scope: { prefixes: ['IFT'] } }),
      exige({ type: 'nouveau-type' }),
      exige(IFT1015, { unparsed: ['texte non lu'] }),
      coursAvec(undefined),
      coursAvec({ prerequisites: null, status: 'partial', unparsed: [] }),
    ];

    // Act
    const statuts = cas.map((c) => regle.evaluer(etudiant(['IFT1015']), VIDE, c).statut);

    // Assert
    expect(statuts).toEqual(Array(5).fill('INCONNU'));
  });

  it('condition propre à un programme : ignorée pour les autres programmes', () => {
    // Arrange
    const cours = exige({ type: 'when', condition: { type: 'program', ids: ['125710'] }, then: IFT1015 });

    // Act
    const statuts = ['117510', '125710', null].map((programId) => regle.evaluer(etudiant([], { programId }), VIDE, cours).statut);

    // Assert
    expect(statuts).toEqual(['SATISFAIT', 'NON_SATISFAIT', 'INCONNU']);
  });

  it('un cours concomitant peut être dans le plan de la session, un préalable non ; son absence avertit sans bloquer', () => {
    // Arrange
    const plan = planAvec(['IFT1015']);

    // Act
    const concomitant = regle.evaluer(etudiant([]), plan, exige(null, { concomitants: IFT1015 }));
    const prealable = regle.evaluer(etudiant([]), plan, exige(IFT1015));
    const absent = regle.evaluer(etudiant([]), VIDE, exige(null, { concomitants: IFT1015 }));

    // Assert
    expect(concomitant.statut).toBe('SATISFAIT');
    expect(prealable.statut).toBe('NON_SATISFAIT');
    expect(absent).toMatchObject({ statut: 'INCONNU', bloquant: false });
    expect(absent.message).toContain('à suivre dans la même session : IFT1015');
  });
});

describe('ReglePlafondCredits', () => {
  const regle = new ReglePlafondCredits();
  const STT1700 = coursDe({ ...COURS.STT1700 });

  it('T07 — exactement au plafond (15 + 3 = 18) : SATISFAIT', () => {
    // Arrange
    const plan = planAvec(['IFT2255', 'IFT2015', 'IFT2035', 'IFT3395', 'IFT1025']);

    // Act
    const r = regle.evaluer(etudiant([]), plan, STT1700);

    // Assert
    expect(r).toMatchObject({ statut: 'SATISFAIT', bloquant: false });
  });

  it('T08 — les demandes en attente comptent : 21 sur 18, bloquant', () => {
    // Arrange
    const plan = planAvec(['IFT2255', 'IFT2015', 'IFT2035', 'IFT3395', 'IFT2125']);
    plan.ajouter(demande('IFT1025', EtatDemande.EN_ATTENTE));

    // Act
    const r = regle.evaluer(etudiant([]), plan, STT1700);

    // Assert
    expect(r).toMatchObject({ statut: 'NON_SATISFAIT', bloquant: true });
    expect(r.message).toBe('21 crédits sur un plafond de 18 (dont 3 en attente).');
  });

  it('une demande retirée ou refusée ne compte pas ; des crédits absents donnent INCONNU', () => {
    // Arrange
    const plan = planAvec(CINQ_COURS);
    plan.ajouter(demande('IFT1025', EtatDemande.REFUSEE));

    // Act
    const sansRefusee = regle.evaluer(etudiant([]), plan, coursDe(COURS.IFT1025));
    const sansCredits = regle.evaluer(etudiant([]), plan, coursDe({ id: 'X', name: 'X' }));

    // Assert
    expect(sansRefusee.statut).toBe('SATISFAIT');
    expect(sansCredits.statut).toBe('INCONNU');
  });
});

describe('RegleChargeHebdo, RegleDoublon, RegleSessionOfferte', () => {
  it('la charge avertit au-delà de la disponibilité, sans bloquer (limite exacte permise)', () => {
    // Arrange : 9 h dans le plan + 9 h pour le cours = 18 h
    const plan = planAvec(['IFT2255']);
    const regle = new RegleChargeHebdo();

    // Act
    const [egal, trop, sansProfil] = [{ disponibilite: 18 }, { disponibilite: 17 }, null]
      .map((profil) => regle.evaluer(etudiant([], profil), plan, coursDe(COURS.STT1700)));

    // Assert
    expect(egal.statut).toBe('SATISFAIT');
    expect(trop).toMatchObject({ statut: 'NON_SATISFAIT', bloquant: false });
    expect(sansProfil.statut).toBe('INCONNU');
  });

  it('un doublon actif bloque ; un cours retiré peut être redemandé ; un cours réussi avertit', () => {
    // Arrange
    const regle = new RegleDoublon();
    const retire = planAvec([]);
    retire.ajouter(demande('STT1700', EtatDemande.RETIREE));

    // Act
    const actif = regle.evaluer(etudiant([]), planAvec(['STT1700']), coursDe(COURS.STT1700));
    const redemande = regle.evaluer(etudiant([]), retire, coursDe(COURS.STT1700));
    const reussi = regle.evaluer(etudiant(['STT1700']), VIDE, coursDe(COURS.STT1700));

    // Assert
    expect(actif.bloquant).toBe(true);
    expect(redemande.statut).toBe('SATISFAIT');
    expect(reussi).toMatchObject({ statut: 'NON_SATISFAIT', bloquant: false });
  });

  it('cours pas habituellement offert à la session : à vérifier, jamais refusé', () => {
    // Arrange
    const regle = new RegleSessionOfferte();

    // Act
    const automne = regle.evaluer(etudiant([]), planAvec([], 'A26'), coursDe(COURS.IFT3395));
    const hiver = regle.evaluer(etudiant([]), planAvec([], 'H27'), coursDe(COURS.IFT3395));

    // Assert
    expect(automne.statut).toBe('SATISFAIT');
    expect(hiver).toMatchObject({ statut: 'INCONNU', bloquant: false });
  });
});

describe('MoteurRegles', () => {
  it('donne un résultat par règle et bloque dès qu’une seule règle est bloquante', () => {
    // Arrange
    const moteur = new MoteurRegles();

    // Act
    const refus = moteur.evaluerAjout(etudiant([]), VIDE, coursDe(COURS.IFT1025));
    const accord = moteur.evaluerAjout(etudiant(['IFT1015']), VIDE, coursDe(COURS.IFT1025));

    // Assert
    expect(refus).toHaveLength(5);
    expect(moteur.estBloquant(refus)).toBe(true);
    expect(moteur.estBloquant(accord)).toBe(false);
  });
});
