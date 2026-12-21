import { useEffect, useState } from 'react';
import { Banner, Button, FormSheet, Segmented, Text, TextField } from '@/core/ui';
import { TypeEvaluation } from '@/core/types/enums';
import { Note, NoteCorrection, TYPE_EVALUATION_LABELS } from '../models/Note';

export function NoteEditSheet({ note, error, busy, onSave, onClose }: {
  note: Note | null; error: string | null; busy: boolean; onSave: (c: NoteCorrection) => void; onClose: () => void;
}) {
  const [valeur, setValeur] = useState('');
  const [libelle, setLibelle] = useState('');
  const [type, setType] = useState<TypeEvaluation>('EXAMEN');
  useEffect(() => {
    if (note) { setValeur(String(note.valeur).replace('.', ',')); setLibelle(note.libelleEvaluation); setType(note.typeEvaluation); }
  }, [note]);

  return (
    <FormSheet visible={!!note} title="Corriger la note" onClose={onClose}>
      {note ? <Text muted>{note.matricule} · {note.etudiantNom} · {note.matiereCode}</Text> : null}
      {note?.statut === 'VALIDEE' ? (
        <Banner tone="warning" message="Cette note est validée : après correction elle repassera en vérification et devra être revalidée." />
      ) : null}
      <TextField label="Note (0 à 20)" keyboardType="decimal-pad" value={valeur} onChangeText={setValeur} />
      <TextField label="Libellé de l'évaluation" autoCapitalize="sentences" value={libelle} onChangeText={setLibelle} />
      <Segmented
        options={(Object.keys(TYPE_EVALUATION_LABELS) as TypeEvaluation[]).map((v) => ({ value: v, label: TYPE_EVALUATION_LABELS[v] }))}
        value={type} onChange={setType}
      />
      {error ? <Banner tone="danger" message={error} /> : null}
      <Button title="Enregistrer la correction" loading={busy} onPress={() => onSave({ valeur, libelleEvaluation: libelle, typeEvaluation: type })} />
      <Button title="Annuler" variant="ghost" onPress={onClose} />
    </FormSheet>
  );
}
