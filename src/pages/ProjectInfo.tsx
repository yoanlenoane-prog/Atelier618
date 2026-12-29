import { useEffect, useRef, useState } from 'react';
import type { Coordonnees, Project, ProjectInfo } from '../types';
import { useStore } from '../store';
import { navigate } from '../router';
import { PROJECT_STATUS } from '../lib/labels';
import { avecAdresse, champsAdresse } from '../lib/adresse';
import { personneNom } from '../lib/coordonnees';
import { sansFichesVides } from '../lib/intervenants';
import { folderLink } from '../lib/drive';
import { toast } from '../components/ui';
import { FileImage } from '../components/FileImage';
import { Champ, ChampsRueVille, ChampsTelMail, Encart } from '../components/Encarts';
import { EncartEntreprises, EncartIntervenants } from '../components/IntervenantsEditor';
import { ContactsEditor } from '../components/Contacts';
import { compressPhoto, storeLocal } from '../lib/files';
import { IconExternal, IconPlus, IconTrash } from '../components/Icons';

/** Supprime un projet après confirmation (son dossier Drive va dans la corbeille Google). */
export async function supprimerProjet(store: ReturnType<typeof useStore>, p: Project): Promise<boolean> {
  const nom = p.info.nom || 'Sans nom';
  if (!window.confirm(`Supprimer définitivement le projet « ${nom} » ?\n\nIl disparaîtra de l’application sur tous vos appareils. Son dossier Google Drive sera placé dans la corbeille (récupérable pendant 30 jours).`)) return false;
  await store.remove(p.id);
  toast(`Projet « ${nom} » supprimé`);
  return true;
}

type FormProps = { info: ProjectInfo; onChange: (i: ProjectInfo) => void };

/** Encarts « Projet », « Maîtrise d'ouvrage » et « Architecte ». Aucun champ n'est obligatoire. */
export function EncartsProjet({ info, onChange, creation }: FormProps & { creation?: boolean }) {
  const mo = info.coordMaitreOuvrage || {};
  const archi = info.coordArchitecte || {};
  const setMo = (m: Partial<Coordonnees>) => onChange({ ...info, coordMaitreOuvrage: { ...mo, ...m } });
  const setArchi = (m: Partial<Coordonnees>) => onChange({ ...info, coordArchitecte: { ...archi, ...m } });
  return (
    <>
      <Encart titre="Projet">
        <Champ label="Nom du projet" full autoFocus={creation} placeholder="ex. Maison Dupont" value={info.nom} onChange={(nom) => onChange({ ...info, nom })} />
        <ChampsRueVille {...champsAdresse(info)} onChange={(m) => onChange(avecAdresse(info, m))} />
      </Encart>
      <Encart titre="Maîtrise d’ouvrage">
        <Champ label="Nom" full value={info.maitreOuvrage} onChange={(maitreOuvrage) => onChange({ ...info, maitreOuvrage })} />
        <Champ label="Statut" full placeholder="ex. particulier, SCI, société, commune…" value={mo.statut} onChange={(statut) => setMo({ statut })} />
        <div className="full paire">
          <Champ label="Personne morale : nom" value={personneNom(mo)} onChange={(v) => setMo({ personneNom: v })} />
          <Champ label="Personne morale : prénom" value={mo.personnePrenom} onChange={(personnePrenom) => setMo({ personnePrenom })} />
        </div>
        <ChampsRueVille {...mo} onChange={setMo} />
        <ChampsTelMail {...mo} onChange={setMo} />
      </Encart>
      <Encart titre="Architecte">
        <Champ label="Nom" full value={info.architecte} onChange={(architecte) => onChange({ ...info, architecte })} />
        <ChampsRueVille {...archi} onChange={setArchi} />
        <ChampsTelMail {...archi} onChange={setArchi} />
      </Encart>
    </>
  );
}

