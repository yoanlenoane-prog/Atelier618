import type { CSSProperties, ReactNode } from 'react';
import { useStore } from './store';
import { href, useRoute } from './router';
import { MiseAJourBandeau, ToastHost } from './components/ui';
import { accent } from './lib/theme';
import {
  IconBack, IconDash, IconDocs, IconGantt, IconHelp, IconHome, IconObs, IconPlan, IconPlus, IconReport, IconSearch, IconSettings, IconStructure, IconInfo, IconCompany,
} from './components/Icons';
import { SyncPill } from './components/SyncPill';
import { Logo } from './components/Logo';
import { Home } from './pages/Home';
import { Settings } from './pages/Settings';
import { Help } from './pages/Help';
import { Dashboard } from './pages/Dashboard';
import { ProjectInfoPage } from './pages/ProjectInfo';
import { Structure } from './pages/Structure';
import { Gantt } from './pages/Gantt';
import { Plans } from './pages/Plans';
import { Observations } from './pages/Observations';
import { ObservationPage } from './pages/ObservationPage';
import { Reports } from './pages/Reports';
import { ReportEdit } from './pages/ReportEdit';
import { ReportPrint } from './pages/ReportPrint';
import { Documents } from './pages/Documents';
import { Search } from './pages/Search';
import { Overview } from './components/Overview';
import { Entreprises, EntreprisePrint } from './pages/Entreprises';

const PROJECT_NAV: { key: string; label: string; short: string; icon: (p: any) => ReactNode; mobile?: boolean }[] = [
  { key: '', label: 'Tableau de bord', short: 'Accueil', icon: IconDash, mobile: true },
  { key: 'gantt', label: 'Gantt', short: 'Gantt', icon: IconGantt, mobile: true },
  { key: 'plans', label: 'Plans', short: 'Plans', icon: IconPlan, mobile: true },
  { key: 'obs', label: 'Observations', short: 'Pastilles', icon: IconObs, mobile: true },
  { key: 'cr', label: 'Comptes rendus', short: 'CR', icon: IconReport, mobile: true },
  { key: 'entreprises', label: 'Entreprises', short: 'Entreprises', icon: IconCompany },
  { key: 'docs', label: 'Documents', short: 'Docs', icon: IconDocs },
  { key: 'structure', label: 'Lots & tâches', short: 'Lots', icon: IconStructure },
  { key: 'infos', label: 'Informations', short: 'Infos', icon: IconInfo },
  { key: 'recherche', label: 'Recherche', short: 'Recherche', icon: IconSearch },
];

