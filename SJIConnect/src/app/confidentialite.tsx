import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card, Screen, SectionTitle, Text } from '@/core/ui';
import { useTheme } from '@/core/theme/theme';

const sections = [
  {
    title: '1. Qui est responsable de vos données ?',
    paragraphs: [
      'SJIConnect est l’application de suivi académique de l’Institut Saint Jean Ingénieur. L’établissement qui crée et administre votre compte est responsable de l’utilisation de vos données dans le cadre de l’application.',
      'Pour toute question ou demande concernant vos données, contactez l’administration de l’établissement par ses canaux officiels, en indiquant l’adresse institutionnelle liée à votre compte.',
    ],
  },
  {
    title: '2. Quelles données sont utilisées ?',
    paragraphs: [
      'Données de compte : nom, adresse e-mail institutionnelle, rôle, état du compte et informations nécessaires à la connexion.',
      'Données académiques : pour les étudiants, matricule, programme, niveau, notes, évaluations, semestres et résultats publiés. Les données affichées dépendent de votre rôle et des informations saisies par l’établissement.',
      'Données de fonctionnement : préférences de notification, jeton technique de l’appareil Android si les notifications sont autorisées, ainsi que des traces d’actions nécessaires à la sécurité et à l’audit de l’application.',
      'Les coordonnateurs et administrateurs peuvent aussi traiter des fichiers d’import de notes ou de comptes dans le cadre de leurs missions. Les fichiers d’import sont réservés aux personnes autorisées.',
    ],
  },
  {
    title: '3. Pourquoi les utilisons-nous ?',
    paragraphs: [
      'Les données servent à créer et sécuriser les comptes, vérifier les adresses institutionnelles, présenter le parcours et les résultats, gérer les publications académiques, envoyer les notifications demandées et conserver une trace des opérations sensibles.',
      'L’application n’utilise pas les données académiques pour afficher de la publicité. Les mots de passe sont gérés par le service d’authentification et ne sont pas affichés aux administrateurs dans l’application.',
    ],
  },
  {
    title: '4. E-mails de création de compte',
    paragraphs: [
      'Lorsqu’un administrateur crée ou réinitialise un compte, l’adresse e-mail institutionnelle reçoit les identifiants temporaires par e-mail. Le message peut contenir un mot de passe temporaire, qui doit être remplacé à la première connexion. Ne transférez pas ce message et changez immédiatement ce mot de passe.',
      'L’envoi est effectué par Brevo pour le compte de l’établissement. Les informations nécessaires à l’envoi et les journaux techniques de livraison peuvent être traités par ce prestataire selon sa configuration et ses règles de conservation.',
    ],
  },
  {
    title: '5. Notifications sur l’appareil',
    paragraphs: [
      'Avec votre autorisation, l’application Android enregistre un jeton technique associé à votre compte afin d’acheminer les notifications, par exemple lors de la publication de résultats. Vous pouvez refuser l’autorisation ou désactiver les notifications dans les réglages de l’appareil et dans les préférences proposées par l’application.',
      'L’envoi utilise Firebase Cloud Messaging (Google). Le jeton est supprimé de l’association à votre compte lors de la déconnexion lorsque cette opération aboutit. Les notifications push dépendent aussi des réglages de votre appareil et du réseau.',
    ],
  },
  {
    title: '6. Services et destinataires',
    paragraphs: [
      'Les données sont accessibles aux personnels habilités selon leur rôle : les administrateurs gèrent les comptes et la configuration ; les coordonnateurs interviennent sur les données académiques nécessaires à leurs fonctions ; chaque étudiant consulte les informations liées à son propre compte.',
      'SJIConnect s’appuie sur Supabase pour l’authentification, la base de données et certains fichiers, sur Brevo pour les e-mails de compte et sur Firebase Cloud Messaging pour les notifications push. Ces prestataires reçoivent uniquement les données nécessaires à leurs services. Le traitement peut impliquer des infrastructures situées hors du pays de l’établissement, selon les services et leur configuration.',
    ],
  },
  {
    title: '7. Conservation et sécurité',
    paragraphs: [
      'Les informations de compte sont conservées pendant la durée nécessaire à la gestion du compte. Les résultats, documents académiques et journaux d’audit peuvent être conservés plus longtemps selon les obligations et règles d’archivage de l’établissement.',
      'L’application applique des contrôles d’accès par rôle et des protections techniques pour limiter l’accès aux données. Aucun service connecté ne peut garantir un risque nul ; gardez vos identifiants confidentiels et signalez rapidement toute utilisation suspecte à l’administration.',
    ],
  },
  {
    title: '8. Vos choix et vos demandes',
    paragraphs: [
      'Vous pouvez demander à l’établissement de consulter ou corriger les informations de votre compte, de désactiver votre compte ou de préciser les règles de conservation applicables à vos données. Certaines informations académiques ou traces peuvent devoir être conservées selon les règles de l’établissement.',
      'Vous pouvez gérer l’autorisation des notifications dans les réglages Android et votre préférence de réception dans l’application. La désactivation des notifications n’empêche pas la consultation des informations dans SJIConnect.',
    ],
  },
  {
    title: '9. Modifications de cette page',
    paragraphs: [
      'Cette information peut être mise à jour si les fonctionnalités, les prestataires ou les pratiques de traitement changent. La date de mise à jour figure ci-dessous ; les changements importants seront signalés par les moyens habituels de l’établissement.',
    ],
  },
];

export default function ConfidentialiteScreen() {
  const router = useRouter();
  const theme = useTheme();

  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retour"
        onPress={() => router.canGoBack() ? router.back() : router.replace('/login')}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Feather name="arrow-left" size={18} color={theme.primary} />
        <Text color={theme.primary} style={styles.backLabel}>Retour</Text>
      </Pressable>

      <View style={styles.heading}>
        <Text variant="title">Confidentialité</Text>
        <Text muted>Comment SJIConnect utilise et protège les informations liées à votre compte.</Text>
      </View>

      <Card style={styles.notice}>
        <SectionTitle>Information de confidentialité</SectionTitle>
        <Text>Cette page explique les données traitées dans SJIConnect, leurs usages et les choix à votre disposition. Elle concerne les étudiants, coordonnateurs et administrateurs.</Text>
        <Text variant="caption" muted>Mise à jour : 22 décembre 2026</Text>
      </Card>

      {sections.map((section) => (
        <Card key={section.title}>
          <Text variant="subtitle">{section.title}</Text>
          {section.paragraphs.map((paragraph) => <Text key={paragraph} style={styles.paragraph}>{paragraph}</Text>)}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, paddingVertical: 8 },
  backLabel: { fontWeight: '600' },
  pressed: { opacity: 0.65 },
  heading: { gap: 8 },
  notice: { borderColor: '#6D28D9' },
  paragraph: { lineHeight: 22, marginTop: 8 },
});
