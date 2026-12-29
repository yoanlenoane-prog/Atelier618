import { useRef, useState, type ReactNode } from 'react';
import type { Intervenant, IntervenantProjet, ProjectInfo } from '../types';
import { useStore } from '../store';
import { uid } from '../lib/ids';
import { NUMERO_LOT_MAX, avecAjouts, avecRole, libelleLot, lotsProposes, rolesProposes } from '../lib/intervenants';
import { Champ, ChampsRueVille, Encart } from './Encarts';
import { IconPlus, IconTrash } from './Icons';

type Props = { info: ProjectInfo; onChange: (i: ProjectInfo) => void };
const AUTRE = '__autre__';

/** Liste déroulante avec un choix « Autre… » qui ouvre une saisie libre. */
function ListeOuAutre({ label, value, options, autre, onChange, autoFocus }: { label: string; value: string; options: string[]; autre: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  const [libre, setLibre] = useState(false);
  const liste = libre ? options : avecAjouts(options, [value]);
  const choisi = liste.find((o) => o.toLowerCase() === value.trim().toLowerCase()) || '';
  return (
    <>
      <label className="f">
        {label}
        <select
          autoFocus={autoFocus}
          value={libre ? AUTRE : choisi}
          onChange={(e) => {
            const v = e.target.value;
            setLibre(v === AUTRE);
            onChange(v === AUTRE ? '' : v);
          }}
        >
          <option value="">— Choisir —</option>
          {liste.map((o) => <option key={o} value={o}>{o}</option>)}
          <option value={AUTRE}>{autre}</option>
        </select>
      </label>
      {libre && <Champ label="Préciser" full autoFocus value={value} onChange={onChange} />}
    </>
  );
}

/** Fiche repliable : seul le titre reste visible quand elle est fermée. */
function Fiche({ titre, detail, ouverte, onRemove, children }: { titre: string; detail?: string; ouverte: boolean; onRemove: () => void; children: ReactNode }) {
  const [ouvert, setOuvert] = useState(ouverte);
  return (
    <div className="fiche">
      <div className="fiche-tete">
        <button type="button" className="fiche-titre" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
          <span aria-hidden>{ouvert ? '▾' : '▸'}</span>
          <span>{titre}{detail && <span className="muted"> · {detail}</span>}</span>
        </button>
        <button type="button" className="btn danger sm icon" aria-label={`Retirer ${titre}`} onClick={onRemove}><IconTrash /></button>
      </div>
      {ouvert && <div className="form-grid">{children}</div>}
    </div>
  );
}

function ChampsFiche({ v, onChange, contact }: { v: Intervenant | IntervenantProjet; onChange: (m: Partial<Intervenant>) => void; contact: string }) {
  return (
    <>
      <Champ label="Nom" full value={v.nom} onChange={(nom) => onChange({ nom })} />
      <ChampsRueVille rue={v.rue} codePostal={v.codePostal} ville={v.ville} onChange={onChange} />
      <Champ label={contact} full value={v.contact} onChange={(x) => onChange({ contact: x })} />
      <div className="full paire">
        <Champ label="Mail" type="email" value={v.email} onChange={(email) => onChange({ email })} />
        <Champ label="Téléphone" type="tel" value={v.telephone} onChange={(telephone) => onChange({ telephone })} />
      </div>
    </>
  );
}

const confirmer = (nom: string, rempli: boolean) => !rempli || window.confirm(`Retirer « ${nom} » ?`);

export function EncartIntervenants({ info, onChange }: Props) {
  const store = useStore();
  const nouveaux = useRef(new Set<string>());
  const liste = info.intervenants || [];
  const set = (intervenants: IntervenantProjet[]) => onChange({ ...info, intervenants });
  const modifier = (id: string, n: IntervenantProjet) => set(liste.map((x) => (x.id === id ? n : x)));
  const roles = rolesProposes(store.projects);
  return (
    <Encart titre="Intervenants" libre>
      {liste.map((v) => (
        <Fiche key={v.id} titre={v.role.trim() || 'Intervenant'} detail={v.nom} ouverte={nouveaux.current.has(v.id)}
          onRemove={() => confirmer(v.nom || v.role, !!v.nom) && set(liste.filter((x) => x.id !== v.id))}>
          <div className="full">
            <div className="form-grid">
              <ListeOuAutre label="Intervenant" autre="Autre intervenant…" autoFocus={nouveaux.current.has(v.id)} value={v.role} options={roles} onChange={(role) => modifier(v.id, avecRole(v, role, info))} />
            </div>
          </div>
          <ChampsFiche v={v} contact="Contact chantier" onChange={(m) => modifier(v.id, { ...v, ...m })} />
        </Fiche>
      ))}
      <button type="button" className="btn ghost sm" onClick={() => { const id = uid('i'); nouveaux.current.add(id); set([...liste, { id, role: '', nom: '' }]); }}>
        <IconPlus /> Nouvel intervenant
      </button>
    </Encart>
  );
}

export function EncartEntreprises({ info, onChange }: Props) {
  const store = useStore();
  const nouveaux = useRef(new Set<string>());
  const liste = info.entreprises;
  const set = (entreprises: Intervenant[]) => onChange({ ...info, entreprises });
  const modifier = (id: string, m: Partial<Intervenant>) => set(liste.map((x) => (x.id === id ? { ...x, ...m } : x)));
  const lots = lotsProposes(store.projects);
  return (
    <Encart titre="Entreprises" libre>
      {liste.map((e) => (
        <Fiche key={e.id} titre={libelleLot(e) || (e.nom ? 'Sans lot' : 'Nouveau lot')} detail={e.nom} ouverte={nouveaux.current.has(e.id)}
          onRemove={() => confirmer(e.nom || libelleLot(e), !!e.nom) && set(liste.filter((x) => x.id !== e.id))}>
          <div className="full">
            <div className="form-grid lot">
              <label className="f">
                N° du lot
                <select autoFocus={nouveaux.current.has(e.id)} value={e.numeroLot ?? ''} onChange={(ev) => modifier(e.id, { numeroLot: ev.target.value === '' ? undefined : Number(ev.target.value) })}>
                  <option value="">—</option>
                  {Array.from({ length: NUMERO_LOT_MAX + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <ListeOuAutre label="Dénomination du lot" autre="Autre dénomination…" value={e.lot || ''} options={lots} onChange={(lot) => modifier(e.id, { lot })} />
            </div>
          </div>
          <ChampsFiche v={e} contact="Contact chantier (nom et prénom)" onChange={(m) => modifier(e.id, m)} />
        </Fiche>
      ))}
      <button type="button" className="btn ghost sm" onClick={() => { const id = uid('e'); nouveaux.current.add(id); set([...liste, { id, nom: '' }]); }}>
        <IconPlus /> Ajouter un lot
      </button>
    </Encart>
  );
}
