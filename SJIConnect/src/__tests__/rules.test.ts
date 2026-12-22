import { describe, expect, it } from 'vitest';
import { mapError } from '@/core/errors/mapError';
import { isIsoDate, normalizeText } from '@/core/utils/format';
import { moyenneSimple, parseNote } from '@/core/utils/notes';
import { isEmailFormatValid, validateNewPassword } from '@/modules/auth/services/passwordPolicy';
import { identifiantsEnCsv, validerNouveauCompte } from '@/modules/comptes/services/comptesRules';
import { EtatSemestre } from '@/modules/publications/models/Publication';
import { raisonNonPubliable } from '@/modules/publications/services/publicationRules';
import { validateAnnee, validateDomaine, validateMatiere, validateSemestre } from '@/modules/referentiel/services/validators';

describe('notes', () => {
  it('accepte 0–20 avec virgule ou point et deux décimales', () => {
    expect(parseNote('14,5')).toBe(14.5);
    expect(parseNote('0')).toBe(0);
    expect(parseNote('20')).toBe(20);
    expect(parseNote('20.00')).toBe(20);
  });
  it('refuse hors barème et formats invalides', () => {
    for (const bad of ['20,01', '21', '-1', 'abc', '', '12,345', '1e1']) expect(parseNote(bad)).toBeNull();
  });
  it('calcule la moyenne simple arrondie', () => {
    expect(moyenneSimple([10, 15])).toBe(12.5);
    expect(moyenneSimple([10, 11, 11])).toBe(10.67);
    expect(moyenneSimple([])).toBeNull();
  });
});

describe('dates et texte', () => {
  it('valide les dates ISO réelles', () => {
    expect(isIsoDate('2026-09-01')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('01/09/2026')).toBe(false);
  });
  it('normalise accents et casse', () => expect(normalizeText('  Écôle  ')).toBe('ecole'));
});

