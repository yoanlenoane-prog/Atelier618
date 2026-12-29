import { describe, expect, it } from 'vitest';
import { emptyInfo, infoNouveauProjet, newProject } from '../factory';
import { entreprisesDuProjet } from '../entreprises';
import { ROLE_ARCHITECTE, ROLE_MOE, avecRole, libelleLot, lotsProposes, maitreOeuvre, rolesProposes, sansFichesVides } from '../intervenants';

describe('intervenants et lots', () => {
  it('libellé du lot, y compris le lot 0', () => {
    expect(libelleLot({ numeroLot: 0, lot: 'Désamiantage' })).toBe('00 — Désamiantage');
    expect(libelleLot({ lot: 'Gros œuvre' })).toBe('Gros œuvre');
    expect(libelleLot({ numeroLot: 12 })).toBe('12');
  });
  it('les ajouts des projets rejoignent les listes, sans doublon', () => {
    const p = newProject({ ...emptyInfo(1), intervenants: [{ id: 'i', role: 'Acousticien', nom: '' }, { id: 'j', role: 'géomètre', nom: '' }], entreprises: [{ id: 'e', nom: 'X', lot: 'Ascenseur' }] });
    expect(rolesProposes([p, p])).toHaveLength(14);
    expect(rolesProposes([p])).toContain('Acousticien');
    expect(lotsProposes([p])).toHaveLength(24);
  });
  it('choisir « Architecte » reprend la page précédente, sans écraser une saisie', () => {
    const info = infoNouveauProjet(1);
    expect(avecRole({ id: 'i', role: '', nom: '' }, ROLE_ARCHITECTE, info)).toMatchObject({ nom: 'Atelier 618 Architectes', ville: 'LANNION' });
    const archi = avecRole({ id: 'i', role: '', nom: '' }, ROLE_ARCHITECTE, info);
    expect([archi.email, archi.telephone]).toEqual([undefined, undefined]); // propres au contact chantier
    expect(avecRole({ id: 'i', role: '', nom: 'Autre' }, ROLE_ARCHITECTE, info).nom).toBe('Autre');
  });
  it('retire les fiches vides et garde un lot sans entreprise', () => {
    const i = sansFichesVides({ ...emptyInfo(1), entreprises: [{ id: 'a', nom: '' }, { id: 'b', nom: '', numeroLot: 0 }], intervenants: [{ id: 'c', role: '', nom: ' ' }] });
    expect(i.entreprises.map((e) => e.id)).toEqual(['b']);
    expect(i.intervenants).toEqual([]);
  });
  it('une entreprise avec deux lots a une seule fiche', () => {
    const p = newProject({ ...emptyInfo(1), entreprises: [{ id: 'a', nom: 'Dupont', numeroLot: 3, lot: 'Chauffage', telephone: '01' }, { id: 'b', nom: 'dupont', numeroLot: 4, lot: 'Plomberie - Sanitaire' }] });
    const f = entreprisesDuProjet(p, '2026-01-01');
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ lot: '03 — Chauffage, 04 — Plomberie - Sanitaire', telephone: '01' });
  });
  it('maître d’œuvre repris des intervenants', () => {
    expect(maitreOeuvre({ ...emptyInfo(1), intervenants: [{ id: 'i', role: ROLE_MOE, nom: 'MOE 22' }] })).toBe('MOE 22');
  });
});
