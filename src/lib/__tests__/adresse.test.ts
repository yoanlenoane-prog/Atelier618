import { describe, expect, it } from 'vitest';
import { avecAdresse, champsAdresse, composerAdresse, decouperAdresse } from '../adresse';
import { emptyInfo } from '../factory';

describe('adresse en trois champs', () => {
  it('compose l’adresse complète, même incomplète', () => {
    expect(composerAdresse({ rue: '12 rue des Tilleuls', codePostal: '44000', ville: 'Nantes' })).toBe('12 rue des Tilleuls, 44000 Nantes');
    expect(composerAdresse({ rue: '', codePostal: '44000', ville: 'Nantes' })).toBe('44000 Nantes');
    expect(composerAdresse({ rue: '12 rue des Tilleuls', codePostal: '', ville: '' })).toBe('12 rue des Tilleuls');
    expect(composerAdresse({ rue: '', codePostal: '', ville: '' })).toBe('');
  });

  it('découpe les adresses des anciens projets', () => {
    const attendu = { rue: '12 rue des Tilleuls', codePostal: '44000', ville: 'Nantes' };
    expect(decouperAdresse('12 rue des Tilleuls, 44000 Nantes')).toEqual(attendu);
    expect(decouperAdresse('12 rue des Tilleuls 44000 Nantes')).toEqual(attendu);
    expect(decouperAdresse('12 rue des Tilleuls - 44000 Nantes')).toEqual(attendu);
    expect(decouperAdresse('35470 Bain-de-Bretagne')).toEqual({ rue: '', codePostal: '35470', ville: 'Bain-de-Bretagne' });
  });

  it('sans code postal reconnaissable, garde tout dans la rue', () => {
    expect(decouperAdresse('Lieu-dit Kerbras, Lannion')).toEqual({ rue: 'Lieu-dit Kerbras, Lannion', codePostal: '', ville: '' });
  });

  it('saisie successive des champs, espaces conservés pendant la frappe', () => {
    let i = avecAdresse(emptyInfo(1), { rue: '3 rue ' });
    expect(champsAdresse(i).rue).toBe('3 rue ');
    i = avecAdresse(i, { rue: '3 rue Haute' });
    i = avecAdresse(i, { ville: 'Le Mans' });
    i = avecAdresse(i, { codePostal: '72000' });
    expect(i.adresse).toBe('3 rue Haute, 72000 Le Mans');
    expect(champsAdresse(i)).toEqual({ rue: '3 rue Haute', codePostal: '72000', ville: 'Le Mans' });
  });

  it('adresse modifiée par une ancienne version : elle prime sur les champs', () => {
    const i = avecAdresse(emptyInfo(1), { rue: '3 rue Haute', codePostal: '72000', ville: 'Le Mans' });
    expect(champsAdresse({ ...i, adresse: '5 rue Basse, 35000 Rennes' })).toEqual({ rue: '5 rue Basse', codePostal: '35000', ville: 'Rennes' });
  });
});