describe('référentiel (D2)', () => {
  const annee = { id: 'a', libelle: '2026-2027', dateDebut: '2026-09-01', dateFin: '2027-07-31' };
  it('valide une année', () => {
    expect(validateAnnee({ libelle: '2026-2027', dateDebut: '2026-09-01', dateFin: '2027-07-31' })).toBeNull();
    expect(validateAnnee({ libelle: '', dateDebut: '2026-09-01', dateFin: '2027-07-31' })?.libelle).toBeDefined();
    expect(validateAnnee({ libelle: 'x', dateDebut: '2027-09-01', dateFin: '2026-09-01' })?.dateFin).toBeDefined();
  });
  it('contrôle un semestre : bornes de l\'année, RG-15 et chevauchement', () => {
    const s1 = { id: 's1', type: 'S1' as const, dateDebut: '2026-09-01', dateFin: '2027-01-31', estEnCours: false, anneeAcademiqueId: 'a' };
    expect(validateSemestre({ type: 'S2', dateDebut: '2027-02-01', dateFin: '2027-07-31' }, annee, [s1])).toBeNull();
    expect(validateSemestre({ type: 'S2', dateDebut: '2027-02-01', dateFin: '2028-01-01' }, annee, [s1])?.dateDebut).toMatch(/dans l'année/);
    expect(validateSemestre({ type: 'S1', dateDebut: '2027-02-01', dateFin: '2027-03-01' }, annee, [s1])?.type).toMatch(/RG-15/);
    expect(validateSemestre({ type: 'S2', dateDebut: '2027-01-15', dateFin: '2027-03-01' }, annee, [s1])?.dateDebut).toMatch(/chevauchent/);
    expect(validateSemestre({ type: 'S1', dateDebut: '2026-09-02', dateFin: '2027-01-31' }, annee, [s1], 's1')).toBeNull();
  });
  it('contrôle une matière', () => {
    expect(validateMatiere({ code: 'MAT1', intitule: 'Algo', credits: '4' })).toBeNull();
    expect(validateMatiere({ code: '', intitule: '', credits: '0' })).toMatchObject({ code: expect.any(String), intitule: expect.any(String), credits: expect.any(String) });
    expect(validateMatiere({ code: 'A', intitule: 'B', credits: '2,5' })?.credits).toBeDefined();
  });
  it('contrôle le domaine institutionnel', () => {
    expect(validateDomaine('saintjeaningenieur.org')).toBeNull();
    expect(validateDomaine('@saintjeaningenieur.org')).toMatch(/sans « @ »/);
    expect(validateDomaine('invalide')).toBeTruthy();
    expect(validateDomaine('')).toBeTruthy();
  });
});

describe('mot de passe et e-mail (D1)', () => {
  it('applique la politique', () => {
    expect(validateNewPassword('abc12345', 'abc12345')).toBeNull();
    expect(validateNewPassword('court1', 'court1')).toMatch(/au moins 8/);
    expect(validateNewPassword('abcdefgh', 'abcdefgh')).toMatch(/lettre et un chiffre/);
    expect(validateNewPassword('abc12345', 'abc12346')).toMatch(/confirmation/);
    expect(validateNewPassword('abc12345', 'abc12345', 'abc12345')).toMatch(/différent/);
  });
  it('vérifie le format d\'e-mail', () => {
    expect(isEmailFormatValid('a@b.cd')).toBe(true);
    expect(isEmailFormatValid('a@b')).toBe(false);
  });
});

describe('comptes (D1)', () => {
  const base = { email: 'a@sji.com', nom: 'A', role: 'ETUDIANT' as const, matricule: 'M1', programme: 'Info', niveau: 'L3' };
  it('valide la création', () => {
    expect(validerNouveauCompte(base)).toBeNull();
    expect(validerNouveauCompte({ ...base, matricule: '' })).toMatch(/obligatoires/);
    expect(validerNouveauCompte({ ...base, role: 'COORDONNATEUR', matricule: '' })).toBeNull();
    expect(validerNouveauCompte({ ...base, email: 'x' })).toMatch(/e-mail/i);
  });
  it('exporte les identifiants en CSV échappé', () => {
    const csv = identifiantsEnCsv([{ email: 'a@b.c', nom: 'Dupont "Jo"', motDePasseTemporaire: 'x;y' }]);
    expect(csv.split('\n')[1]).toBe('"a@b.c";"Dupont ""Jo""";"x;y"');
  });
});

describe('publication (RG-09, RG-10)', () => {
  const etat = (o: Partial<EtatSemestre> = {}): EtatSemestre => ({
    semestreId: 's', type: 'S1', anneeLibelle: '2026-2027', estEnCours: true, notesValidees: 10, notesEnVerification: 0, notesBrouillon: 0,
    publicationActiveId: null, datePublicationActive: null, nombreRetraits: 0, ...o,
  });
  it('autorise la publication quand tout est validé', () => expect(raisonNonPubliable(etat())).toBeNull());
  it('refuse sans note validée, avec notes non validées ou si déjà publié', () => {
    expect(raisonNonPubliable(etat({ notesValidees: 0 }))).toMatch(/Aucune note validée/);
    expect(raisonNonPubliable(etat({ notesEnVerification: 2 }))).toMatch(/en vérification/);
    expect(raisonNonPubliable(etat({ notesBrouillon: 1 }))).toMatch(/brouillon/);
    expect(raisonNonPubliable(etat({ publicationActiveId: 'p' }))).toMatch(/RG-09/);
  });
});

describe('mapError', () => {
  it('traduit les codes PostgREST et le réseau', () => {
    expect(mapError({ code: '42501', message: 'x' }).code).toBe('ACCES_REFUSE');
    expect(mapError({ code: '23505', message: 'dup' }).code).toBe('DOUBLON');
    expect(mapError(new TypeError('Network request failed')).code).toBe('RESEAU');
    expect(mapError({ message: 'permission denied for table note' }).code).toBe('ACCES_REFUSE');
  });
  it('conserve le message des règles métier SQL', () => {
    const e = mapError({ code: 'P0001', message: 'RG-05 : le dernier administrateur actif ne peut pas être désactivé' });
    expect(e.code).toBe('REGLE_METIER');
    expect(e.message).toMatch(/RG-05/);
  });
});
