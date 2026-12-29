/**
 * Modèle de données — « une donnée, plusieurs vues ».
 * Tout le projet tient dans un seul document JSON (projet.json dans Drive).
 * Les fichiers lourds (photos, plans, documents) sont référencés par FileRef.
 */

/** Date au format ISO « AAAA-MM-JJ » (sans heure). */
export type ISODate = string;

/** Référence vers un fichier : copie locale (IndexedDB) et/ou fichier Google Drive. */
export interface FileRef {
  /** Clé du blob dans IndexedDB (copie locale / cache hors connexion). */
  localId?: string;
  /** Identifiant du fichier dans Google Drive, une fois envoyé. */
  driveId?: string;
  name: string;
  mime: string;
  size?: number;
  /** Dossier Drive où le fichier a été placé (pour le déplacer si on le range ailleurs). */
  driveParent?: string;
}

/** Forme dessinée sur une photo (coordonnées en pixels de l'image d'origine). */
export type Annotation =
  | { type: 'fleche' | 'cercle' | 'rect'; couleur: string; x1: number; y1: number; x2: number; y2: number }
  | { type: 'trait'; couleur: string; points: [number, number][] }
  | { type: 'texte'; couleur: string; x: number; y: number; texte: string };

/** Champs communs aux photos annotables : l'image affichée est l'original + les annotations. */
export interface Annotable {
  /** Photo d'origine, sans annotations (présente seulement si la photo a été annotée). */
  original?: FileRef;
  annotations?: Annotation[];
}

export type ProjectStatus = 'etude' | 'preparation' | 'en_cours' | 'reception' | 'termine' | 'suspendu';

export interface SousBloc {
  id: string;
  nom: string;
  entreprise?: string;
  debutPrevu?: ISODate;
  finPrevue?: ISODate;
  debutReel?: ISODate;
  finReelle?: ISODate;
  /** Avancement saisi (0–100). Ignoré (=100) si une fin réelle est saisie. */
  avancement?: number;
  /**
   * Dépendances « fin → début » : la tâche démarre après la fin prévue de ces tâches
   * (+ décalage en jours). Le début et la fin prévus sont alors recalculés automatiquement.
   */
  dependances?: Dependance[];
}

export interface Dependance {
  /** Tâche (sous-bloc) qui doit être terminée. */
  id: string;
  /** Jours d'attente après sa fin (0 = le lendemain). */
  decalage?: number;
}

export interface Bloc {
  id: string;
  nom: string;
  sousBlocs: SousBloc[];
}

export interface Plan {
  id: string;
  nom: string;
  /** Image affichée (JPG/PNG, ou page du PDF convertie en image). */
  image: FileRef;
  /** Fichier d'origine si différent de l'image (ex. PDF). */
  source?: FileRef;
  largeur?: number;
  hauteur?: number;
  updatedAt: number;
}

export type ObsStatus = 'a_faire' | 'en_cours' | 'termine' | 'sans_suite';

export type ContentItem =
  | { id: string; type: 'texte'; texte: string }
  | ({ id: string; type: 'photo'; file: FileRef; legende?: string } & Annotable);

export interface HistoryEntry {
  id: string;
  date: ISODate;
  texte: string;
}

export interface Observation {
  id: string;
  /** Numéro de pastille : 12 → « P-012 ». */
  numero: number;
  titre: string;
  statut: ObsStatus;
  date: ISODate;
  blocId?: string;
  sousBlocId?: string;
  entreprise?: string;
  planId?: string;
  /** Position relative sur le plan (0–1). */
  x?: number;
  y?: number;
  contenu: ContentItem[];
  actionDemandee?: string;
  echeance?: ISODate;
  historique: HistoryEntry[];
  updatedAt: number;
}

export type ReportMode = 'pastille' | 'bloc';

/** Objet du compte rendu. */
export type ReportType = 'avancement' | 'reunion' | 'observation';

export interface CompteRendu {
  id: string;
  numero: number;
  date: ISODate;
  /** Objet du compte rendu (« avancement » par défaut). */
  type?: ReportType;
  /**
   * Entreprises concernées (avancement / observation) ou participants cochés (réunion),
   * par leur nom. « Chantier » (CR_CHANTIER) = l'ensemble du chantier.
   */
  concernes?: string[];
  /** Participants saisis librement, un par ligne (en plus des participants cochés). */
  participants: string;
  /** Afficher l'avancement estimé (oui par défaut). */
  afficherAvancement?: boolean;
  /** Afficher les coordonnées du maître d'ouvrage et de l'architecte (non par défaut sur les anciens CR). */
  afficherCoordonnees?: boolean;
  /** Afficher la liste des intervenants et des entreprises (non par défaut). */
  afficherIntervenants?: boolean;
  meteo?: string;
  notesGenerales?: string;
  /** Texte libre saisi sous chaque rubrique (clé = id du bloc ou du sous-bloc). */
  rubriques: Record<string, string>;
  observationIds: string[];
  mode: ReportMode;
  inclurePlans: boolean;
  /** Afficher le tableau « Planning — points de vigilance » (oui par défaut). */
  inclurePlanning?: boolean;
  /** Prochaine visite / prochaine réunion. */
  prochaineVisite?: ISODate;
  prochaineHeure?: string;
  /** Sujet de la prochaine réunion. */
  prochaineSujet?: string;
  /** Personnes présentes (ids de contacts). */
  presents?: string[];
  /** Personnes convoquées au prochain rendez-vous (ids de contacts) et message joint. */
  convoques?: string[];
  convocationMessage?: string;
  intemperies?: Intemperie[];
  /** Afficher les intempéries dans le compte rendu (oui par défaut s'il y en a). */
  inclureIntemperies?: boolean;
  /** Interventions prévues dans les semaines à venir (texte libre). */
  interventionsPrevues?: string;
  /** Avancement : afficher les lignes du Gantt des entreprises concernées (oui par défaut). */
  inclureGanttEntreprises?: boolean;
  updatedAt: number;
}

