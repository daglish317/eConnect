import { Redirect, type Href } from 'expo-router';
import { useSession } from '@/modules/auth/viewmodels/SessionProvider';

/** Point d'entrée : redirige vers l'espace correspondant au rôle (ou vers la connexion). */
export default function Index() {
  const { session } = useSession();
  if (session.status !== 'authenticated') return <Redirect href="/login" />;
  if (session.profil.doitChangerMotDePasse) return <Redirect href="/changer-mot-de-passe" />;
  switch (session.profil.role) {
    case 'ETUDIANT': return <Redirect href={'/accueil' as Href} />;
    case 'COORDONNATEUR': return <Redirect href={'/coordonnateur' as Href} />;
    default: return <Redirect href={'/administration' as Href} />;
  }
}
