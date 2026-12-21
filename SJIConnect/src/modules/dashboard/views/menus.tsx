import { ConnectionBanner, MenuList, Screen, Text } from '@/core/ui';
import { useProfil } from '@/modules/auth/viewmodels/SessionProvider';

export function CoordonnateurAccueil() {
  const profil = useProfil();
  return (
    <Screen>
      <ConnectionBanner />
      <Text variant="title">Bonjour {profil.nom.split(' ')[0]}</Text>
      <MenuList entries={[
        { title: 'Importer des notes', description: 'Fichier CSV / Excel → brouillon, vérification, validation.', href: '/import-notes' },
        { title: 'Publications', description: 'Publier, retirer et republier les résultats d\'un semestre.', href: '/publications' },
        { title: 'Référentiel académique', description: 'Années, semestres, matières et programmations.', href: '/referentiel' },
        { title: 'Historiques', description: 'Importations, modifications de notes et publications.', href: '/historique-coordonnateur' },
      ]} />
    </Screen>
  );
}

export function ReferentielMenu() {
  return (
    <Screen>
      <MenuList entries={[
        { title: 'Années académiques', description: 'Créer et modifier les années.', href: '/annees' },
        { title: 'Semestres', description: 'S1 / S2, dates et semestre en cours.', href: '/semestres' },
        { title: 'Matières / UE', description: 'Code, intitulé et crédits.', href: '/matieres' },
        { title: 'Programmations', description: 'Programmer ou retirer une matière dans un semestre.', href: '/programmations' },
      ]} />
    </Screen>
  );
}

export function AdminAccueil() {
  const profil = useProfil();
  return (
    <Screen>
      <ConnectionBanner />
      <Text variant="title">Bonjour {profil.nom.split(' ')[0]}</Text>
      <MenuList entries={[
        { title: 'Comptes', description: 'Consulter, créer, activer/désactiver, réinitialiser.', href: '/comptes' },
        { title: 'Importer des comptes', description: 'Étudiants et coordonnateurs (CSV / Excel).', href: '/import-comptes' },
        { title: 'Configuration', description: 'Domaine institutionnel et consultation hors ligne.', href: '/configuration' },
        { title: 'Journal d\'audit', description: 'Opérations importantes, en lecture seule.', href: '/audit' },
      ]} />
    </Screen>
  );
}