export function App() {
  const route = useRoute();
  const store = useStore();
  const [section, pid, sub, subId, extra] = route.parts;

  if (!store.loaded) return <div className="empty">Chargement…</div>;

  // Page d'impression plein écran (sans navigation)
  if (section === 'p' && sub === 'cr' && subId && extra === 'imprimer') return <ReportPrint projectId={pid} reportId={subId} />;
  if (section === 'p' && sub === 'entreprises' && subId && extra === 'imprimer') return <EntreprisePrint projectId={pid} cle={subId} />;

  const project = section === 'p' ? store.get(pid) : undefined;
  let page: ReactNode;
  let title: ReactNode = '';
  let back: string | undefined;

  if (section === 'p') {
    if (!project) {
      page = (
        <div className="empty">
          <span className="serif">Projet introuvable</span>
          <a className="btn ghost" href={href('/')}>Retour aux projets</a>
        </div>
      );
    } else {
      back = '/';
      title = project.info.nom || 'Projet';
      switch (sub) {
        case undefined: page = <Dashboard p={project} />; break;
        case 'infos': page = <ProjectInfoPage p={project} />; break;
        case 'structure': page = <Structure p={project} />; break;
        case 'gantt': page = <Gantt p={project} />; break;
        case 'plans': page = <Plans p={project} planId={subId} query={route.query} />; break;
        case 'obs':
          if (subId) { page = <ObservationPage p={project} obsId={subId} />; back = `/p/${pid}/obs`; }
          else page = <Observations p={project} query={route.query} />;
          break;
        case 'cr':
          if (subId) { page = <ReportEdit p={project} reportId={subId} />; back = `/p/${pid}/cr`; }
          else page = <Reports p={project} />;
          break;
        case 'entreprises':
          page = <Entreprises p={project} cle={subId} />;
          if (subId) back = `/p/${pid}/entreprises`;
          break;
        case 'docs': page = <Documents p={project} dossierId={subId} />; break;
        case 'recherche': page = <Search p={project} query={route.query} />; break;
        default: page = <Dashboard p={project} />;
      }
    }
  } else if (section === 'ensemble') {
    page = <Overview projects={store.projects} />; title = 'Vue d’ensemble'; back = '/';
  } else if (section === 'reglages') {
    page = <Settings />; title = 'Réglages'; back = '/';
  } else if (section === 'aide') {
    page = <Help />; title = 'Notice d’utilisation'; back = '/';
  } else {
    page = <Home />;
  }

  const isHome = !section;
  // Rubrique affichée → couleur d'accent de la fenêtre
  const rubrique = section === 'p' ? (project ? sub ?? '' : 'home') : section || 'home';
  const wide = sub === 'gantt' || sub === 'plans';

  return (
    <div className="shell" data-section={rubrique} style={{ '--accent': accent(rubrique) } as CSSProperties}>
      <aside className="sidebar">
        <a className="brand" href={href('/')} aria-label="atelier618 — Mes projets">
          <Logo size="sm" />
        </a>
        <nav className="nav">
          <a href={href('/')} className={isHome ? 'on' : ''} style={{ '--c': accent('home') } as CSSProperties}><IconHome /> Mes projets</a>
          <a href={href('/ensemble')} className={section === 'ensemble' ? 'on' : ''} style={{ '--c': accent('ensemble') } as CSSProperties}><IconDash /> Vue d’ensemble</a>
        </nav>
        {project && (
          <>
            <div className="proj-name">
              <span className="eyebrow" style={{ color: '#8f8578' }}>Projet {String(project.info.numero).padStart(2, '0')}</span>
              <span className="serif">{project.info.nom}</span>
            </div>
            <nav className="nav">
              {PROJECT_NAV.map((n) => (
                <a key={n.key} href={href(`/p/${project.id}${n.key ? '/' + n.key : ''}`)} className={(sub ?? '') === n.key ? 'on' : ''} style={{ '--c': accent(n.key) } as CSSProperties}>
                  <n.icon /> {n.label}
                </a>
              ))}
            </nav>
          </>
        )}
        <div className="foot">
          <nav className="nav">
            <a href={href('/aide')} className={section === 'aide' ? 'on' : ''}><IconHelp /> Notice</a>
            <a href={href('/reglages')} className={section === 'reglages' ? 'on' : ''}><IconSettings /> Réglages</a>
          </nav>
        </div>
      </aside>

      <div className="main">
        {!isHome && (
          <header className="topbar no-print">
            {back !== undefined && (
              <a className="btn ghost sm icon back" href={href(back)} aria-label="Retour"><IconBack /></a>
            )}
            <h1 className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</h1>
            <SyncPill compact />
            {project && (
              <a className="btn ghost sm icon" href={href(`/p/${project.id}/recherche`)} aria-label="Rechercher"><IconSearch /></a>
            )}
          </header>
        )}
        <main className={'content' + (wide ? ' wide' : '')}>{page}</main>
      </div>

      {project && (
        <>
          <nav className="bottomnav no-print">
            {PROJECT_NAV.filter((n) => n.mobile).map((n) => (
              <a key={n.key} href={href(`/p/${project.id}${n.key ? '/' + n.key : ''}`)} className={(sub ?? '') === n.key ? 'on' : ''} style={{ '--c': accent(n.key) } as CSSProperties}>
                <n.icon /> {n.short}
              </a>
            ))}
          </nav>
          {sub !== 'plans' && !(sub === 'obs' && subId) && (
            <a className="fab no-print" href={href(`/p/${project.id}/plans?placer=1`)} aria-label="Nouvelle observation">
              <IconPlus />
            </a>
          )}
        </>
      )}
      {(isHome || section === 'ensemble') && (
        <nav className="bottomnav no-print">
          <a href={href('/')} className={isHome ? 'on' : ''} style={{ '--c': accent('home') } as CSSProperties}><IconHome /> Projets</a>
          <a href={href('/ensemble')} className={section === 'ensemble' ? 'on' : ''} style={{ '--c': accent('ensemble') } as CSSProperties}><IconDash /> Ensemble</a>
          <a href={href('/aide')}><IconHelp /> Notice</a>
          <a href={href('/reglages')}><IconSettings /> Réglages</a>
        </nav>
      )}
      <MiseAJourBandeau />
      <ToastHost />
    </div>
  );
}
