import { adresseDe, libelleLot, maitreOeuvre } from '../lib/intervenants';
import { lignesArchitecte, lignesMaitreOuvrage } from '../lib/coordonnees';
import type { CompteRendu, Contact, Observation, Project } from '../types';
import { fmt, fmtLong } from '../lib/dates';
import { CONTACT_CATEGORIE, OBS_STATUS_LABEL, REPORT_TYPE_LABEL, crConcernesLabel, crParticipants } from '../lib/labels';
import { ReportGantt, tachesConcernees } from './ReportGantt';
import { avancementProjet, codeSousBloc, findSousBloc, formatEcart, isOpen, sousBlocsEnRetard, nomPastille, nomsPastilles } from '../lib/planning';
import { FileImage } from './FileImage';
import { PlanView } from './PlanView';
import { Logo } from './Logo';

export function ObsBlock({ p, o, showLoc }: { p: Project; o: Observation; showLoc?: boolean }) {
  const sb = findSousBloc(p, o.sousBlocId);
  const photos = o.contenu.filter((c) => c.type === 'photo');
  const plan = p.plans.find((x) => x.id === o.planId);
  return (
    <div className="r-obs">
      <div className="row wrap" style={{ gap: 8 }}>
        <span className={'pchip ' + o.statut} style={{ printColorAdjust: 'exact' }}>{nomPastille(p, o)}</span>
        <span className="ttl">{o.titre || 'Sans titre'}</span>
        <span style={{ color: '#777', fontSize: 12 }}>
          {showLoc && sb && `${codeSousBloc(p, sb.sb.id)} ${sb.sb.nom} · `}
          {OBS_STATUS_LABEL[o.statut]} · {fmt(o.date)}
          {plan && ` · ${plan.nom}`}
          {o.entreprise && ` · ${o.entreprise}`}
        </span>
      </div>
      {o.contenu.map((c) =>
        c.type === 'texte' ? (
          c.texte.trim() && <p key={c.id} style={{ margin: '6px 0', whiteSpace: 'pre-line' }}>{c.texte}</p>
        ) : null
      )}
      {photos.length > 0 && (
        <div className="r-photos">
          {photos.map((c) => c.type === 'photo' && <FileImage key={c.id} file={c.file} alt={c.legende} />)}
        </div>
      )}
      {o.actionDemandee && (
        <p style={{ margin: '6px 0 0' }}>
          <strong>Action demandée : </strong>
          {o.actionDemandee}
          {o.echeance && <em> — pour le {fmt(o.echeance)}</em>}
        </p>
      )}
    </div>
  );
}

