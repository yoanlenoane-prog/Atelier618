import { describe, expect, it } from 'vitest';
import { lignesArchitecte, lignesMaitreOuvrage } from '../coordonnees';
import { emptyInfo, infoNouveauProjet } from '../factory';

describe('coordonnées dans le compte rendu', () => {
  it('maître d’ouvrage complet', () => {
    const i = { ...emptyInfo(1), maitreOuvrage: 'Les Tilleuls', coordMaitreOuvrage: { statut: 'SCI', personneNom: 'Dupont', personnePrenom: 'Marie', rue: '3 rue Haute', codePostal: '72000', ville: 'Le Mans', telephone: '02 00 00 00 00', email: 'a@b.fr' } };
    expect(lignesMaitreOuvrage(i)).toEqual(['Les Tilleuls — SCI', 'Marie Dupont', '3 rue Haute, 72000 Le Mans', '02 00 00 00 00 · a@b.fr']);
  });
  it('champs vides : rien de superflu', () => {
    expect(lignesMaitreOuvrage(emptyInfo(1))).toEqual([]);
    expect(lignesMaitreOuvrage({ ...emptyInfo(1), maitreOuvrage: 'X' })).toEqual(['X']);
  });
  it('reprend l’ancien champ « Personne morale »', () => {
    expect(lignesMaitreOuvrage({ ...emptyInfo(1), coordMaitreOuvrage: { societe: 'Mme Dupont' } })).toEqual(['Mme Dupont']);
  });
  it('architecte pré-rempli', () => {
    expect(lignesArchitecte(infoNouveauProjet(1))).toEqual(['Atelier 618 Architectes', '69 rue de Tréguier, 22300 LANNION', '02 96 37 67 82 · contact@atelier618.bzh']);
  });
});
