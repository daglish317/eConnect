import { useLocalSearchParams } from 'expo-router';
import { useResultats } from './ResultatsProvider';

export function useUeDetailViewModel() {
  const { programmationId } = useLocalSearchParams<{ programmationId: string }>();
  const { charges, loading } = useResultats();
  for (const s of charges?.snapshot.semestres ?? []) {
    const ue = s.ues.find((u) => u.programmationId === programmationId);
    if (ue) return { ue, semestre: s, loading };
  }
  return { ue: undefined, semestre: undefined, loading };
}