/** Mise en page du compte rendu (aperçu, impression, PDF). */
/** Tableau de personnes (présentes, convoquées), groupées par catégorie. */
function ContactsTable({ list }: { list: Contact[] }) {
  const ordre = CONTACT_CATEGORIE.map(([k]) => k);
  const tri = [...list].sort((a, b) => ordre.indexOf(a.categorie) - ordre.indexOf(b.categorie) || a.societe.localeCompare(b.societe, 'fr'));
  const lbl = Object.fromEntries(CONTACT_CATEGORIE);
  return (
    <table>
      <thead><tr><th>Qualité</th><th>Société</th><th>Nom</th><th>Téléphone</th><th>E-mail</th></tr></thead>
      <tbody>
        {tri.map((c) => (
          <tr key={c.id}>
            <td>{lbl[c.categorie]}</td>
            <td>{c.societe || '—'}</td>
            <td>{c.nom || '—'}</td>
            <td className="nowrap">{c.tel || '—'}</td>
            <td style={{ wordBreak: 'break-all' }}>{c.email || '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Intervenants et entreprises du projet, avec leurs coordonnées. */
function TableIntervenants({ p }: { p: Project }) {
  const intervenants = (p.info.intervenants || []).map((i) => ({ ...i, qualite: i.role }));
  const entreprises = [...p.info.entreprises].sort((a, b) => (a.numeroLot ?? 99) - (b.numeroLot ?? 99)).map((e) => ({ ...e, qualite: libelleLot(e) }));
  const table = (titre: string, colonne: string, liste: typeof intervenants | typeof entreprises) => liste.length > 0 && (
    <>
      <h2>{titre}</h2>
      <table>
        <thead><tr><th>{colonne}</th><th>Nom et adresse</th><th>Contact chantier</th><th>Téléphone</th><th>E-mail</th></tr></thead>
        <tbody>
          {liste.map((x) => (
            <tr key={x.id}>
              <td>{x.qualite || '—'}</td>
              <td>{x.nom || '—'}{adresseDe(x) && <div style={{ color: '#777' }}>{adresseDe(x)}</div>}</td>
              <td>{x.contact || '—'}</td>
              <td className="nowrap">{x.telephone || '—'}</td>
              <td style={{ wordBreak: 'break-all' }}>{x.email || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
  return <>{table('Intervenants', 'Intervenant', intervenants)}{table('Entreprises', 'Lot', entreprises)}</>;
}

export function ReportDocument({ p, cr, auj }: { p: Project; cr: CompteRendu; auj: string }) {
  const obs = cr.observationIds.map((id) => p.observations.find((o) => o.id === id)).filter((o): o is Observation => !!o).sort((a, b) => a.numero - b.numero);
  const retards = sousBlocsEnRetard(p, cr.date <= auj ? cr.date : auj);
  const plans = p.plans.filter((pl) => obs.some((o) => o.planId === pl.id && o.x !== undefined));
  const actions = obs.filter(isOpen).filter((o) => o.actionDemandee || o.entreprise);
  const rub = (id: string) => (cr.rubriques[id] || '').trim();
  const participants = crParticipants(cr);
  const concernes = crConcernesLabel(cr);
  const reunion = cr.type === 'reunion';
  const contacts = p.info.contacts || [];
  const presents = contacts.filter((c) => cr.presents?.includes(c.id));
  const convoques = contacts.filter((c) => cr.convoques?.includes(c.id));
  const intemperies = cr.inclureIntemperies !== false ? (cr.intemperies || []).filter((i) => i.nature.trim() || i.jours) : [];
  const joursArret = intemperies.reduce((n, i) => n + (i.jours || 0), 0);
  const refDate = cr.date <= auj ? cr.date : auj;
  const ganttEntreprises = (cr.type || 'avancement') === 'avancement' && cr.inclureGanttEntreprises !== false && tachesConcernees(p, cr).length > 0;
  // Coordonnées complètes si la case est cochée ; sinon, seulement le nom du maître d'ouvrage
  const mo = cr.afficherCoordonnees ? lignesMaitreOuvrage(p.info).join('\n') : p.info.maitreOuvrage;
  const archi = cr.afficherCoordonnees ? lignesArchitecte(p.info).join('\n') : '';
  const rdv = cr.prochaineVisite ? `${fmtLong(cr.prochaineVisite)}${cr.prochaineHeure ? ` à ${cr.prochaineHeure}` : ''}` : '';

  return (
    <article className="report">
      <div className="r-head">
        <div>
          <Logo />
          <div style={{ fontSize: 10.5, color: '#777', letterSpacing: '0.2em', textTransform: 'uppercase', marginTop: 10 }}>Maîtrise d’œuvre</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#777' }}>
            Compte rendu — {REPORT_TYPE_LABEL[cr.type || 'avancement']}
          </div>
          <h1>N° {String(cr.numero).padStart(3, '0')}</h1>
          <div>{fmtLong(cr.date)}</div>
        </div>
      </div>

      <h1 style={{ fontSize: 28, marginBottom: 10 }}>{p.info.nom}</h1>
      <div className="r-top">
      <dl className="r-meta">
        {p.info.adresse && (<><dt>Adresse</dt><dd>{p.info.adresse}</dd></>)}
        {mo && (<><dt>Maître d’ouvrage</dt><dd>{mo}</dd></>)}
        {archi && (<><dt>Architecte</dt><dd>{archi}</dd></>)}
        {maitreOeuvre(p.info) && (<><dt>Maître d’œuvre</dt><dd>{maitreOeuvre(p.info)}</dd></>)}
        <dt>Objet</dt><dd>{REPORT_TYPE_LABEL[cr.type || 'avancement']}</dd>
        {concernes && (<><dt>Concerne</dt><dd>{concernes}</dd></>)}
        {participants.length > 0 && (<><dt>{presents.length ? 'Autres participants' : 'Participants'}</dt><dd style={{ whiteSpace: 'pre-line' }}>{participants.join('\n')}</dd></>)}
        {cr.meteo && (<><dt>Météo</dt><dd>{cr.meteo}</dd></>)}
        {cr.afficherAvancement !== false && (
          <><dt>Avancement estimé</dt><dd>{avancementProjet(p, cr.date)} %{p.info.dateFinPrevue && ` — fin prévue le ${fmt(p.info.dateFinPrevue)}`}</dd></>
        )}
        {rdv && (<><dt>{reunion ? 'Prochaine réunion' : 'Prochaine visite'}</dt><dd>{rdv}{cr.prochaineSujet && ` — ${cr.prochaineSujet}`}</dd></>)}
      </dl>
      {p.info.image && (
        <div className="r-img">
          <FileImage file={p.info.image} alt={`Image du projet ${p.info.nom}`} />
        </div>
      )}
      </div>

      {cr.afficherIntervenants && <TableIntervenants p={p} />}

      {presents.length > 0 && (
        <>
          <h2>Personnes présentes</h2>
          <ContactsTable list={presents} />
        </>
      )}

      {cr.notesGenerales?.trim() && (
        <>
          <h2>Généralités</h2>
          <p style={{ whiteSpace: 'pre-line' }}>{cr.notesGenerales}</p>
        </>
      )}

      {intemperies.length > 0 && (
        <>
          <h2>Intempéries</h2>
          <table>
            <thead><tr><th>Date</th><th>Nature</th><th>Jours d’arrêt</th></tr></thead>
            <tbody>
              {intemperies.map((i) => (
                <tr key={i.id}>
                  <td className="nowrap">{fmt(i.date)}</td>
                  <td>{i.nature || '—'}</td>
                  <td className="nowrap">{i.jours ?? '—'}</td>
                </tr>
              ))}
              {joursArret > 0 && (
                <tr><td /><td style={{ fontWeight: 700 }}>Total</td><td style={{ fontWeight: 700 }}>{joursArret} j</td></tr>
              )}
            </tbody>
          </table>
        </>
      )}

      {ganttEntreprises && (
        <>
          <h2>Planning des entreprises concernées</h2>
          <ReportGantt p={p} cr={cr} date={refDate} />
        </>
      )}

      {cr.inclurePlanning !== false && retards.length > 0 && (
        <>
          <h2>Planning — points de vigilance</h2>
          <table>
            <thead><tr><th>Tâche</th><th>Prévu</th><th>Réel</th><th>Écart</th></tr></thead>
            <tbody>
              {retards.map(({ sb, a }) => (
                <tr key={sb.id}>
                  <td>{codeSousBloc(p, sb.id)} {sb.nom}{sb.entreprise && <span style={{ color: '#777' }}> — {sb.entreprise}</span>}</td>
                  <td className="nowrap">{fmt(sb.debutPrevu)} → {fmt(sb.finPrevue)}</td>
                  <td className="nowrap">{fmt(sb.debutReel)} → {sb.finReelle ? fmt(sb.finReelle) : 'en cours'}</td>
                  <td className="nowrap" style={{ color: '#a3412c', fontWeight: 700 }}>{formatEcart(a.ecartFin ?? a.ecartDebut)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {cr.inclurePlans && plans.length > 0 && (
        <>
          <h2>Localisation des observations</h2>
          {plans.map((pl) => (
            <div key={pl.id}>
              <h3>{pl.nom}</h3>
              <div className="r-plan">
                <PlanView plan={pl} observations={obs.filter((o) => o.planId === pl.id)} zoom={1} static noms={nomsPastilles(p)} />
              </div>
            </div>
          ))}
        </>
      )}

      {cr.mode === 'pastille' ? (
        <>
          {obs.length > 0 && <h2>Observations</h2>}
          {obs.map((o) => <ObsBlock key={o.id} p={p} o={o} showLoc />)}
          {p.blocs.some((b) => rub(b.id) || b.sousBlocs.some((s) => rub(s.id))) && <h2>Notes par lot</h2>}
          {p.blocs.map((b, bi) => (
            <div key={b.id}>
              {rub(b.id) && <><h3>{String(bi + 1).padStart(2, '0')} — {b.nom}</h3><p style={{ whiteSpace: 'pre-line' }}>{rub(b.id)}</p></>}
              {b.sousBlocs.map((s, si) => rub(s.id) && (
                <div key={s.id}>
                  <h3>{String(bi + 1).padStart(2, '0')}.{String(si + 1).padStart(2, '0')} — {s.nom}</h3>
                  <p style={{ whiteSpace: 'pre-line' }}>{rub(s.id)}</p>
                </div>
              ))}
            </div>
          ))}
        </>
      ) : (
        <>
          {p.blocs.map((b, bi) => {
            const inBloc = obs.filter((o) => o.blocId === b.id);
            const hasContent = rub(b.id) || inBloc.length || b.sousBlocs.some((s) => rub(s.id));
            if (!hasContent) return null;
            const direct = inBloc.filter((o) => !o.sousBlocId || !b.sousBlocs.some((s) => s.id === o.sousBlocId));
            return (
              <section key={b.id}>
                <h2>{String(bi + 1).padStart(2, '0')} — {b.nom}</h2>
                {rub(b.id) && <p style={{ whiteSpace: 'pre-line' }}>{rub(b.id)}</p>}
                {direct.map((o) => <ObsBlock key={o.id} p={p} o={o} />)}
                {b.sousBlocs.map((s, si) => {
                  const os = inBloc.filter((o) => o.sousBlocId === s.id);
                  if (!os.length && !rub(s.id)) return null;
                  return (
                    <div key={s.id}>
                      <h3>{String(bi + 1).padStart(2, '0')}.{String(si + 1).padStart(2, '0')} — {s.nom.toUpperCase()}</h3>
                      {rub(s.id) && <p style={{ whiteSpace: 'pre-line' }}>{rub(s.id)}</p>}
                      {os.map((o) => <ObsBlock key={o.id} p={p} o={o} />)}
                    </div>
                  );
                })}
              </section>
            );
          })}
          {obs.filter((o) => !p.blocs.some((b) => b.id === o.blocId)).length > 0 && (
            <>
              <h2>Autres observations</h2>
              {obs.filter((o) => !p.blocs.some((b) => b.id === o.blocId)).map((o) => <ObsBlock key={o.id} p={p} o={o} />)}
            </>
          )}
        </>
      )}

      {actions.length > 0 && (
        <>
          <h2>Actions à réaliser</h2>
          <table>
            <thead><tr><th>Pastille</th><th>Action</th><th>Entreprise</th><th>Échéance</th></tr></thead>
            <tbody>
              {actions.map((o) => (
                <tr key={o.id}>
                  <td className="nowrap"><strong>{nomPastille(p, o)}</strong></td>
                  <td>{o.actionDemandee || o.titre}</td>
                  <td>{o.entreprise || '—'}</td>
                  <td className="nowrap">{fmt(o.echeance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {cr.interventionsPrevues?.trim() && (
        <>
          <h2>Interventions prévues dans les semaines à venir</h2>
          <p style={{ whiteSpace: 'pre-line' }}>{cr.interventionsPrevues}</p>
        </>
      )}

      {(convoques.length > 0 || cr.convocationMessage?.trim() || (reunion && rdv)) && (
        <>
          <h2>{reunion ? 'Prochaine réunion — convocation' : 'Prochain rendez-vous — convocation'}</h2>
          <dl className="r-meta">
            <dt>Date</dt><dd>{rdv || 'à confirmer'}</dd>
            {p.info.adresse && (<><dt>Lieu</dt><dd>{p.info.adresse}</dd></>)}
            {cr.prochaineSujet && (<><dt>Objet</dt><dd>{cr.prochaineSujet}</dd></>)}
          </dl>
          {cr.convocationMessage?.trim() && <p style={{ whiteSpace: 'pre-line', margin: '8px 0' }}>{cr.convocationMessage}</p>}
          {convoques.length > 0 && (
            <>
              <h3>Sont convoqués</h3>
              <ContactsTable list={convoques} />
            </>
          )}
        </>
      )}

      <div className="r-foot">
        <span>{p.info.nom} — CR n°{String(cr.numero).padStart(3, '0')} du {fmt(cr.date)}</span>
        <span>{p.info.architecte || 'Atelier 618'}</span>
      </div>
    </article>
  );
}