/** Encart « Chantier » : maître d'œuvre, dates, statut. */
export function EncartChantier({ info, onChange }: FormProps) {
  const set = <K extends keyof ProjectInfo>(k: K, v: ProjectInfo[K]) => onChange({ ...info, [k]: v });
  return (
    <Encart titre="Chantier">
      <Champ label="Maître d’œuvre" full value={info.maitreOeuvre} onChange={(v) => set('maitreOeuvre', v)} />
      <Champ label="Début du chantier" type="date" value={info.dateDebut} onChange={(v) => set('dateDebut', v || undefined)} />
      <Champ label="Fin prévisionnelle" type="date" value={info.dateFinPrevue} onChange={(v) => set('dateFinPrevue', v || undefined)} />
      <label className="f">
        Statut
        <select value={info.statut} onChange={(e) => set('statut', e.target.value as ProjectInfo['statut'])}>
          {PROJECT_STATUS.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </label>
      <label className="f">
        N° de projet
        <input type="number" min={1} value={info.numero} onChange={(e) => set('numero', Math.max(1, Number(e.target.value) || 1))} />
      </label>
      {/* Ancien champ « Client » (remplacé par la maîtrise d'ouvrage) : visible seulement s'il était rempli. */}
      {info.client && <Champ label="Client" value={info.client} onChange={(v) => set('client', v)} />}
      <label className="f full">
        Description
        <textarea value={info.description} onChange={(e) => set('description', e.target.value)} />
      </label>
    </Encart>
  );
}

export function ProjectInfoPage({ p }: { p: Project }) {
  const store = useStore();
  const [info, setInfo] = useState(p.info);
  // Une modification arrivée d'ailleurs (synchronisation Drive…) ne doit pas effacer une saisie en cours :
  // on ne reprend la version enregistrée que si le formulaire n'a pas été modifié.
  const base = useRef(p.info);
  useEffect(() => {
    setInfo((cur) => (JSON.stringify(cur) === JSON.stringify(base.current) ? p.info : cur));
    base.current = p.info;
  }, [p.info]);
  // L'image du projet est enregistrée immédiatement (sans attendre « Enregistrer »)
  const setImage = async (image: ProjectInfo['image']) => {
    setInfo((cur) => ({ ...cur, image }));
    await store.update(p.id, (d) => { d.info.image = image; });
    toast(image ? 'Image du projet enregistrée' : 'Image du projet retirée');
  };
  const dirty = JSON.stringify(info) !== JSON.stringify(p.info);

  const save = async () => {
    const propre = sansFichesVides(info);
    setInfo(propre);
    await store.update(p.id, (d) => {
      d.info = propre;
    });
    toast('Informations enregistrées');
  };

  const imgInput = useRef<HTMLInputElement>(null);

  return (
    <div className="stack lg">
      <div className="card">
        <h2>Informations générales</h2>
        <div className="encarts">
          <EncartsProjet info={info} onChange={setInfo} />
          <EncartChantier info={info} onChange={setInfo} />
          <EncartIntervenants info={info} onChange={setInfo} />
          <EncartEntreprises info={info} onChange={setInfo} />
        </div>
      </div>

      <div className="card">
        <h2>Personnes &amp; contacts</h2>
        <p className="small muted" style={{ marginTop: -4 }}>
          Annuaire du projet : ces personnes peuvent être cochées comme présentes et convoquées dans les comptes rendus.
        </p>
        <ContactsEditor p={p} contacts={info.contacts || []} onChange={(contacts) => setInfo({ ...info, contacts })} />
      </div>

      <div className="card">
        <h2>Image du projet</h2>
        <p className="small muted" style={{ marginTop: -4 }}>Perspective ou photo, affichée en haut à droite des comptes rendus.</p>
        <div className="row wrap" style={{ alignItems: 'flex-start' }}>
          {info.image && (
            <div className="proj-image">
              <FileImage file={info.image} alt="Image du projet" />
            </div>
          )}
          <div className="row wrap">
            <button className="btn ghost sm" onClick={() => imgInput.current?.click()}>
              <IconPlus /> {info.image ? 'Changer l’image' : 'Choisir une image'}
            </button>
            {info.image && (
              <button className="btn danger sm" onClick={() => setImage(undefined)}>
                <IconTrash /> Retirer
              </button>
            )}
            <input
              ref={imgInput}
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                const ref = await storeLocal(await compressPhoto(f), `Image du projet.jpg`);
                await setImage(ref);
              }}
            />
          </div>
        </div>
      </div>

      <div className="row wrap between save-bar">
        <button className="btn" disabled={!dirty} onClick={save}>{dirty ? 'Enregistrer les modifications' : 'Enregistré'}</button>
        <div className="row wrap">
          {p.drive && (
            <a className="btn ghost" href={folderLink(p.drive.racine || p.drive.projet)} target="_blank" rel="noreferrer">
              <IconExternal /> Dossier Drive
            </a>
          )}
          <button
            className="btn danger"
            onClick={async () => {
              if (await supprimerProjet(store, p)) navigate('/');
            }}
          >
            <IconTrash /> Supprimer le projet
          </button>
        </div>
      </div>
    </div>
  );
}
