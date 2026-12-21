import { useRouter } from 'expo-router';
import { Card, Row, Text } from './primitives';

export type MenuEntry = { title: string; description: string; href: string };

/** Liste de raccourcis (écrans d'accueil des espaces coordonnateur et administrateur). */
export function MenuList({ entries }: { entries: MenuEntry[] }) {
  const router = useRouter();
  return (
    <>
      {entries.map((e) => (
        <Card key={e.href} onPress={() => router.push(e.href as never)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="subtitle">{e.title}</Text>
            <Text variant="subtitle" muted>›</Text>
          </Row>
          <Text muted>{e.description}</Text>
        </Card>
      ))}
    </>
  );
}