export interface DocumentFile extends Annotable {
  id: string;
  nom: string;
  file: FileRef;
  date: ISODate;
  /** Dossier de rangement (absent = racine « Documents »). */
  dossierId?: string;
  /** Raccourci Drive vers la photo, rangé dans « Photos / Photos » (cible = fichier pointé). */
  driveRaccourci?: { id: string; cible: string };
  /** Ancienne catégorie (avant les dossiers) ; « Compte rendu » = dossier Comptes rendus. */
  categorie?: string;
  updatedAt: number;
}

/** Dossier de documents créé par l'utilisateur (recréé à l'identique dans Google Drive). */
export interface Dossier {
  id: string;
  nom: string;
  /** Dossier parent (absent = racine « Documents »). */
  parentId?: string;
  /** Dossier correspondant dans Drive, et nom sous lequel il y a été créé / renommé. */
  driveId?: string;
  driveNom?: string;
  updatedAt: number;
}

export type ContactCategorie = 'agence' | 'client' | 'entreprise' | 'autre';

/** Personne pouvant assister aux réunions / être convoquée. */
export interface Contact {
  id: string;
  categorie: ContactCategorie;
  /** Agence, entreprise, prestataire… */
  societe: string;
  nom: string;
  email?: string;
  tel?: string;
}

export interface Intemperie {
  id: string;
  date: ISODate;
  nature: string;
  /** Jours d'arrêt de chantier. */
  jours?: number;
}

/** Entreprise du chantier, avec son lot. */
export interface Intervenant {
  id: string;
  nom: string;
  /** Dénomination du lot (« Gros œuvre »). */
  lot?: string;
  /** N° du lot, de 0 à 30. */
  numeroLot?: number;
  contact?: string;
  rue?: string;
  codePostal?: string;
  ville?: string;
  email?: string;
  telephone?: string;
}

/** Intervenant hors entreprises : bureau d'études, géomètre, économiste… */
export interface IntervenantProjet {
  id: string;
  role: string;
  nom: string;
  contact?: string;
  rue?: string;
  codePostal?: string;
  ville?: string;
  email?: string;
  telephone?: string;
}

export interface DriveFolders {
  /** Dossier du projet « 01 - Maison Dupont ». */
  racine?: string;
  projet: string;
  plans: string;
  photos: string;
  documents: string;
  cr: string;
  /** Sous-dossiers Photos/P-012 déjà créés : numéro → id. */
  photosPastilles?: Record<string, string>;
  /** Sous-dossier « Photos / Photos » : raccourcis vers les photos de Documents. */
  photosDocuments?: string;
  /** Dossiers Drive de dossiers supprimés dans l'application, à mettre à la corbeille. */
  dossiersSupprimes?: string[];
}

/** Coordonnées d'un intervenant principal (maîtrise d'ouvrage, architecte). Tout est facultatif. */
export interface Coordonnees {
  /** Statut du maître d'ouvrage (particulier, SCI, commune…), saisie libre. */
  statut?: string;
  /** « Personne morale » du maître d'ouvrage : nom et prénom. */
  personneNom?: string;
  personnePrenom?: string;
  /** Ancien champ « Personne morale » en une ligne, repris dans personneNom. */
  societe?: string;
  rue?: string;
  codePostal?: string;
  ville?: string;
  telephone?: string;
  email?: string;
}

export interface ProjectInfo {
  nom: string;
  numero: number;
  /** Adresse complète sur une ligne, recomposée à partir de rue / codePostal / ville (voir lib/adresse). */
  adresse: string;
  /** Absents sur les anciens projets. */
  rue?: string;
  codePostal?: string;
  ville?: string;
  client: string;
  architecte: string;
  maitreOuvrage: string;
  maitreOeuvre: string;
  /** Absents sur les anciens projets. */
  coordMaitreOuvrage?: Coordonnees;
  coordArchitecte?: Coordonnees;
  dateDebut?: ISODate;
  dateFinPrevue?: ISODate;
  description: string;
  statut: ProjectStatus;
  entreprises: Intervenant[];
  /** Absent sur les anciens projets. */
  intervenants?: IntervenantProjet[];
  /** Annuaire des personnes (présentes aux réunions, convoquées…). */
  contacts?: Contact[];
  /** Image du projet (perspective, photo), affichée en haut des comptes rendus. */
  image?: FileRef;
}

export interface Project {
  id: string;
  schema: 1;
  info: ProjectInfo;
  blocs: Bloc[];
  plans: Plan[];
  observations: Observation[];
  comptesRendus: CompteRendu[];
  documents: DocumentFile[];
  /** Dossiers de rangement des documents (absent sur les anciens projets). */
  dossiers?: Dossier[];
  /** Dernier numéro de pastille attribué. */
  compteurPastille: number;

  // — Synchronisation —
  createdAt: number;
  updatedAt: number;
  infoUpdatedAt: number;
  blocsUpdatedAt: number;
  /** Éléments supprimés (id → date), pour propager les suppressions. */
  supprimes: Record<string, number>;
  drive?: DriveFolders;
}

export type Collection = 'plans' | 'observations' | 'comptesRendus' | 'documents' | 'dossiers';
