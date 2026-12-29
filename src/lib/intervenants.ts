import type { Intervenant, IntervenantProjet, Project, ProjectInfo } from '../types';
import { composerAdresse } from './adresse';
import { personneComplete } from './coordonnees';

export const ROLE_MO = 'Maîtrise d’ouvrage';
export const ROLE_ARCHITECTE = 'Architecte';
export const ROLE_MOE = 'Maître d’œuvre exécution';

/** Intervenants proposés par défaut (d'autres peuvent être saisis librement). */
export const ROLES_INTERVENANTS = [
  ROLE_MO,
  ROLE_ARCHITECTE,
  ROLE_MOE,
  'Économiste',
  'Géomètre',
  'Bureau d’études géotechniques',
  'Bureau d’études hydrogéologiques',
  'Bureau d’études thermiques',
  'Bureau d’études décarbonisation',
  'Bureau d’études et diagnostic amiante',
  'Bureau d’études structures',
  'Bureau d’études CVC',
  'Paysagiste',
];

/** Dénominations de lots proposées par défaut (d'autres peuvent être saisies librement). */
export const DENOMINATIONS_LOTS = [
  'Désamiantage',
  'Démolition',
  'Terrassement - VRD',
  'Échafaudages',
  'Gros œuvre',
  'Charpente bois',
  'Charpente métallique',
  'Couverture',
  'Étanchéité',
  'Bardage bois',
  'Bardage métallique',
  'Menuiserie extérieure',
  'Doublage cloison',
  'Menuiserie intérieure',
  'Carrelage - Faïence',
  'Peinture - Ravalement',
  'Sol souple',
  'Électricité',
  'Ventilation mécanique',
  'Chauffage',
  'Plomberie - Sanitaire',
  'Panneaux solaires',
  'Nettoyage',
];

export const NUMERO_LOT_MAX = 30;

/** Liste par défaut complétée par les valeurs ajoutées dans les projets, sans doublon. */
export function avecAjouts(defaut: string[], ajouts: (string | undefined)[]): string[] {
  const vus = new Set(defaut.map((s) => s.toLowerCase()));
  const plus: string[] = [];
  for (const a of ajouts) {
    const s = (a || '').trim();
    if (!s || vus.has(s.toLowerCase())) continue;
    vus.add(s.toLowerCase());
    plus.push(s);
  }
  return [...defaut, ...plus.sort((a, b) => a.localeCompare(b, 'fr'))];
}

export const rolesProposes = (projets: Project[]) => avecAjouts(ROLES_INTERVENANTS, projets.flatMap((p) => (p.info.intervenants || []).map((i) => i.role)));
export const lotsProposes = (projets: Project[]) => avecAjouts(DENOMINATIONS_LOTS, projets.flatMap((p) => p.info.entreprises.map((e) => e.lot)));

/** « 03 — Gros œuvre » */
export function libelleLot(e: Pick<Intervenant, 'lot' | 'numeroLot'>): string {
  const n = e.numeroLot === undefined ? '' : String(e.numeroLot).padStart(2, '0');
  return [n, e.lot?.trim()].filter(Boolean).join(' — ');
}

export const adresseDe = (c: { rue?: string; codePostal?: string; ville?: string }) =>
  composerAdresse({ rue: c.rue || '', codePostal: c.codePostal || '', ville: c.ville || '' });

/**
 * Choix du rôle d'un intervenant. Pour la maîtrise d'ouvrage et l'architecte, une fiche encore vide
 * reprend ce qui a déjà été saisi dans le projet, sauf le mail et le téléphone : ici, ce sont ceux,
 * personnels, du contact chantier.
 */
export function avecRole(i: IntervenantProjet, role: string, info: ProjectInfo): IntervenantProjet {
  const vide = !i.nom && !i.rue && !i.codePostal && !i.ville && !i.contact && !i.email && !i.telephone;
  if (!vide || (role !== ROLE_MO && role !== ROLE_ARCHITECTE)) return { ...i, role };
  const c = (role === ROLE_MO ? info.coordMaitreOuvrage : info.coordArchitecte) || {};
  return {
    ...i, role,
    nom: role === ROLE_MO ? info.maitreOuvrage : info.architecte,
    rue: c.rue, codePostal: c.codePostal, ville: c.ville,
    contact: personneComplete(c) || undefined,
  };
}

/** Retire les fiches laissées entièrement vides. */
export function sansFichesVides(info: ProjectInfo): ProjectInfo {
  const rempli = (o: object) => Object.entries(o).some(([k, v]) => k !== 'id' && v !== undefined && String(v).trim() !== '');
  return { ...info, entreprises: info.entreprises.filter(rempli), intervenants: info.intervenants?.filter(rempli) };
}

/** Maître d'œuvre : champ du chantier, sinon l'intervenant « Maître d'œuvre exécution ». */
export const maitreOeuvre = (i: ProjectInfo) => i.maitreOeuvre || i.intervenants?.find((x) => x.role === ROLE_MOE && x.nom.trim())?.nom || '';
