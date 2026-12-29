import type { Bloc, Project, ProjectInfo } from '../types';
import { uid } from './ids';

export function emptyInfo(numero: number): ProjectInfo {
  return {
    nom: '',
    numero,
    adresse: '',
    client: '',
    architecte: '',
    maitreOuvrage: '',
    maitreOeuvre: '',
    description: '',
    statut: 'preparation',
    entreprises: [],
  };
}

/** Informations proposées à la création d'un projet : l'agence est pré-remplie, tout reste modifiable. */
export function infoNouveauProjet(numero: number): ProjectInfo {
  return {
    ...emptyInfo(numero),
    architecte: 'Atelier 618 Architectes',
    coordArchitecte: {
      rue: '69 rue de Tréguier',
      codePostal: '22300',
      ville: 'LANNION',
      telephone: '02 96 37 67 82',
      email: 'contact@atelier618.bzh',
    },
  };
}

export function newProject(info: ProjectInfo, blocs: Bloc[] = []): Project {
  const now = Date.now();
  return {
    id: uid('p'),
    schema: 1,
    info,
    blocs,
    plans: [],
    observations: [],
    comptesRendus: [],
    documents: [],
    dossiers: [],
    compteurPastille: 0,
    createdAt: now,
    updatedAt: now,
    infoUpdatedAt: now,
    blocsUpdatedAt: now,
    supprimes: {},
  };
}

/** Structure type proposée à la création d'un projet. */
export const MODELE_STRUCTURE: { nom: string; sousBlocs: string[] }[] = [
  { nom: 'Gros œuvre', sousBlocs: ['Terrassement', 'Fondations', 'Murs', 'Dalle'] },
  { nom: 'Second œuvre', sousBlocs: ['Cloisons', 'Électricité', 'Plomberie', 'Chauffage'] },
  { nom: 'Finitions', sousBlocs: ['Peinture', 'Sols', 'Menuiseries'] },
];

export function blocsFromModele(): Bloc[] {
  return MODELE_STRUCTURE.map((b) => ({
    id: uid('b'),
    nom: b.nom,
    sousBlocs: b.sousBlocs.map((nom) => ({ id: uid('s'), nom })),
  }));
}
