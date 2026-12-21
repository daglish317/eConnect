import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockAsyncStorage, mockSupabaseClient } from './helpers';

const store = mockAsyncStorage();
mockSupabaseClient();

beforeEach(() => store.clear());

/* ------------------------------------------------------------------ Authentification (UC-E-01 à E-03) */
describe('AuthService.login', () => {
  const profil = { id: 'u1', authUserId: 'a1', email: 'etu@sji.com', nom: 'Etu', role: 'ETUDIANT', statut: 'ACTIF', doitChangerMotDePasse: false, preferencePush: true } as const;
  const make = async (over: Record<string, unknown> = {}) => {
    const { AuthService } = await import('@/modules/auth/services/AuthService');
    const repo = {
      isEmailInstitutionnel: vi.fn(async (e: string) => e.endsWith('@sji.com')),
      signIn: vi.fn(async () => 'a1'),
      fetchProfil: vi.fn(async () => profil),
      signOut: vi.fn(async () => undefined),
      logEvent: vi.fn(async () => undefined),
      ...over,
    };
    return { service: new AuthService(repo as never), repo };
  };

  it('connecte un compte institutionnel actif et journalise la connexion', async () => {
    const { service, repo } = await make();
    await expect(service.login(' Etu@SJI.com ', 'secret123')).resolves.toMatchObject({ role: 'ETUDIANT' });
    expect(repo.signIn).toHaveBeenCalledWith('etu@sji.com', 'secret123');
    expect(repo.logEvent).toHaveBeenCalledWith('CONNEXION');
  });
  it('UC-E-02 : refuse un domaine non institutionnel sans appeler l\'authentification', async () => {
    const { service, repo } = await make();
    await expect(service.login('x@gmail.com', 'secret123')).rejects.toMatchObject({ code: 'COMPTE_NON_INSTITUTIONNEL' });
    expect(repo.signIn).not.toHaveBeenCalled();
  });
  it('UC-E-03 : refuse et déconnecte un compte désactivé', async () => {
    const { service, repo } = await make({ fetchProfil: vi.fn(async () => ({ ...profil, statut: 'DESACTIVE' })) });
    await expect(service.login('etu@sji.com', 'secret123')).rejects.toMatchObject({ code: 'COMPTE_DESACTIVE' });
    expect(repo.signOut).toHaveBeenCalled();
  });
  it('UC-E-03 : refuse et déconnecte un compte sans profil applicatif', async () => {
    const { service, repo } = await make({ fetchProfil: vi.fn(async () => null) });
    await expect(service.login('etu@sji.com', 'secret123')).rejects.toMatchObject({ code: 'COMPTE_INEXISTANT' });
    expect(repo.signOut).toHaveBeenCalled();
  });
  it('UC-E-05 : mots de passe incorrects -> message d\'erreur explicite', async () => {
    const { AppError } = await import('@/core/errors/AppError');
    const { service } = await make({ signIn: vi.fn(async () => { throw new AppError('IDENTIFIANTS_INVALIDES', 'Connexion refusée'); }) });
    await expect(service.login('etu@sji.com', 'mauvais')).rejects.toMatchObject({ code: 'IDENTIFIANTS_INVALIDES' });
  });
  it('exige les deux champs', async () => {
    const { service } = await make();
    await expect(service.login('', '')).rejects.toMatchObject({ code: 'VALIDATION' });
  });
});

