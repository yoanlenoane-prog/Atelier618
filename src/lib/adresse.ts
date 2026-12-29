import type { ProjectInfo } from '../types';

/**
 * Adresse d'un projet, saisie en trois champs (rue, code postal, ville).
 * `info.adresse` reste l'adresse complète sur une ligne : c'est elle qu'affichent les
 * comptes rendus, le Gantt, les fiches entreprises… Elle est recomposée à chaque saisie.
 */
export interface ChampsAdresse {
  rue: string;
  codePostal: string;
  ville: string;
}

/** « 12 rue des Tilleuls, 44000 Nantes » */
export function composerAdresse({ rue, codePostal, ville }: ChampsAdresse): string {
  const commune = [codePostal.trim(), ville.trim()].filter(Boolean).join(' ');
  return [rue.trim(), commune].filter(Boolean).join(', ');
}

/** Découpe une adresse sur une ligne ; sans code postal reconnaissable, tout reste dans « rue ». */
export function decouperAdresse(adresse: string): ChampsAdresse {
  const m = adresse.trim().match(/^(?:(.*)[\s,;–—-])?(\d{5})[\s,]+(\D+)$/s);
  if (!m) return { rue: adresse, codePostal: '', ville: '' };
  return { rue: (m[1] || '').replace(/[\s,;–—-]+$/, ''), codePostal: m[2], ville: m[3].trim() };
}

/**
 * Champs à afficher dans le formulaire. Les projets créés avant les trois champs, ou dont l'adresse
 * a été modifiée depuis par une ancienne version de l'application, sont découpés automatiquement.
 */
export function champsAdresse(info: ProjectInfo): ChampsAdresse {
  const champs = { rue: info.rue ?? '', codePostal: info.codePostal ?? '', ville: info.ville ?? '' };
  const adresse = info.adresse || '';
  return composerAdresse(champs) === adresse ? champs : decouperAdresse(adresse);
}

/** Modifie un des trois champs et recompose l'adresse complète. */
export function avecAdresse(info: ProjectInfo, modif: Partial<ChampsAdresse>): ProjectInfo {
  const champs = { ...champsAdresse(info), ...modif };
  return { ...info, ...champs, adresse: composerAdresse(champs) };
}
