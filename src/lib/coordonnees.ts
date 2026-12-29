import type { Coordonnees, ProjectInfo } from '../types';
import { composerAdresse } from './adresse';

/** Nom de la « personne morale » ; reprend l'ancien champ sur une ligne s'il est seul rempli. */
export const personneNom = (c: Coordonnees = {}) => c.personneNom ?? c.societe ?? '';

const joindre = (parts: (string | undefined)[], sep: string) => parts.map((s) => (s || '').trim()).filter(Boolean).join(sep);

export const personneComplete = (c: Coordonnees = {}) => joindre([c.personnePrenom, personneNom(c)], ' ');

function lignes(nom: string, c: Coordonnees = {}): string[] {
  return [
    joindre([nom, c.statut], ' — '),
    personneComplete(c),
    composerAdresse({ rue: c.rue || '', codePostal: c.codePostal || '', ville: c.ville || '' }),
    joindre([c.telephone, c.email], ' · '),
  ].filter(Boolean);
}

/** Lignes affichées dans le compte rendu ; seules les informations remplies y figurent. */
export const lignesMaitreOuvrage = (i: ProjectInfo) => lignes(i.maitreOuvrage, i.coordMaitreOuvrage);
export const lignesArchitecte = (i: ProjectInfo) => lignes(i.architecte, i.coordArchitecte);