describe('AuthService.changePassword (RG-04)', () => {
  const make = async () => {
    const { AuthService } = await import('@/modules/auth/services/AuthService');
    const repo = { verifyPassword: vi.fn(async (_e: string, p: string) => p === 'ancien123'), updatePassword: vi.fn(async () => undefined), markPasswordChanged: vi.fn(async () => undefined) };
    return { service: new AuthService(repo as never), repo };
  };
  const profil = (obligatoire: boolean) => ({ id: 'u', authUserId: 'a', email: 'e@sji.com', nom: 'N', role: 'COORDONNATEUR', statut: 'ACTIF', doitChangerMotDePasse: obligatoire, preferencePush: true }) as never;

  it('changement obligatoire : pas besoin du mot de passe actuel', async () => {
    const { service, repo } = await make();
    await service.changePassword(profil(true), { nouveau: 'nouveau123', confirmation: 'nouveau123' });
    expect(repo.updatePassword).toHaveBeenCalledWith('nouveau123');
    expect(repo.markPasswordChanged).toHaveBeenCalled();
  });
  it('changement volontaire : exige et vérifie le mot de passe actuel', async () => {
    const { service, repo } = await make();
    await expect(service.changePassword(profil(false), { nouveau: 'nouveau123', confirmation: 'nouveau123' })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(service.changePassword(profil(false), { actuel: 'faux', nouveau: 'nouveau123', confirmation: 'nouveau123' })).rejects.toMatchObject({ code: 'IDENTIFIANTS_INVALIDES' });
    expect(repo.updatePassword).not.toHaveBeenCalled();
    await service.changePassword(profil(false), { actuel: 'ancien123', nouveau: 'nouveau123', confirmation: 'nouveau123' });
    expect(repo.updatePassword).toHaveBeenCalledTimes(1);
  });
});

/* ------------------------------------------------------------------ Import des notes (D3) */
describe('ImportNotesService.importer', () => {
  it('conserve l\'original, crée le lot et envoie les lignes par blocs (dernier bloc = final)', async () => {
    const { ImportNotesService } = await import('@/modules/imports/services/ImportNotesService');
    const calls: { n: number; final: boolean }[] = [];
    const engine = { conserverOriginal: vi.fn(async () => 'u1/123_notes.csv') };
    const lots = {
      creerLot: vi.fn(async () => 'lot-1'),
      envoyerLignesNotes: vi.fn(async (_id: string, lignes: unknown[], final: boolean) => { calls.push({ n: lignes.length, final }); }),
    };
    const service = new ImportNotesService(engine as never, lots as never);
    const rows = Array.from({ length: 900 }, (_, i) => ({ numero_ligne: i + 2 })) as never[];
    const progress: number[] = [];
    const id = await service.importer('u1', { file: { name: 'notes.csv', bytes: new ArrayBuffer(1) }, format: 'CSV', rows, ignoredColumns: [] }, (d) => progress.push(d));
    expect(id).toBe('lot-1');
    expect(lots.creerLot).toHaveBeenCalledWith(expect.objectContaining({ type: 'NOTES', roleCible: null, chemin: 'u1/123_notes.csv', nombreLignes: 900 }));
    expect(calls).toEqual([{ n: 400, final: false }, { n: 400, final: false }, { n: 100, final: true }]);
    expect(progress).toEqual([400, 800, 900]);
  });
});

describe('NoteService.corriger', () => {
  const note = { id: 'n1', statut: 'BROUILLON' } as never;
  it('valide la note et le libellé avant d\'écrire', async () => {
    const { NoteService } = await import('@/modules/notes/services/NoteService');
    const repo = { corriger: vi.fn(async () => undefined) };
    const service = new NoteService(repo as never);
    await expect(service.corriger(note, { valeur: '21', libelleEvaluation: 'CC', typeEvaluation: 'TP' })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(service.corriger(note, { valeur: '12', libelleEvaluation: ' ', typeEvaluation: 'TP' })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(service.corriger({ id: 'n', statut: 'REJETEE' } as never, { valeur: '12', libelleEvaluation: 'CC', typeEvaluation: 'TP' })).rejects.toMatchObject({ code: 'REGLE_METIER' });
    await service.corriger(note, { valeur: '12,5', libelleEvaluation: ' CC1 ', typeEvaluation: 'TP' });
    expect(repo.corriger).toHaveBeenCalledWith('n1', 12.5, 'CC1', 'TP');
  });
  it('remonte un message d\'anomalies à la vérification / validation', async () => {
    const { NoteService } = await import('@/modules/notes/services/NoteService');
    const repo = { lancerVerification: vi.fn(async () => ({ ok: false, anomalies: 3 })), validerLot: vi.fn(async () => ({ ok: true, anomalies: 0 })) };
    const service = new NoteService(repo as never);
    expect(await service.lancerVerification('l')).toMatch(/3 anomalie/);
    expect(await service.valider('l')).toBeNull();
  });
});

/* ------------------------------------------------------------------ Consultation étudiante et hors ligne (UC-E-22 à E-25) */
describe('ResultatsService (cache hors ligne)', () => {
  const noteRows = [{
    id: 'n1', type_evaluation: 'EXAMEN', libelle_evaluation: 'Examen', valeur: 12,
    programmation_matiere: { id: 'pm1', matiere: { code: 'MAT101', intitule: 'Algo', credits: 4 },
      semestre: { id: 's1', type: 'S1', est_en_cours: true, annee_academique: { id: 'a1', libelle: '2026-2027' } } },
  }];
  const repo = (politique: 'AUTORISEE' | 'INTERDITE', fail = false) => ({
    politiqueHorsLigne: vi.fn(async () => { if (fail) throw new TypeError('Network request failed'); return politique; }),
    notesPubliees: vi.fn(async () => noteRows), publicationsActives: vi.fn(async () => [{ semestre_id: 's1', date_publication: '2026-12-01T00:00:00Z' }]),
    profilAcademique: vi.fn(async () => ({ matricule: 'SJI001', programme: 'Info', niveau: 'L3' })), semestreCourant: vi.fn(async () => null),
  });
  const make = async (r: ReturnType<typeof repo>) => {
    const { ResultatsService } = await import('@/modules/resultats/services/ResultatsService');
    return new ResultatsService(r as never);
  };

  it('en ligne : synchronise et met en cache si la politique est AUTORISEE', async () => {
    const s = await make(repo('AUTORISEE'));
    const r = await s.charger('u1', true);
    expect(r.source).toBe('RESEAU');
    expect(r.snapshot.semestres[0].ues[0]).toMatchObject({ code: 'MAT101', moyenneIndicative: 12 });
    expect(store.has('sji:resultats:u1')).toBe(true);
  });
  it('hors ligne : sert le cache si la politique l\'autorise (UC-E-22)', async () => {
    await (await make(repo('AUTORISEE'))).charger('u1', true);
    const r = await (await make(repo('AUTORISEE', true))).charger('u1', false);
    expect(r.source).toBe('CACHE');
    expect(r.snapshot.synchroniseLe).toBeTruthy(); // UC-E-23 : date de dernière synchronisation
  });
  it('politique INTERDITE : aucun cache et purge du cache existant', async () => {
    await (await make(repo('AUTORISEE'))).charger('u1', true);
    await (await make(repo('INTERDITE'))).charger('u1', true);
    expect(store.has('sji:resultats:u1')).toBe(false);
    await expect((await make(repo('INTERDITE', true))).charger('u1', false)).rejects.toMatchObject({ code: 'CONNEXION_REQUISE' }); // UC-E-24
  });
  it('hors ligne sans cache : connexion requise', async () => {
    await expect((await make(repo('AUTORISEE', true))).charger('u1', false)).rejects.toMatchObject({ code: 'CONNEXION_REQUISE' });
  });
  it('ne sert jamais le cache d\'un autre utilisateur (RG-03)', async () => {
    await (await make(repo('AUTORISEE'))).charger('u1', true);
    store.set('sji:resultats:u2', store.get('sji:resultats:u1')!); // cache copié frauduleusement
    await expect((await make(repo('AUTORISEE', true))).charger('u2', false)).rejects.toMatchObject({ code: 'CONNEXION_REQUISE' });
  });
  it('bascule sur le cache si le réseau échoue alors que l\'appareil se croit en ligne', async () => {
    await (await make(repo('AUTORISEE'))).charger('u1', true);
    const r = await (await make(repo('AUTORISEE', true))).charger('u1', true);
    expect(r.source).toBe('CACHE');
  });
});

describe('groupResultats', () => {
  it('regroupe par semestre puis UE, trie et calcule les moyennes', async () => {
    const { groupResultats } = await import('@/modules/resultats/services/groupResultats');
    const sem = (id: string, type: 'S1' | 'S2', an: string) => ({ id, type, est_en_cours: false, annee_academique: { id: an, libelle: an } });
    const mat = (code: string) => ({ code, intitule: code, credits: 3 });
    const rows = [
      { id: '1', type_evaluation: 'TP', libelle_evaluation: 'a', valeur: 10, programmation_matiere: { id: 'p1', matiere: mat('B'), semestre: sem('s1', 'S1', '2025-2026') } },
      { id: '2', type_evaluation: 'TP', libelle_evaluation: 'b', valeur: 14, programmation_matiere: { id: 'p1', matiere: mat('B'), semestre: sem('s1', 'S1', '2025-2026') } },
      { id: '3', type_evaluation: 'TP', libelle_evaluation: 'c', valeur: 8, programmation_matiere: { id: 'p2', matiere: mat('A'), semestre: sem('s1', 'S1', '2025-2026') } },
      { id: '4', type_evaluation: 'TP', libelle_evaluation: 'd', valeur: 9, programmation_matiere: { id: 'p3', matiere: mat('C'), semestre: sem('s2', 'S1', '2026-2027') } },
      { id: '5', type_evaluation: 'TP', libelle_evaluation: 'e', valeur: 9, programmation_matiere: null },
    ] as never;
    const r = groupResultats(rows, [{ semestre_id: 's1', date_publication: '2026-01-01' }]);
    expect(r.map((s) => s.semestreId)).toEqual(['s2', 's1']);
    expect(r[1].ues.map((u) => u.code)).toEqual(['A', 'B']);
    expect(r[1].ues[1].moyenneIndicative).toBe(12);
    expect(r[1].datePublication).toBe('2026-01-01');
  });
});
