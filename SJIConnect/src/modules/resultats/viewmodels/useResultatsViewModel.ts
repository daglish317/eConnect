import { useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { SemestreResultats } from '../models/Resultats';
import { useResultats } from './ResultatsProvider';

/** UC-E-11 → E-14 : sélection d'une année puis d'un semestre, liste des UE. */
export function useResultatsViewModel() {
  const base = useResultats();
  const { semestreId: semestreParam } = useLocalSearchParams<{ semestreId?: string }>();
  const snapshotSemestres = base.charges?.snapshot.semestres;
  const semestres = useMemo(() => snapshotSemestres ?? [], [snapshotSemestres]);
  const [anneeChoisie, setAnnee] = useState<string | undefined>();
  const [semestreChoisi, setSemestre] = useState<string | undefined>();

  const demande = semestreParam ? semestres.find((s) => s.semestreId === semestreParam) : undefined;
  const anneeId = anneeChoisie ?? demande?.anneeId ?? semestres.find((s) => s.estEnCours)?.anneeId ?? semestres[0]?.anneeId;
  const annees = useMemo(() => {
    const map = new Map<string, string>();
    semestres.forEach((s) => map.set(s.anneeId, s.anneeLibelle));
    return [...map].map(([id, libelle]) => ({ id, libelle }));
  }, [semestres]);
  const semestresAnnee = semestres.filter((s) => s.anneeId === anneeId);
  const courant: SemestreResultats | undefined =
    semestres.find((s) => s.semestreId === (semestreChoisi ?? (anneeChoisie ? undefined : demande?.semestreId))) ?? semestresAnnee[0];

  return {
    ...base, annees, anneeId, setAnnee: (id: string) => { setAnnee(id); setSemestre(undefined); },
    semestresAnnee, semestre: courant, setSemestre,
    /** Période demandée (depuis une notification) mais indisponible : retirée ou non publiée. */
    periodeIndisponible: Boolean(semestreParam) && !demande && !base.loading && !!base.charges,
  };
}
