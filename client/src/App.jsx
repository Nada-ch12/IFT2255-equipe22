import { useEffect, useState } from 'react';
import { appelerApi } from './api.js';
import ChercherCours from './ecrans/ChercherCours.jsx';
import ImporterReleve from './ecrans/ImporterReleve.jsx';
import RetirerCours from './ecrans/RetirerCours.jsx';
import SuggererCours from './ecrans/SuggererCours.jsx';

// Écrans déjà faits : id du cas -> composant. Ajoutez le vôtre ici.
const ECRANS = { chercher: ChercherCours, importer: ImporterReleve, retirer: RetirerCours, suggerer: SuggererCours };

// Les six cas d'utilisation de la phase 3. Chaque responsable remplace
// « à venir » par son écran (un composant dans src/ecrans/).
const CAS = [
  { id: 'chercher', titre: 'Chercher un cours et voir son détail', impose: true },
  { id: 'ajouter', titre: 'Ajouter un cours à une session (avec validation)', impose: true },
  { id: 'importer', titre: 'Importer un relevé de notes' },
  { id: 'retirer', titre: "Retirer un cours d'une session" },
  { id: 'postuler', titre: 'Postuler à une offre' },
  { id: 'suggerer', titre: 'Suggérer des cours selon le profil' },
];

function EtatPlanifium() {
  const [etat, setEtat] = useState('verification');

  useEffect(() => {
    appelerApi('/planifium/etat')
      .then((r) => setEtat(r.disponible ? 'disponible' : 'indisponible'))
      .catch(() => setEtat('indisponible'));
  }, []);

  const textes = {
    verification: 'Vérification de Planifium…',
    disponible: 'Planifium répond : données à jour.',
    indisponible: 'Planifium ne répond pas : les dernières copies enregistrées sont utilisées.',
  };
  return <p className={`etat etat-${etat}`} role="status">{textes[etat]}</p>;
}

export default function App() {
  const [casActif, setCasActif] = useState(CAS[0].id);
  const cas = CAS.find((c) => c.id === casActif);
  const Ecran = ECRANS[casActif];

  return (
    <div className="page">
      <header>
        <h1>Cheminement</h1>
        <p className="sous-titre">Planifier ses études — IFT2255, équipe 22</p>
        <EtatPlanifium />
      </header>

      <nav aria-label="Cas d'utilisation">
        {CAS.map((c) => (
          <button key={c.id} className={c.id === casActif ? 'actif' : ''} onClick={() => setCasActif(c.id)}>
            {c.titre}
          </button>
        ))}
      </nav>

      <main>
        <h2>{cas.titre}</h2>
        {Ecran ? <Ecran /> : <p className="a-venir">Écran à venir.</p>}
      </main>
    </div>
  );
}
