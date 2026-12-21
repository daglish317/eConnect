import { Share } from 'react-native';
import { Banner, Button, Card, Text } from '@/core/ui';
import { Identifiant } from '../models/Compte';
import { identifiantsEnCsv } from '../services/comptesRules';

/** Affiche une seule fois les mots de passe temporaires (jamais stockés par l'application). */
export function IdentifiantsCard({ items }: { items: Identifiant[] }) {
  if (items.length === 0) return null;
  return (
    <Card>
      <Text variant="subtitle">Mots de passe temporaires</Text>
      <Banner tone="warning" message="Ils ne seront plus affichés. Transmettez-les de façon sécurisée ; un changement sera demandé aux comptes coordonnateur et administrateur à la première connexion." />
      {items.slice(0, 5).map((i) => (
        <Text key={i.email} selectable>{i.email} : {i.motDePasseTemporaire}</Text>
      ))}
      {items.length > 5 ? <Text variant="caption" muted>… et {items.length - 5} autre(s) dans l'export.</Text> : null}
      <Button title="Partager / exporter (CSV)" variant="secondary" onPress={() => void Share.share({ message: identifiantsEnCsv(items), title: 'Identifiants SJI Connect' })} />
    </Card>
  );
}
