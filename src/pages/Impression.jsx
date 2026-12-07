import React, { useState, useEffect, useRef, Fragment } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Mail, Phone, MapPin, User, Clock, BookOpen, Award, ExternalLink, Building2, Globe, Star, Users, CheckSquare, Square, Briefcase, List, FileText
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { THEME_DOCS, themeDocPages, DOC_PAGE } from '../data/themeDocs';
import { sortCompetences, compStyle } from '../lib/competenceBadges';
import { withLotDefaults, findParent } from '../lib/chantierHeritage';

// Bandeau de compétences posé par-dessus l'image d'une page de thème,
// à l'emplacement exact du bandeau d'origine (les compétences suivent les cases cochées).
// Positions en % de l'image : l'image garde le rapport 910 × 1287.
const DocCompBand = ({ rows, label, comps, small }) => {
  const { w, h, bandLeft, badgesLeft, bandRight } = DOC_PAGE;
  const pad = 4;
  const top = rows[0] - pad, bottom = rows[1] + pad;
  const pct = (v, total) => `${(v / total) * 100}%`;
  return (
    <div className="p-docband" style={{ left: pct(bandLeft - 6, w), width: pct(bandRight - bandLeft + 12, w), top: pct(top, h), height: pct(bottom - top, h) }}>
      <div className="p-docband-label" style={{ width: `${((badgesLeft - bandLeft) / (bandRight - bandLeft + 12)) * 100}%`, fontSize: small ? '5.6pt' : '6.6pt' }}>{label}</div>
      <div className="p-docband-badges">
        {comps.map(c => {
          const s = compStyle(c);
          return (
            <span key={c} className="p-docband-badge" style={{ background: s.bg, borderColor: s.border, color: s.fg, fontSize: small ? '5.4pt' : '6.4pt' }}>{c}</span>
          );
        })}
      </div>
    </div>
  );
};
import CalendrierAlternance from '../components/CalendrierAlternance';
import { usePeriodesAlternance } from '../lib/usePeriodesAlternance';
import { useAvantPropos } from '../lib/useAvantPropos';
import { CONCLUSION_PAGES } from '../data/conclusion';
import { withLiveAge } from '../lib/age';
import EntrepriseBlock from '../components/EntrepriseBlocks';
import OrgChart from '../components/OrgChart';
import { ENTREPRISE_BLOCK_TYPES } from '../lib/entrepriseBlockTypes';

// Fix pour les icônes Leaflet par défaut
if (L && L.Icon && L.Icon.Default) {
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  });
}

const DEFAULT_COMPANY = {
  name: "Sogea Environnement",
  eyebrow: "UNE ENTITÉ DE VINCI CONSTRUCTION",
  sub: "L'expert des métiers de l'hydraulique en France",
  website: "sogea-environnement.fr",
  description: "Sogea Environnement intervient sur l'ensemble du cycle de l'eau, de la conception à la maintenance, pour le compte de clients publics et privés. Forte d'un ancrage territorial historique, l'entreprise s'appuie sur un réseau de 70 agences pour proposer des solutions innovantes et durables dans les domaines de l'eau potable, de l'assainissement et des réseaux secs.",
  sections: [
    {
      id: 's1',
      type: 'SKILLS',
      title: 'Engagement RSE 2030',
      groups: [
        { title: 'NOS PRIORITÉS ENVIRONNEMENTALES', pills: ['Décarbonation', 'Économie circulaire', 'Biodiversité', 'Sobriété numérique'] },
        { title: 'SÉCURITÉ & SOCIÉTAL', pills: ['Zéro Accident', 'Mixité & Diversité', 'Insertion professionnelle'] }
      ]
    },
    {
      id: 's2',
      type: 'TIMELINE',
      title: 'Activités Principales',
      content: [
        { title: 'Cycle de l\'eau', date_label: 'Production & Distribution', description: 'Production et distribution d\'eau potable, captage, stockage et traitement des eaux usées.' },
        { title: 'Réseaux enterrés', date_label: 'Secs & Humides', description: 'Réseaux secs (fibre, gaz), réseaux de chaleur et de froid urbains.' },
        { title: 'Services & Maintenance', date_label: 'Expertise Technique', description: 'Réhabilitation, entretien et exploitation d\'équipements hydrauliques complexes.' }
      ]
    }
  ],
  org_data: {
    name: "PHILIPPE LAMBERT",
    role: "Directeur d'activité",
    children: [
      { name: "ALEXANDRA NAZZARO", role: "Animatrice Qualité" },
      { name: "ANTHONY ABERGEL", role: "Assistant d'agence" },
      { name: "NAJAT AMEZRHER", role: "Assistante d'agence" },
      { name: "CHRISTIAN KOELL", role: "Chef d'agence" },
      {
        name: "BENOIT HERTZOG",
        role: "Chef de secteur",
        children: [
          { name: "ZOÉ LUCAS", role: "Alternante assistante chef de chantier", isUser: true },
          { name: "FLORINE DIGNIEL", role: "Alternante bureau d'études" },
          { name: "JOSE VALENTE FERREIRA", role: "Chef d'équipe" },
          { name: "NUNO DA SILVA", role: "Chef de chantier" },
          {
            name: "INES SCHALCK",
            role: "Conductrice de travaux",
            children: [
              { name: "CÉLESTIN VERNIER", role: "Alternant assistant chef d'équipe" },
              { name: "LUCAS UEBERSCHLAG", role: "Alternant" }
            ]
          }
        ]
      },
      { name: "THOMAS SCHLOTZER", role: "Chef de secteur" },
      { name: "MARIE BOUSSE", role: "Cheffe de secteur" },
      { name: "THIBAUT KLEIN", role: "Chef d'agence" }
    ]
  }
};

// Informations de la page de garde (alignées sur la fiche Annexe 12 signée)
const COVER_SITE_URL = 'u-61-suivi-de-chantier.vercel.app';
const SITE_ORIGIN = `https://${COVER_SITE_URL}`;
// Lien cliquable vers la page correspondante du site (le PDF est rendu en version numérique)
const SiteLink = ({ path = '/', label = 'Voir sur le site' }) => (
  <a className="p-site-link" href={`${SITE_ORIGIN}${path}`} target="_blank" rel="noreferrer">
    <span className="p-site-link-ico">↗</span> {label} : <span className="p-site-link-url">{COVER_SITE_URL}{path.split('?')[0]}</span>
  </a>
);
const COVER_INFO = [
  { label: 'Entreprise d\'accueil', value: 'Sogea Est BTP', sub: 'Agence de Krautergersheim · VINCI Construction' },
  { label: 'Maître d\'apprentissage', value: 'Benoît HERTZOG', sub: 'Chef de secteur' },
  { label: 'Centre de formation', value: 'UFA Le Corbusier', sub: 'Illkirch-Graffenstaden (67)' },
  { label: 'Formateur référent', value: 'M. Frédéric ROUSSEY' },
  { label: 'Période d\'apprentissage', value: 'Septembre 2025 — Août 2027' },
];

// "Zoé Lucas" -> "Zoé LUCAS"
const formatCoverName = (fullName) => {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length < 2) return fullName;
  const last = parts.pop();
  return `${parts.join(' ')} ${last.toUpperCase()}`;
};

const CHECKLIST_SECTIONS = {
  diagnostics: {
    title: "Liste Documents",
    items: ["Règlement de la Consultation (RC)", "Décomposition du Prix Global et Forfaitaire (DPGF)", "Plan Général de Coordination (PGC)"]
  },
  planifications: {
    title: "Planifications Chantier",
    items: ["Modes opératoires / SAFE", "Budget d'exécution", "Fiche « appel en cas d'accident »", "Plan d'Installation de Chantier (PIC) :"]
  },
  securite: {
    title: "Sécurité et Qualité",
    items: ["PPSPS", "PPSPS Simplifie", "Examen d'adéquation de pelle utilisée en levage", "Plan d'Assurance Qualité", "Plan de Respect de l'Environnement", "Conduite à tenir en cas d'accident", "Analyse des risques particuliers du chantier", "Protocole de sécurité", "Convention utilisation des déchets inertes à des fins d'aménagement"]
  }
};

const PrintMapUpdater = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 18);
    setTimeout(() => map.invalidateSize(), 500);
  }, [center, map]);
  return null;
};

const extractCompId = (compStr) => {
  if (!compStr) return null;
  const match = String(compStr).match(/^(C\d+\.\d+|C\d+)/);
  return match ? match[1] : null;
};

// Ordonne une liste de chantiers en arborescence : parent puis ses sous-chantiers
// Phase « appel d'offres » (statut ao_*, ou ancien statut appel_offre / perdu) : pas encore de travaux
const isAppelOffre = (c) => ['appel_offre', 'perdu'].includes(c?.status) || String(c?.status || 'ao_en_cours').startsWith('ao_');
const STATUS_LABELS = {
  ao_en_cours: ["APPEL D'OFFRES EN COURS", '#FEF3C7', '#92400E'],
  appel_offre: ["APPEL D'OFFRES EN COURS", '#FEF3C7', '#92400E'],
  ao_gagne: ["APPEL D'OFFRES GAGNÉ", '#D1FAE5', '#065F46'],
  ao_perdu: ["APPEL D'OFFRES NON RETENU", '#FEE2E2', '#991B1B'],
  perdu: ["APPEL D'OFFRES NON RETENU", '#FEE2E2', '#991B1B'],
  chantier_preparation: ['PRÉPARATION DE CHANTIER', '#DBEAFE', '#1E40AF'],
  chantier_en_cours: ['CHANTIER EN COURS', '#D1FAE5', '#065F46'],
  en_cours: ['CHANTIER EN COURS', '#D1FAE5', '#065F46'],
  chantier_termine: ['CHANTIER TERMINÉ', '#E5E7EB', '#374151'],
};

const buildHierarchy = (chantiers) => {
  const byParent = {};
  chantiers.forEach(c => { if (c.parent_id) { (byParent[c.parent_id] = byParent[c.parent_id] || []).push(c); } });
  const sortSub = (a, b) => String(a.numero || '').localeCompare(String(b.numero || ''), 'fr', { numeric: true });
  const ordered = [];
  chantiers.filter(c => !c.parent_id).forEach(root => {
    const kids = (byParent[root.id] || []).slice().sort(sortSub);
    ordered.push({ ...root, depth: 0, isParent: kids.length > 0 });
    kids.forEach(k => ordered.push({ ...k, depth: 1, isParent: false }));
  });
  return ordered;
};

// Référentiel officiel U61 (couleurs + libellés), partagé carte chantier / tableau
const COMPETENCES_REF = {
  C2: {
    title: "C2 - Exprimer techniquement le besoin du client", color: "#92bce3",
    items: [
      { id: "C2.1", label: "Recueillir les données" },
      { id: "C2.2", label: "Traduire techniquement le besoin" },
      { id: "C2.3", label: "Présenter et justifier les solutions proposées" },
      { id: "C2.4", label: "Proposer des variantes techniques" },
    ]
  },
  C15: {
    title: "C15 - Gérer les dépenses et les recettes d'un chantier", color: "#fce83a",
    items: [
      { id: "C15.1", label: "Établir l'avancement des travaux y compris les travaux modificatifs" },
      { id: "C15.2", label: "Établir une situation de travaux y compris les travaux modificatifs" },
      { id: "C15.3", label: "Valider les factures des fournisseurs (bons de livraison – factures)" },
      { id: "C15.4", label: "Récupérer et saisir les coûts réels des dépenses" },
    ]
  },
  C16: {
    title: "C16 - Conduire les travaux en phase de gros œuvre", color: "#a4e174",
    items: [
      { id: "C16.1", label: "Analyser les écarts sur la base des tableaux de bord établis" },
      { id: "C16.2", label: "Contrôler l'exécution des ouvrages y compris les interfaces entre les corps d'états." },
      { id: "C16.3", label: "Adapter les moyens en main d'œuvre et en matériel" },
      { id: "C16.4", label: "Planifier et coordonner des interventions et des approvisionnements" },
      { id: "C16.5", label: "Mettre à jour l'avancement des travaux et établir les mesures correctives." },
      { id: "C16.6", label: "Gérer les imprévus." },
      { id: "C16.7", label: "Compléter les documents du chantier (PPSPS, PAJ, fiches,...)" },
      { id: "C16.8", label: "Vérifier la conformité des équipements, matériaux et matériels livrés" },
      { id: "C16.9", label: "Faire respecter les dispositions d'hygiène, de sécurité et de protection de l'environnement." },
    ]
  },
  C18: {
    title: "C18 - Assurer la coordination avec les intervenants du chantier", color: "#f5b085",
    items: [
      { id: "C18.1", label: "Planifier et coordonner les interventions des corps d'état." },
      { id: "C18.2", label: "Conduire une réunion de travail" },
    ]
  }
};

// --- Ajustement des pages à l'A4 ---
// Chaque page (.print-page-wrap) est mesurée à l'écran (même largeur qu'à l'impression) :
//  - elle tient sur une feuille : rien à faire ;
//  - elle dépasse un peu : son contenu est légèrement réduit pour tenir sur une feuille
//    (évite qu'un bloc insécable parte seul sur la feuille suivante en laissant un grand blanc) ;
//  - elle est nettement plus longue : elle s'écoule sur N feuilles pleines (marges répétées
//    sur chaque feuille), sans blocs insécables qui créeraient des trous.
// Renvoie la page de départ de chaque page identifiée et le total de feuilles.
const MIN_ZOOM_ONE_PAGE = 0.8;
const MIN_ZOOM_SAVE_PAGE = 0.88;
const MIN_ZOOM_CHANTIER = 0.68;
const isFooterEl = (el) => el.classList.contains('page-context-footer') || el.classList.contains('page-number-footer');
// Blocs à ne jamais couper entre deux feuilles (carte satellite, photos) : s'ils tombent
// sur une fin de feuille, on les pousse au début de la feuille suivante.
const KEEP_WHOLE = '.p-large-map-section, .p-main-photo-frame, .p-gallery-preview-mini';
const keepWhole = (w, cs, room, zoom) => {
  const keeps = [...w.querySelectorAll(KEEP_WHOLE)];
  keeps.forEach(k => { if (k.dataset.pushed) { k.style.marginTop = ''; delete k.dataset.pushed; } });
  const SLACK = 24; // marge de sécurité avant la fin de feuille
  keeps.forEach(k => {
    const top0 = w.getBoundingClientRect().top + parseFloat(cs.paddingTop);
    const r = k.getBoundingClientRect();
    const top = r.top - top0, bottom = r.bottom - top0;
    if (r.height >= room - SLACK) return;
    const boundary = (Math.floor(top / room) + 1) * room;
    if (bottom > boundary - SLACK) {
      const cur = parseFloat(getComputedStyle(k).marginTop) || 0;
      k.style.marginTop = `${cur + (boundary - top) / zoom}px`;
      k.dataset.pushed = '1';
    }
  });
};
const paginate = (doc) => {
  const probe = document.createElement('div');
  probe.style.cssText = 'height:296mm;position:absolute;visibility:hidden;';
  doc.appendChild(probe);
  const A4 = probe.getBoundingClientRect().height;
  probe.remove();
  const wraps = [...doc.querySelectorAll('.print-page-wrap')].filter(w => !w.parentElement.closest('.print-page-wrap'));
  const content = (w) => [...w.children].filter(c => !isFooterEl(c));
  const setZoom = (w, z) => content(w).forEach(c => { c.style.zoom = z === 1 ? '' : String(z); });
  wraps.forEach(w => {
    w.classList.remove('is-flow'); w.style.minHeight = ''; w.style.counterIncrement = ''; setZoom(w, 1);
    w.querySelectorAll('[data-pushed]').forEach(k => { k.style.marginTop = ''; delete k.dataset.pushed; });
  });

  const starts = {};
  let page = 0;
  wraps.forEach(w => {
    let n = 1;
    const fixed = w.classList.contains('p-cover') || w.classList.contains('p-docpage');
    if (!fixed) {
      const cs = getComputedStyle(w);
      const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const room = A4 - pad; // hauteur utile d'une feuille
      // Hauteur réellement occupée par le contenu (pas la hauteur minimale de la page)
      const used = () => {
        const top = w.getBoundingClientRect().top + parseFloat(cs.paddingTop);
        return content(w).reduce((m, c) => {
          if (getComputedStyle(c).position === 'absolute') return m;
          return Math.max(m, c.getBoundingClientRect().bottom - top);
        }, 0);
      };
      let h = used();
      if (h > room + 1) {
        let z = 1;
        let fits = false;
        // Fiches chantier : on accepte de resserrer davantage pour garder une page par fiche
        const minZ = w.classList.contains('p-ch') ? MIN_ZOOM_CHANTIER : MIN_ZOOM_ONE_PAGE;
        if (room / h >= minZ) {
          // Un peu trop long : on resserre pour tenir sur une feuille (sans descendre sous MIN_ZOOM_ONE_PAGE)
          z = (room / h) * 0.99;
          while (z >= minZ) { setZoom(w, z); if (used() <= room) { fits = true; break; } z *= 0.97; }
          if (!fits) setZoom(w, 1);
        }
        if (!fits) {
          // Nettement plus long : la page s'écoule sur plusieurs feuilles
          w.classList.add('is-flow');
          const cap = room * 0.98;
          const fitIn = (zz) => { setZoom(w, zz); keepWhole(w, cs, room, zz); return used(); };
          h = fitIn(1);
          n = Math.ceil(h / cap);
          // Juste au-dessus d'un nombre entier de feuilles : on resserre pour en gagner une
          let saved = false;
          for (z = ((n - 1) * cap) / h; n > 1 && z >= MIN_ZOOM_SAVE_PAGE; z *= 0.97) {
            if (fitIn(z) <= (n - 1) * cap) { n -= 1; saved = true; break; }
          }
          if (!saved) fitIn(1);
        }
      }
      // Hauteur exacte de n feuilles (les marges sont répétées sur chaque feuille)
      w.style.minHeight = n > 1 ? `calc(${n} * 296mm - ${(n - 1) * pad}px)` : '';
    }
    w.style.counterIncrement = `page ${n}`;
    if (w.id) starts[w.id] = page + 1;
    page += n;
  });
  return { starts, total: page };
};

const Impression = () => {
  const [data, setData] = useState({ profile: null, certifications: [], formation: null, entreprise: null, chantiers: [], journal: [], themes: [] });
  const [loading, setLoading] = useState(true);

  const periodesAlternance = usePeriodesAlternance();
  const { content: avantPropos } = useAvantPropos();
  const { remerciements: REMERCIEMENTS, introduction: INTRODUCTION, mission: MISSION, note_examens: NOTE_EXAMENS } = avantPropos;
  // ?tout dans l'adresse : tout le dossier est coché d'emblée
  const toutCoche = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('tout');
  const [selection, setSelection] = useState({
    avantPropos: true,
    profil: true,
    formation: true,
    entreprise: true,
    chantiers: toutCoche,
    themes: toutCoche,
    competences: toutCoche,
    conclusion: true
  });

  // Mise en page mesurée : chaque page est ajustée à la feuille A4 (voir paginate),
  // et le sommaire / la numérotation suivent le nombre réel de feuilles.
  const docRef = useRef(null);
  const [pageLayout, setPageLayout] = useState(null);

  const [selectedChantierIds, setSelectedChantierIds] = useState([]);
  const [selectedThemeIds, setSelectedThemeIds] = useState([]);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [
          resProfile,
          resCerts,
          resForm,
          resEnt,
          resProjects,
          resJournals,
          resThemes
        ] = await Promise.all([
          supabase.from('profiles').select('*').maybeSingle(),
          supabase.from('certifications').select('*'),
          supabase.from('formation_profile').select('*').maybeSingle(),
          supabase.from('company_profile').select('*').maybeSingle(),
          supabase.from('chantiers').select('*').order('created_at', { ascending: false }),
          supabase.from('journal_entries').select('*'),
          supabase.from('themes').select('*').order('created_at', { ascending: true })
        ]);

        setData({
          profile: resProfile.data,
          certifications: resCerts.data || [],
          formation: resForm.data,
          entreprise: resEnt.data,
          chantiers: resProjects.data || [],
          journal: resJournals.data || [],
          themes: resThemes.data || []
        });

        if (resProjects.data) {
          setSelectedChantierIds(resProjects.data.map(c => c.id));
        }
        if (resThemes.data) {
          setSelectedThemeIds(resThemes.data.map(t => t.id));
        }
      } catch (err) {
        console.error("Error fetching all data for print:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    const run = async () => {
      const doc = docRef.current;
      if (!doc) return;
      try { await document.fonts?.ready; } catch { /* polices indisponibles : on mesure quand même */ }
      const imgs = [...doc.querySelectorAll('img')].filter(img => !img.complete);
      await Promise.race([
        Promise.all(imgs.map(img => new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }))),
        new Promise(r => setTimeout(r, 5000)),
      ]);
      if (cancelled || !docRef.current) return;
      setPageLayout(paginate(docRef.current));
    };
    const t = setTimeout(run, 50);
    return () => { cancelled = true; clearTimeout(t); };
  }, [loading, selection, selectedChantierIds, selectedThemeIds]);

  if (loading || !data.profile) return <div className="loading-print">Génération du book technique...</div>;

  const profile = data.profile;
  const formation = data.formation || {};
  const entreprise = { ...DEFAULT_COMPANY, ...data.entreprise, ...(data.entreprise?.presentation || {}) };
  const chantiersSelectionnes = data.chantiers.filter(c => selectedChantierIds.includes(c.id));
  
  const sections = profile.sections || [];
  const formSections = formation.sections || [];
  const entSections = entreprise.sections || DEFAULT_COMPANY.sections;
  const entPage = (n) => entSections.filter(s => (s.page || 1) === n);
  const entPagesCount = Math.max(1, ...entSections.map(s => s.page || 1), entreprise.map_page || 2); // + page de la carte
  const avatarStyle = profile.avatar_style || { scale: 1, x: 0, y: 0 };

  // --- Sommaire intelligent + pagination X/Y (selon la sélection) ---
  const selectedSet = new Set(selection.chantiers ? selectedChantierIds : []);
  // Arborescence des chantiers sélectionnés (parents inclus si un enfant est coché)
  const orderedChantierRows = buildHierarchy(data.chantiers).filter(row =>
    selectedSet.has(row.id) ||
    (row.isParent && data.chantiers.some(c => c.parent_id === row.id && selectedSet.has(c.id)))
  );
  // Chantiers réellement imprimés = feuilles (sous-chantiers + chantiers indépendants), pas les groupes
  const leafRows = orderedChantierRows.filter(r => selectedSet.has(r.id) && !r.isParent);
  // Deux parties : les appels d'offres (pas encore de travaux), puis les chantiers
  const aoChantiers = leafRows.filter(isAppelOffre);
  const travauxChantiers = leafRows.filter(r => !isAppelOffre(r));
  const renderableChantiers = [...aoChantiers, ...travauxChantiers];
  const aoTocRows = orderedChantierRows.filter(r => !r.isParent && isAppelOffre(r));
  const travauxTocRows = orderedChantierRows.filter(r => !isAppelOffre(r) && (!r.isParent || travauxChantiers.some(c => c.parent_id === r.id)));
  const themesToPrint = selection.themes ? (data.themes || []).filter(t => selectedThemeIds.includes(t.id)) : [];

  // Compétences réalisées par chantier (depuis le journal) — pour la matrice récap
  const chantierCompsMap = {};
  (data.journal || []).forEach(entry => {
    let arr = entry.tasks;
    if (typeof arr === 'string') { try { arr = JSON.parse(arr); } catch { arr = []; } }
    if (!Array.isArray(arr)) arr = [];
    arr.forEach(t => {
      if (t && t.chantier_id) {
        (Array.isArray(t.competences) ? t.competences : []).forEach(code => {
          const id = extractCompId(code);
          if (id) { (chantierCompsMap[t.chantier_id] = chantierCompsMap[t.chantier_id] || new Set()).add(id); }
        });
      }
    });
  });

  // Récap chantiers scindé en blocs de colonnes pour tenir sur l'A4
  const RECAP_CHUNK = 8;
  const chunkOf = (list) => { const out = []; for (let i = 0; i < list.length; i += RECAP_CHUNK) out.push(list.slice(i, i + RECAP_CHUNK)); return out; };
  const aoChunks = chunkOf(aoChantiers);
  const chantierChunks = chunkOf(travauxChantiers);
  const showRecapAO = selection.chantiers && aoChantiers.length > 0;
  const showRecapChantiers = selection.chantiers && travauxChantiers.length > 0;
  const showRecapThemes = themesToPrint.length > 0;

  const pagesRemerciements = selection.avantPropos ? 1 : 0;
  const pagesAvantPropos = selection.avantPropos ? 3 : 0; // introduction, mission, calendrier
  const pagesProfil = selection.profil ? 2 : 0;
  const pagesFormation = selection.formation ? 1 : 0;
  const pagesEntreprise = selection.entreprise ? entPagesCount + 1 : 0; // + organigramme
  const pagesChantiers = renderableChantiers.length * 2; // 2 pages / chantier
  const pagesRecapChantiers = (showRecapChantiers ? chantierChunks.length : 0) + (showRecapAO ? aoChunks.length : 0);
  const pagesRecapThemes = showRecapThemes ? 1 : 0;
  const themePageCount = (t) => (THEME_DOCS[t.id] ? THEME_DOCS[t.id].pages : 1);
  const pagesThemes = themesToPrint.reduce((n, t) => n + themePageCount(t), 0); // 1 page / thème (ou pages du document)
  const pagesComp = selection.competences ? 1 : 0;
  const pagesConclusion = selection.conclusion ? CONCLUSION_PAGES.length : 0;
  const hasAnySelection = (pagesAvantPropos + pagesProfil + pagesFormation + pagesEntreprise + pagesChantiers + pagesRecapChantiers + pagesRecapThemes + pagesThemes + pagesComp + pagesConclusion) > 0;

  // Page 1 = couverture (toujours), puis remerciements, sommaire (si sélection), contenu ensuite
  const sectionPages = {};
  let pageCursor = 2;
  if (pagesRemerciements) { sectionPages.remerciements = pageCursor; pageCursor += 1; }
  if (hasAnySelection) pageCursor += 1;
  if (pagesAvantPropos) {
    sectionPages.introduction = pageCursor;
    sectionPages.mission = pageCursor + 1;
    sectionPages.calendrier = pageCursor + 2;
    pageCursor += pagesAvantPropos;
  }
  if (pagesProfil) { sectionPages.profil = pageCursor; pageCursor += pagesProfil; }
  if (pagesFormation) { sectionPages.formation = pageCursor; pageCursor += pagesFormation; }
  if (pagesEntreprise) { sectionPages.entreprise = pageCursor; pageCursor += pagesEntreprise; }
  // Récap chantiers AVANT les pages chantiers
  const chantierPageMap = {};
  if (showRecapAO) { sectionPages.recapAO = pageCursor; pageCursor += aoChunks.length; }
  aoChantiers.forEach(r => { chantierPageMap[r.id] = pageCursor; pageCursor += 2; });
  if (showRecapChantiers) { sectionPages.recapChantiers = pageCursor; pageCursor += chantierChunks.length; }
  travauxChantiers.forEach(r => { chantierPageMap[r.id] = pageCursor; pageCursor += 2; });
  // Récap thèmes AVANT les pages thèmes
  if (pagesRecapThemes) { sectionPages.recapThemes = pageCursor; pageCursor += pagesRecapThemes; }
  const themePageMap = {};
  themesToPrint.forEach(t => { themePageMap[t.id] = pageCursor; pageCursor += themePageCount(t); });
  if (pagesComp) { sectionPages.competences = pageCursor; pageCursor += pagesComp; }
  if (pagesConclusion) { sectionPages.conclusion = pageCursor; pageCursor += pagesConclusion; }
  const totalPages = pageCursor - 1;
  // Numéro de page mesuré (feuilles réelles) quand la mise en page est faite, sinon estimation
  const pg = (id, fallback) => (pageLayout && pageLayout.starts[id]) || fallback;

  // Numérotation séquentielle des thèmes IMPRIMÉS (si on en saute un, les suivants se renumérotent)
  const themeNumberMap = {};
  themesToPrint.forEach((t, i) => { themeNumberMap[t.id] = i + 1; });

  // Sommaire cliquable : défile vers la page voulue (aperçu écran)
  const goToPage = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderTimeline = (content) => (
    <div className="print-timeline">
      {(content || []).map((item, i) => (
        <div key={i} className="print-tl-item">
          <div className="print-tl-dot"></div>
          <div className="print-tl-content">
            <div className="print-tl-meta"><span className="p-date">{item.date_label}</span></div>
            <div className="print-tl-title">{item.title}</div>
            <div className="print-tl-desc">{item.description}</div>
          </div>
        </div>
      ))}
    </div>
  );

  const renderSkills = (groups) => (
    <div className="print-skills-wrap">
      {(groups || []).map((g, i) => (
        <div key={i} className="print-skill-group">
          <div className="p-skill-title">{g.title}</div>
          <div className="p-skill-pills">
            {(g.pills || []).map((p, pi) => <span key={pi} className="p-pill">{p}</span>)}
          </div>
        </div>
      ))}
    </div>
  );

  const renderLanguages = () => {
    const list = data.certifications.length > 0 ? data.certifications : [
      { titre: 'Français', niveau: 'NATIF' },
      { titre: 'Allemand', niveau: 'B2 - C1' },
      { titre: 'Anglais', niveau: 'COURANT' }
    ];
    return (
      <div className="p-languages-list">
        {list.map((l, i) => {
           const getPct = (lvl) => {
             const s = lvl?.toUpperCase() || '';
             if (s.includes('NATIF')) return 100;
             if (s.includes('C1')) return 88;
             if (s.includes('B2')) return 72;
             if (s.includes('COURANT')) return 85;
             return 50;
           };
           return (
            <div key={i} className="p-lang-row">
              <div className="p-lang-head"><span className="l-name">{l.titre}</span><span className="l-lvl">{l.niveau}</span></div>
              <div className="p-lang-bar"><div className="fill" style={{ width: `${getPct(l.niveau)}%` }}></div></div>
            </div>
           );
        })}
      </div>
    );
  };

  const renderOrgNode = (node, depth = 0) => {
    if (!node) return null;
    return (
      <div className="print-org-node-wrap" key={node.name + depth}>
        <div className={`print-org-card ${node.isUser || node.name?.includes('ZOÉ') ? 'user-highlight' : ''}`}>
          <div className="org-name">{node.name}</div>
          <div className="org-role">{node.role}</div>
        </div>
        {node.children && node.children.length > 0 && (
          <div className="print-org-children">
            {node.children.map(child => renderOrgNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  // Carte des implantations (page choisie par map_page)
  const renderEntMap = () => (
                    <div className="print-card" style={{ padding: '18px 22px' }}>
                      <div className="p-card-head"><MapPin size={20}/> <span>Implantations nationales</span></div>
                      <div className="print-national-map">
                         <img src="/carte-sogea-environnement.webp" alt="Carte France SOGEA" style={{ width: '100%', maxHeight: '170px', objectFit: 'contain', borderRadius: '12px' }} />
                      </div>
                      <div className="map-legend-print" style={{ borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '10px' }}>
                         <div className="leg-item"><div className="dot" style={{ background: '#E63946 !important' }}></div> <span>90 implantations · 5 directions régionales</span></div>
                      </div>
                    </div>
  );

  const renderSection = (s) => {
    const getIcon = () => {
      const t = s.title?.toLowerCase() || '';
      if (t.includes('formation')) return <BookOpen size={20} />;
      if (t.includes('expérience')) return <Clock size={20} />;
      if (t.includes('compétence') || t.includes('certif')) return <Award size={20} />;
      if (t.includes('langue')) return <ExternalLink size={20} />;
      if (t.includes('activité')) return <Star size={20} />;
      return <Star size={20} />;
    };
    const isLang = s.title?.toLowerCase().includes('langue') || s.id === 'lang';
    return (
      <div key={s.id} className="print-card">
        <div className="p-card-head">{getIcon()} <span>{s.title}</span></div>
        {isLang ? renderLanguages() :
         ENTREPRISE_BLOCK_TYPES.includes(s.type) ? <EntrepriseBlock section={s} /> :
         s.type === 'TEXT' ? <p className="p-card-text">{s.content}</p> :
         s.type === 'TIMELINE' ? renderTimeline(s.content) : renderSkills(s.groups)}
      </div>
    );
  };

  const groupJournalEntries = (entries) => {
    const grouped = [];
    if (!entries) return grouped;
    const sorted = [...entries].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    sorted.forEach(entry => {
      const last = grouped[grouped.length - 1];
      if (last && last.content === entry.content && (last.competence_id === entry.competence_id || last.competences === entry.competences)) {
        last.endDate = entry.date;
      } else {
        grouped.push({ ...entry, startDate: entry.date, endDate: entry.date });
      }
    });
    return grouped;
  };

  const renderChantierPage = (c) => {
    try {
      // Intervenants et dates du marché repris du lot quand le sous-chantier ne les précise pas
      const lot = withLotDefaults(c, findParent(c, data.chantiers));
      const frDate = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : null);
      // Correct Journal Task Extraction
      const journalTasks = [];
      (data.journal || []).forEach(entry => {
        let tasksArr = entry.tasks;
        if (typeof tasksArr === 'string') {
          try { tasksArr = JSON.parse(tasksArr); } catch(e) { tasksArr = []; }
        }
        if (Array.isArray(tasksArr)) {
          tasksArr.forEach(t => {
            if (t && String(t.chantier_id || '') === String(c.id)) {
              journalTasks.push({ ...t, date: entry.date });
            }
          });
        }
      });

      const groupedJournal = groupJournalEntries(journalTasks);

      // Compétences réellement mobilisées (depuis le journal), groupées par catégorie
      const realizedIds = new Set();
      journalTasks.forEach(t => {
        (Array.isArray(t.competences) ? t.competences : []).forEach(code => {
          const id = extractCompId(code);
          if (id) realizedIds.add(id);
        });
      });
      // Repli : si rien dans le journal, on prend les compétences cochées sur le chantier
      if (realizedIds.size === 0) {
        (c.competencesMobilisees || []).forEach(code => { const id = extractCompId(code); if (id) realizedIds.add(id); });
      }
      const realizedByCat = Object.entries(COMPETENCES_REF).map(([cat, data]) => ({
        cat,
        color: data.color,
        title: data.title,
        items: data.items.filter(it => realizedIds.has(it.id)),
      })).filter(g => g.items.length > 0);
      const realizedCount = realizedByCat.reduce((n, g) => n + g.items.length, 0);

      const ao = isAppelOffre(c);
      const statusInfo = STATUS_LABELS[c.status] || STATUS_LABELS[ao ? 'ao_en_cours' : 'chantier_en_cours'];
      const partLabel = ao ? "Mes appels d'offres" : 'Mes Chantiers';
      const hasValidCoords = Array.isArray(c.coordinates) && c.coordinates.length === 2 && !isNaN(c.coordinates[0]) && !isNaN(c.coordinates[1]);

      return (
        <React.Fragment key={c.id}>
          {/* PAGE 1: HEADER + MAP + INFO */}
          <div className="print-page-wrap p-ch p-ch-1" id={`pg-ch-${c.id}`}>
            <div className="p-header-top">
               <div className="p-header-left">
                  <div className="p-company-logo">SOGEA</div>
                  <div className="p-eyebrow">UNE ENTITÉ DE VINCI CONSTRUCTION</div>
               </div>
            </div>

            <div className="p-chantier-header-extended">
              <div className="p-header-left">
                <SiteLink path={`/chantiers?id=${c.id}`} label="Ce chantier sur le site" />
                <h1 className="p-chantier-title-main">{c.nom || "Sans nom"}</h1>
                <div className="p-address-row">
                  <MapPin size={14} color="var(--accent)" />
                  <span>{c.lieu} {hasValidCoords ? `(${c.coordinates[0].toFixed(6)}, ${c.coordinates[1].toFixed(6)})` : ""}</span>
                </div>
                <div className="p-meta-chips-row">
                  <div className="p-meta-chip"><Briefcase size={12}/> <span>{c.typeProjet || "Sous-traitant – suivi de chantier"}</span></div>
                  <div className="p-meta-chip"><User size={12}/> <span>{c.conducteurTravaux ? `Conducteur de travaux : ${c.conducteurTravaux}` : 'Conducteur non assigné'}</span></div>
                </div>
                <div className="p-status-badge" style={{ background: `${statusInfo[1]}`, color: statusInfo[2] }}>{statusInfo[0]}</div>
              </div>
              <div className="p-header-right-photo">
                {c.photo_principale ? (
                  <div className="p-main-photo-frame">
                     <img src={c.photo_principale} style={{
                       transform: c.photo_principale_style ? `scale(${c.photo_principale_style.scale || 1}) translate(${c.photo_principale_style.x || 0}px, ${c.photo_principale_style.y || 0}px)` : 'none',
                       transformOrigin: 'center'
                     }} />
                  </div>
                ) : <div className="p-no-photo">Pas de photo</div>}
              </div>
            </div>

            {/* COMPÉTENCES MOBILISÉES — en tête de page, visibles au premier coup d'œil */}
            <div className="print-card p-comp-top">
              <div className="p-card-head"><Award size={18}/> <span>Compétences mobilisées ({realizedCount})</span></div>
              {realizedByCat.length > 0 ? (
                <div className="p-comp-cats">
                  {realizedByCat.map(g => (
                    <div key={g.cat} className="p-comp-cat" style={{ borderLeft: `4px solid ${g.color}` }}>
                      <div className="p-comp-cat-title">{g.title}</div>
                      <div className="p-comp-pills">
                        {g.items.map(it => (
                          <span key={it.id} className="p-comp-pill" style={{ background: `${g.color}33`, borderColor: g.color }}>
                            <strong>{it.id}</strong> {it.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="p-card-text" style={{ opacity: 0.6 }}>Aucune compétence enregistrée pour ce chantier.</p>
              )}
            </div>

            <div className="p-large-map-section">
               {hasValidCoords ? (
                 <MapContainer 
                   center={c.coordinates} 
                   zoom={18} 
                   zoomControl={false} 
                   dragging={false} 
                   scrollWheelZoom={false}
                   doubleClickZoom={false}
                   style={{ width: '100%', height: '100%', borderRadius: '32px' }}
                 >
                   <TileLayer
                     url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                     attribution='&copy; Esri'
                   />
                   <Marker position={c.coordinates} />
                   <PrintMapUpdater center={c.coordinates} />
                 </MapContainer>
               ) : (
                 <div className="p-map-placeholder-satellite">
                    <div className="p-map-marker-center"></div>
                    <div className="p-map-info-overlay">VUE SATELLITE DU CHANTIER (COORDONNÉES N/C)</div>
                 </div>
               )}
            </div>

            <div className="p-cards-grid-4">
               <div className="print-card">
                  <div className="p-card-head"><Clock size={18}/> <span>{ao ? "Appel d'offres" : 'Chronologie'}</span></div>
                  {ao ? (
                    <div className="p-data-table-mini">
                       <div className="p-dt-row"><span>REMISE DES OFFRES</span><strong>{frDate(lot.dates.appelOffre) || "Non renseigné"}</strong></div>
                       <div className="p-dt-row"><span>RÉSULTAT</span><strong>{statusInfo[0].replace("APPEL D'OFFRES ", '').toLowerCase().replace(/^./, m => m.toUpperCase())}</strong></div>
                       <div className="p-dt-row"><span>TRAVAUX</span><strong>{c.status === 'ao_perdu' || c.status === 'perdu' ? 'Marché non attribué à Sogea' : 'Pas encore attribués : pas de dates de travaux'}</strong></div>
                    </div>
                  ) : (
                  <div className="p-data-table-mini">
                     <div className="p-dt-row"><span>APPEL D'OFFRE</span><strong>{frDate(lot.dates.appelOffre) || "Non renseigné"}</strong></div>
                     <div className="p-dt-row"><span>ATTRIBUÉ LE</span><strong>{frDate(lot.dates.gagne) || "-"}</strong></div>
                     <div className="p-dt-row"><span>DÉBUT</span><strong>{frDate(c.datesChantier?.debut) || "-"}</strong></div>
                     <div className="p-dt-row"><span>FIN</span><strong>{frDate(c.datesChantier?.fin) || "-"}</strong></div>
                  </div>
                  )}
               </div>
               <div className="print-card">
                  <div className="p-card-head"><Award size={18}/> <span>Mon Rôle</span></div>
                  <p className="p-card-text">{c.roleApprenti || "Rôle non défini"}</p>
               </div>
               <div className="print-card">
                  <div className="p-card-head"><Building2 size={18}/> <span>Intervenants</span></div>
                  <div className="p-data-table-mini">
                     <div className="p-dt-row"><span>MOA</span><strong>{lot.values.maitreOuvrage || "-"}</strong></div>
                     <div className="p-dt-row"><span>MOE</span><strong>{lot.values.maitreOeuvre || "-"}</strong></div>
                     <div className="p-dt-row"><span>CSPS</span><strong>{lot.values.csps || "-"}</strong></div>
                     <div className="p-dt-row"><span>CT</span><strong>{lot.values.controleTechnique || "-"}</strong></div>
                     <div className="p-dt-row"><span>MARCHÉ</span><strong>{lot.values.marche || "-"}</strong></div>
                     {(c.sous_traitants || []).filter(st => st.nom?.trim()).map((st, i) => (
                       <div key={`st-${i}`} className="p-dt-row"><span>{i === 0 ? 'SOUS-TRAITANTS' : ''}</span><strong>{st.nom}{st.prestation ? ` (${st.prestation})` : ''}</strong></div>
                     ))}
                  </div>
               </div>
               <div className="print-card">
                  <div className="p-card-head"><Star size={18}/> <span>Description Technique</span></div>
                  <div className="p-card-text-small">
                     {lot.description.projet ? (
                       <div dangerouslySetInnerHTML={{ __html: String(lot.description.projet).replace(/\\n/g, '<br/>') }} />
                     ) : "Aucune description technique renseignée."}
                  </div>
               </div>
            </div>
            <div className="page-context-footer">{partLabel} — {c.nom}</div>
            <div className="page-number-footer"></div>
          </div>

          {/* PAGE 2: GALLERY, SKILLS, JOURNAL & CHECKLISTS */}
          <div className="print-page-wrap p-ch p-ch-2">
             <div className="p-cards-grid-mixed">
                <div className="p-mixed-col">
                   {c.illustrations && c.illustrations.length > 1 && (
                     <div className="print-card">
                        <div className="p-card-head"><Globe size={18}/> <span>Galerie (suite)</span></div>
                        <div className="p-gallery-preview-mini">
                           <img src={c.illustrations[1].url} style={{ width: '100%', borderRadius: '10px' }} />
                        </div>
                     </div>
                   )}
                </div>
                <div className="p-mixed-col">
                   {c.illustrations && c.illustrations.length > 0 && (
                     <div className="print-card">
                        <div className="p-card-head"><Globe size={18}/> <span>Galerie Visuelle</span></div>
                        <div className="p-gallery-preview-mini">
                           <img src={c.illustrations[0].url} style={{ width: '100%', borderRadius: '10px' }} />
                        </div>
                     </div>
                   )}
                   {groupedJournal.length > 0 && (
                     <div className="print-card">
                        <div className="p-card-head"><List size={18}/> <span>Journal de tâche</span></div>
                        <div className="p-journal-list-mini">
                           {groupedJournal.map((j, idx) => (
                             <div key={idx} className="p-journal-item-mini">
                                <div className="p-journal-date-box">
                                   DU {new Date(j.startDate).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} AU {new Date(j.endDate).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
                                </div>
                                <div className="p-journal-desc-box">
                                   <strong>{j.content}</strong>
                                   {(j.competence_id || j.competences) && <div className="p-journal-comp-badge">{j.competence_id || (Array.isArray(j.competences) ? j.competences[0] : j.competences)}</div>}
                                </div>
                             </div>
                           ))}
                        </div>
                     </div>
                   )}
                </div>
             </div>

             <div className="p-checklists-row">
                {Object.values(CHECKLIST_SECTIONS).map((section, sidx) => (
                  <div key={sidx} className="print-card checklist-card">
                     <div className="p-card-head-mini">{section.title.toUpperCase()}</div>
                     <ul className="p-checklist-dots">
                        {section.items.map((item, iidx) => (
                          <li key={iidx}>• {item}</li>
                        ))}
                     </ul>
                  </div>
                ))}
             </div>
             <div className="page-context-footer">{partLabel} — {c.nom}</div>
             <div className="page-number-footer"></div>
          </div>
        </React.Fragment>
      );
    } catch (error) {
      console.error("Error rendering chantier page:", error);
      return <div className="print-page-wrap">Erreur lors de la génération de la page du chantier {c.nom}</div>;
    }
  };

  // Tableau officiel U61 (Annexe 12) — version impression
  const renderCompetencesU61 = () => (
    <div className="print-page-wrap p-comp-table-page" id="pg-competences">
      <div className="competences-header-text">
        <SiteLink path="/competences" label="Les compétences sur le site" />
        <h1>Annexe 12 - BTS « BÂTIMENT » - Épreuve U61 SUIVI DE CHANTIER – SESSION 2027</h1>
        <h2>Fiche de cadrage et de suivi de période en entreprise (apprentissage)</h2>
      </div>
      <table className="competences-table">
        <colgroup>
          <col style={{ width: '9%' }} />
          <col style={{ width: '23%' }} />
          <col style={{ width: '4%' }} />
          <col style={{ width: '4%' }} />
          <col style={{ width: '4%' }} />
          <col style={{ width: '6%' }} />
          <col style={{ width: '6%' }} />
          <col style={{ width: '6%' }} />
          <col style={{ width: '6%' }} />
          <col style={{ width: '7%' }} />
          <col style={{ width: '12.5%' }} />
          <col style={{ width: '12.5%' }} />
        </colgroup>
        <thead>
          <tr>
            <th colSpan="2" className="table-header-left">
              <div className="etablissement-info">
                <span>Etablissement : <strong>SOGEA EST BTP</strong></span>
                <span>Ville : <em>KRAUTERGERSHEIM</em></span>
              </div>
              <div className="nom-prenom-info">
                <span>Nom : <strong>LUCAS</strong></span>
                <span>Prénom : <strong>Zoé</strong></span>
              </div>
            </th>
            <th colSpan="3" className="text-center">DEBUT</th>
            <th colSpan="4" className="text-center">FIN<br/><span className="sub-th">de stage ou apprentissage</span></th>
            <th className="text-center">A compléter<br/>par :</th>
            <th className="text-center">ATTESTATION DE DEBUT<br/><span className="sub-th">(d'apprentissage)</span></th>
            <th className="text-center">ATTESTATION DE FIN<br/><span className="sub-th">(d'apprentissage)</span></th>
          </tr>
          <tr className="sub-headers">
            <th colSpan="2" className="text-center">Compétences observables ou mobilisables qui doivent être présentées par le candidat pour l'épreuve U61.</th>
            <th className="col-n">Non faisable<br/><strong>N</strong></th>
            <th className="col-o">Observable<br/><strong>O</strong></th>
            <th className="col-r">Réalisable<br/><strong>R</strong></th>
            <th className="col-fin">n'a pas été confronté au problème</th>
            <th className="col-fin">a entendu son tuteur en parler</th>
            <th className="col-fin">a assisté son tuteur dans cette tâche</th>
            <th className="col-fin">est intervenu en autonomie</th>
            <th></th><th></th><th></th>
          </tr>
        </thead>
        <tbody>
          {/* C2 */}
          <tr>
            <td rowSpan="4" className="bg-c2 cat-cell"><strong>C2</strong><br/>Exprimer techniquement le besoin du client</td>
            <td><strong>C2.1 Recueillir</strong> les données</td>
            <td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td>
            <td rowSpan="8" className="text-center bold-text">Tuteur entreprise</td>
            <td rowSpan="8" className="signature-cell">
              <div style={{ fontSize: '11px', lineHeight: '1.4', textAlign: 'left' }}>
                Accueil et présentation à l'agence réalisé au démarrage, suivi d'un accueil sécurité avec la RSE sur les attendus de l'entreprise.<br/><br/>
                Dans un premier temps Zoé réalisera des études et assistera les conducteurs de travaux dans les préparations de chantier.<br/><br/>
                Dans un 2ème temps Zoé participera +/- en autonomie aux suivis et organisation de chantier de petite et grande importance en fonction de ses acquis et de la complexité des chantiers.<br/><br/>
                <strong>Benoît HERTZOG chef de secteur</strong><br/>Le 06/02/2026
              </div>
            </td>
            <td rowSpan="8" className="signature-cell"></td>
          </tr>
          <tr><td><strong>C2.2 Traduire</strong> techniquement le besoin</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr><td><strong>C2.3 Présenter</strong> et <strong>justifier</strong> les solutions proposées</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr><td><strong>C2.4 Proposer</strong> des variantes techniques</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>

          {/* C15 */}
          <tr>
            <td rowSpan="4" className="bg-c15 cat-cell"><strong>C15</strong><br/>Gérer les dépenses et les recettes d'un chantier</td>
            <td><strong>C15.1 Établir</strong> l'avancement des travaux y compris les travaux modificatifs</td>
            <td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td>
          </tr>
          <tr><td><strong>C15.2 Établir</strong> une situation de travaux y compris les travaux modificatifs</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr><td><strong>C15.3 Valider</strong> les factures des fournisseurs (bons de livraison – factures)</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr><td><strong>C15.4 Récupérer</strong> et <strong>saisir</strong> les coûts réels des dépenses</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>

          {/* C16 */}
          <tr>
            <td rowSpan="9" className="bg-c16 cat-cell"><strong>C16</strong><br/>Conduire les travaux en phase de gros œuvre</td>
            <td><strong>C16.1 Analyser</strong> les écarts sur la base des tableaux de bord établis</td>
            <td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td>
            <td rowSpan="4" className="text-center bold-text">Apprenti</td>
            <td rowSpan="4" className="signature-cell"><div style={{ fontSize: '11px', textAlign: 'center' }}>Le 06.02.26<br/><br/><em>(Signature)</em></div></td>
            <td rowSpan="4" className="signature-cell"></td>
          </tr>
          <tr><td><strong>C16.2 Contrôler</strong> l'exécution des ouvrages y compris les interfaces entre les corps d'états.</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr><td><strong>C16.3 Adapter</strong> les moyens en main d'œuvre et en matériel</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr><td><strong>C16.4 Planifier</strong> et <strong>coordonner</strong> des interventions et des approvisionnements</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr>
            <td><strong>C16.5 Mettre à jour</strong> l'avancement des travaux et <strong>établir</strong> les mesures correctives.</td>
            <td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td>
            <td rowSpan="5" className="text-center bold-text">Entreprise</td>
            <td rowSpan="5" className="signature-cell"><div style={{ fontSize: '10px', textAlign: 'center' }}>Le 06.02.2026<br/><br/><strong>SOGEA EST BTP</strong><br/>Route de Krautersheim<br/>67880 KRAUTERGERSHEIM</div></td>
            <td rowSpan="5" className="signature-cell"></td>
          </tr>
          <tr><td><strong>C16.6 Gérer</strong> les imprévus.</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr><td><strong>C16.7 Compléter</strong> les documents du chantier (PPSPS, PAJ, fiches,...)</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr><td><strong>C16.8 Vérifier</strong> la conformité des équipements, matériaux et matériels livrés</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
          <tr><td><strong>C16.9 Faire respecter</strong> les dispositions d'hygiène, de sécurité et de protection de l'environnement.</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>

          {/* C18 */}
          <tr>
            <td rowSpan="2" className="bg-c18 cat-cell"><strong>C18</strong><br/>Assurer la coordination avec les intervenants du chantier</td>
            <td><strong>C18.1 Planifier</strong> et <strong>coordonner</strong> les interventions des corps d'état.</td>
            <td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td>
            <td rowSpan="2" className="text-center bold-text text-sm">Centre de formation</td>
            <td rowSpan="2" className="signature-cell center-bold">ROUSSEY FREDERIC</td>
            <td rowSpan="2" className="signature-cell text-xs">(nom, remarques et signature du responsable du suivi du centre de formation)</td>
          </tr>
          <tr><td><strong>C18.2 Conduire</strong> une réunion de travail</td><td></td><td></td><td className="text-center bold-text">R</td><td></td><td></td><td></td><td></td></tr>
        </tbody>
      </table>
      <div className="competences-footer" style={{ marginTop: '12px', fontSize: '10px', fontStyle: 'italic', opacity: 0.7 }}>
        Document à renvoyer par l'entreprise au centre de formation en début de stage, et une seconde copie en fin de stage.
      </div>
      <div className="page-context-footer">Compétences — Tableau U61</div>
      <div className="page-number-footer"></div>
    </div>
  );

  // Page d'un thème d'étude
  const renderThemePage = (theme) => {
    const doc = THEME_DOCS[theme.id];
    if (doc) {
      const docComps = sortCompetences(theme.competences);
      const showBands = docComps.length > 0 && doc.head && doc.foot;
      return (
        <React.Fragment key={theme.id}>
          {themeDocPages(doc).map((src, i) => (
            <div className="print-page-wrap p-docpage" key={`${theme.id}-${i}`} id={i === 0 ? `pg-theme-${theme.id}` : undefined}>
              {i === 0 && (
                <div className="p-docpage-link">
                  <SiteLink path={`/themes?id=${theme.id}`} label={`Thème N°${themeNumberMap[theme.id] || ''} sur le site`} />
                </div>
              )}
              <div className="p-docpage-frame">
                <img src={src} alt={`${theme.title} — page ${i + 1}`} />
                {showBands && i === 0 && <DocCompBand rows={doc.head} label="COMPÉTENCES VISÉES :" comps={docComps} />}
                {showBands && <DocCompBand rows={doc.foot} label="COMPÉTENCES ACQUISES :" comps={docComps} small />}
                {/* Le pied de page des documents Word indique "U42" : l'épreuve est l'U61 */}
                <div className="p-docfoot-fix" style={{ left: `${(74 / DOC_PAGE.w) * 100}%`, width: `${(30 / DOC_PAGE.w) * 100}%`, top: `${(1214 / DOC_PAGE.h) * 100}%`, height: `${(18 / DOC_PAGE.h) * 100}%` }}>U61</div>
              </div>
            </div>
          ))}
        </React.Fragment>
      );
    }
    const comps = theme.competences || [];
    const linkedCh = data.chantiers.find(c => c.id === theme.chantier_id);
    return (
      <div className="print-page-wrap" key={theme.id} id={`pg-theme-${theme.id}`}>
        <div className="p-header-top">
          <div className="p-header-left">
            <div className="p-company-logo">SOGEA</div>
            <div className="p-eyebrow">THÈME D'ÉTUDE · THÈME N°{themeNumberMap[theme.id] || ''}</div>
          </div>
        </div>
        <SiteLink path={`/themes?id=${theme.id}`} label="Ce thème sur le site" />
        <h1 className="p-chantier-title-main" style={{ marginBottom: '8px' }}>Thème N°{themeNumberMap[theme.id] || ''} — {theme.title}</h1>
        {linkedCh && (
          <div className="p-address-row" style={{ marginBottom: '14px' }}>
            <Building2 size={14} color="var(--accent)" /> <span>Chantier associé : {linkedCh.nom}</span>
          </div>
        )}
        {comps.length > 0 && (
          <div className="print-card p-comp-top" style={{ marginBottom: '1.2rem' }}>
            <div className="p-card-head"><Award size={18} /> <span>Compétences visées</span></div>
            <div className="p-comp-pills" style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {comps.map(code => {
                let color = '#cccccc';
                Object.values(COMPETENCES_REF).forEach(g => { if (g.items.find(it => it.id === code)) color = g.color; });
                return <span key={code} className="p-comp-pill" style={{ background: `${color}33`, borderColor: color }}><strong>{code}</strong></span>;
              })}
            </div>
          </div>
        )}
        {(theme.sections || []).map(sec => (
          <div className="print-card" key={sec.id}>
            <div className="p-card-head"><FileText size={18} /> <span>{sec.title}</span></div>
            {String(sec.text || '').split('\n').map((p, i) => (
              <p className="p-card-text" key={i} style={{ margin: '2px 0' }}>{p}</p>
            ))}
            {(sec.images || []).length > 0 && (
              <div className="p-theme-imgs">
                {sec.images.slice(0, 3).map(img => <img key={img.id} src={img.url} alt={img.caption || ''} />)}
              </div>
            )}
          </div>
        ))}
        <div className="page-context-footer">Thèmes — {theme.title}</div>
        <div className="page-number-footer"></div>
      </div>
    );
  };

  // Matrice récap : compétences (lignes) × entités (colonnes numérotées), ✓ coloré
  const renderRecapMatrix = (columns, compsOf, title, contextLabel, keyId, domId) => (
    <div className="print-page-wrap p-comp-table-page" key={keyId} id={domId}>
      <div className="competences-header-text">
        <h1>{title}</h1>
      </div>

      {/* Légende : numéro → nom complet */}
      <div className="recap-legend">
        {columns.map((col, i) => (
          <div className="recap-legend-item" key={col.id}>
            <span className="recap-legend-num">{i + 1}</span>
            <span className="recap-legend-name">{col.label}</span>
          </div>
        ))}
      </div>

      <table className="recap-table">
        <colgroup>
          <col style={{ width: '46%' }} />
          {columns.map(c => <col key={c.id} />)}
        </colgroup>
        <thead>
          <tr>
            <th className="recap-comp-col">Compétences U61</th>
            {columns.map((col, i) => (
              <th key={col.id} className="recap-num-th">{i + 1}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(COMPETENCES_REF).map(([cat, cdata]) => (
            <React.Fragment key={cat}>
              <tr className="recap-cat-row" style={{ background: `${cdata.color}55` }}>
                <td colSpan={columns.length + 1}>{cdata.title}</td>
              </tr>
              {cdata.items.map(it => (
                <tr key={it.id}>
                  <td className="recap-comp-col"><strong>{it.id}</strong> {it.label}</td>
                  {columns.map(col => {
                    const has = compsOf(col.id)?.has(it.id);
                    return (
                      <td key={col.id} style={{ textAlign: 'center' }}>
                        {has ? <span className="recap-x" style={{ background: cdata.color }}>✓</span> : <span style={{ opacity: 0.25 }}>–</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
      <div className="page-context-footer">{contextLabel}</div>
      <div className="page-number-footer"></div>
    </div>
  );

  return (
    <div className="impression-page">
      <div className="impression-sidebar no-print">
        <div className="sidebar-header">
           <h2 style={{ fontFamily: 'Playfair Display, serif', fontStyle: 'italic', fontSize: '22px' }}>Dossier</h2>
           <p>Prêt pour l'export</p>
        </div>
        <div className="selection-list">
           <label className="select-item"><input type="checkbox" checked={selection.avantPropos} onChange={e => setSelection({...selection, avantPropos: e.target.checked})} /><span>Avant-propos (remerciements, intro, mission, calendrier)</span></label>
           <label className="select-item"><input type="checkbox" checked={selection.profil} onChange={e => setSelection({...selection, profil: e.target.checked})} /><span>Mon Profil</span></label>
           <label className="select-item"><input type="checkbox" checked={selection.formation} onChange={e => setSelection({...selection, formation: e.target.checked})} /><span>Ma Formation</span></label>
           <label className="select-item"><input type="checkbox" checked={selection.entreprise} onChange={e => setSelection({...selection, entreprise: e.target.checked})} /><span>Mon Entreprise</span></label>
           <label className="select-item"><input type="checkbox" checked={selection.chantiers} onChange={e => setSelection({...selection, chantiers: e.target.checked})} /><span>Mes Chantiers</span></label>
           <label className="select-item"><input type="checkbox" checked={selection.themes} onChange={e => setSelection({...selection, themes: e.target.checked})} /><span>Thèmes d'étude</span></label>
           <label className="select-item"><input type="checkbox" checked={selection.competences} onChange={e => setSelection({...selection, competences: e.target.checked})} /><span>Compétences (Tableau U61)</span></label>
                <label className="select-item"><input type="checkbox" checked={selection.conclusion} onChange={e => setSelection({...selection, conclusion: e.target.checked})} /><span>Conclusion (bilan et projet professionnel)</span></label>
        </div>

        {selection.chantiers && (
          <div className="chantiers-selector">
             <div className="sel-head">
                <span>SÉLECTION DES PROJETS</span>
                <div className="sel-head-actions">
                  <button onClick={() => setSelectedChantierIds(data.chantiers.map(c => c.id))}>TOUT</button>
                  <button onClick={() => setSelectedChantierIds([])}>AUCUN</button>
                </div>
             </div>
             <div className="sel-list">
                {buildHierarchy(data.chantiers).map(c => (
                  <label key={c.id} className={`sel-chantier-item ${c.depth === 1 ? 'is-sub' : ''} ${c.isParent ? 'is-parent' : ''}`}>
                    <input
                      type="checkbox"
                      checked={selectedChantierIds.includes(c.id)}
                      onChange={e => {
                        if (e.target.checked) {
                          // cocher un parent coche aussi ses sous-chantiers
                          const ids = c.isParent
                            ? [c.id, ...data.chantiers.filter(x => x.parent_id === c.id).map(x => x.id)]
                            : [c.id];
                          setSelectedChantierIds([...new Set([...selectedChantierIds, ...ids])]);
                        } else {
                          const ids = c.isParent
                            ? new Set([c.id, ...data.chantiers.filter(x => x.parent_id === c.id).map(x => x.id)])
                            : new Set([c.id]);
                          setSelectedChantierIds(selectedChantierIds.filter(id => !ids.has(id)));
                        }
                      }}
                    />
                    <span>{c.numero ? `Nº ${c.numero} · ` : ''}{c.nom}</span>
                  </label>
                ))}
             </div>
          </div>
        )}

        {selection.themes && (data.themes || []).length > 0 && (
          <div className="chantiers-selector">
             <div className="sel-head">
                <span>SÉLECTION DES THÈMES</span>
                <div className="sel-head-actions">
                  <button onClick={() => setSelectedThemeIds((data.themes || []).map(t => t.id))}>TOUT</button>
                  <button onClick={() => setSelectedThemeIds([])}>AUCUN</button>
                </div>
             </div>
             <div className="sel-list">
                {(data.themes || []).map(t => (
                  <label key={t.id} className="sel-chantier-item">
                    <input
                      type="checkbox"
                      checked={selectedThemeIds.includes(t.id)}
                      onChange={e => {
                        if (e.target.checked) setSelectedThemeIds([...new Set([...selectedThemeIds, t.id])]);
                        else setSelectedThemeIds(selectedThemeIds.filter(id => id !== t.id));
                      }}
                    />
                    <span>{t.title}</span>
                  </label>
                ))}
             </div>
          </div>
        )}

        <button className="btn-print-action" onClick={() => window.print()}>IMPRIMER LE DOSSIER</button>
      </div>

      <div className="impression-preview">
        <div className="print-document" ref={docRef} style={{ '--total-pages': `"${pageLayout ? pageLayout.total : totalPages}"` }}>
          {/* PAGE DE GARDE (toujours présente) */}
          <div className="print-page-wrap p-cover">
            <div className="p-cover-accent"></div>

            {/* Bandeau de logos en haut de page */}
            <div className="p-cover-logos">
              <div className="p-cover-logo-card">
                <img src="/logo-sogea.png" alt="SOGEA" />
                <span className="p-cover-logo-sep"></span>
                <img src="/logo-ufa-corbusier.png" alt="UFA Le Corbusier" />
              </div>
            </div>

            <div className="p-cover-inner">
              <div className="p-cover-eyebrow">Rapport d'activités en milieu professionnel (C.R.A.M.P.)</div>
              <div className="p-cover-epreuve">Épreuve U61 — Suivi de chantier</div>
              <h1 className="p-cover-name">{formatCoverName(data.profile?.full_name || 'Zoé Lucas')}</h1>
              <div className="p-cover-rule"></div>
              <div className="p-cover-formation">BTS Bâtiment · Alternance</div>
              <div className="p-cover-year">2025 — 2027 · Session 2027</div>

              {data.profile?.avatar_url && (
                <div className="p-cover-portrait">
                  <img
                    src={data.profile.avatar_url}
                    alt={data.profile.full_name}
                    style={{ transform: avatarStyle ? `translate(-50%, -50%) translate(${avatarStyle.x || 0}px, ${avatarStyle.y || 0}px) scale(${avatarStyle.scale || 1})` : 'translate(-50%, -50%)' }}
                  />
                </div>
              )}

              <div className="p-cover-info">
                {COVER_INFO.map(item => (
                  <div className="p-cover-info-item" key={item.label}>
                    <span className="p-cover-info-label">{item.label}</span>
                    <span className="p-cover-info-value">{item.value}</span>
                    {item.sub && <span className="p-cover-info-sub">{item.sub}</span>}
                  </div>
                ))}
                <div className="p-cover-info-item p-cover-info-qr">
                  <img src="/qr-site.png" alt="QR code vers le site" />
                  <div>
                    <span className="p-cover-info-label">Version en ligne</span>
                    <span className="p-cover-info-sub">{COVER_SITE_URL.replace('.vercel.app', '')}<br />.vercel.app</span>
                  </div>
                </div>
              </div>
              <a className="p-cover-site" href={SITE_ORIGIN} target="_blank" rel="noreferrer">
                <span className="p-cover-site-title">Ce rapport existe aussi en version web, avec les mêmes informations</span>
                <span className="p-cover-site-url">↗ {COVER_SITE_URL}</span>
                <span className="p-cover-site-sub">Cliquez sur le lien : chaque partie du rapport renvoie aussi vers sa page du site</span>
              </a>
            </div>
          </div>

          {/* REMERCIEMENTS (avant le sommaire) */}
          {selection.avantPropos && (
            <div className="print-page-wrap p-ap-page" id="pg-remerciements">
              <div className="p-header-main" style={{ marginBottom: '2.5rem' }}>
                <div className="p-info-box">
                  <div className="p-eyebrow">AVANT-PROPOS</div>
                  <SiteLink path="/avant-propos" />
                  <h1 className="p-name">Remerciements</h1>
                </div>
              </div>
              <div className="p-ap-body">
                {REMERCIEMENTS.map((txt, i) => <p key={i} className="p-ap-text">{txt}</p>)}
              </div>
              <div className="page-context-footer">Remerciements</div>
              <div className="page-number-footer"></div>
            </div>
          )}

          {/* SOMMAIRE INTELLIGENT (généré selon la sélection) */}
          {hasAnySelection && (
            <div className="print-page-wrap p-toc-page">
              <div className="p-header-main" style={{ marginBottom: '1.25rem', paddingBottom: '1.25rem' }}>
                <div className="p-info-box">
                  <div className="p-eyebrow">DOSSIER TECHNIQUE U61</div>
                  <h1 className="p-name">Sommaire</h1>
                  <div className="p-sub">{data.profile?.full_name || 'ZOÉ LUCAS'} — BTS Bâtiment en alternance</div>
                </div>
              </div>
              <div className="p-toc-list">
                {sectionPages.introduction && (
                  <>
                    <div className="p-toc-row clickable" onClick={() => goToPage('pg-remerciements')}><span className="p-toc-label">Remerciements</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-remerciements', sectionPages.remerciements)}</span></div>
                    <div className="p-toc-row clickable" onClick={() => goToPage('pg-introduction')}><span className="p-toc-label">Introduction</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-introduction', sectionPages.introduction)}</span></div>
                    <div className="p-toc-row clickable" onClick={() => goToPage('pg-mission')}><span className="p-toc-label">Ma mission en entreprise</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-mission', sectionPages.mission)}</span></div>
                    <div className="p-toc-row clickable" onClick={() => goToPage('pg-calendrier')}><span className="p-toc-label">Calendrier d'alternance</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-calendrier', sectionPages.calendrier)}</span></div>
                  </>
                )}
                {sectionPages.profil && (
                  <div className="p-toc-row clickable" onClick={() => goToPage('pg-profil')}><span className="p-toc-label">Mon Profil</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-profil', sectionPages.profil)}</span></div>
                )}
                {sectionPages.formation && (
                  <div className="p-toc-row clickable" onClick={() => goToPage('pg-formation')}><span className="p-toc-label">Ma Formation</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-formation', sectionPages.formation)}</span></div>
                )}
                {sectionPages.entreprise && (
                  <div className="p-toc-row clickable" onClick={() => goToPage('pg-entreprise')}><span className="p-toc-label">Mon Entreprise</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-entreprise', sectionPages.entreprise)}</span></div>
                )}

                {/* Arborescence des chantiers (récap avant) */}
                {aoTocRows.length > 0 && (
                  <>
                    <div className="p-toc-section-head">Mes appels d'offres</div>
                    {sectionPages.recapAO && (
                      <div className="p-toc-row clickable" onClick={() => goToPage('pg-recap-ao')}><span className="p-toc-label">Récapitulatif des compétences</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-recap-ao', sectionPages.recapAO)}</span></div>
                    )}
                    {aoTocRows.map(row => (
                      <div key={row.id} className="p-toc-row toc-depth-0 clickable" onClick={() => goToPage(`pg-ch-${row.id}`)}>
                        <span className="p-toc-label">{row.nom}</span>
                        <span className="p-toc-dots"></span>
                        <span className="p-toc-page">p. {pg(`pg-ch-${row.id}`, chantierPageMap[row.id])}</span>
                      </div>
                    ))}
                  </>
                )}

                {travauxTocRows.length > 0 && (
                  <>
                    <div className="p-toc-section-head">Mes Chantiers</div>
                    {sectionPages.recapChantiers && (
                      <div className="p-toc-row clickable" onClick={() => goToPage('pg-recap-chantiers')}><span className="p-toc-label">Récapitulatif des compétences</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-recap-chantiers', sectionPages.recapChantiers)}</span></div>
                    )}
                    {travauxTocRows.map(row => (
                      <div key={row.id} className={`p-toc-row toc-depth-${row.depth} ${row.isParent ? 'is-parent' : 'clickable'}`} onClick={row.isParent ? undefined : () => goToPage(`pg-ch-${row.id}`)}>
                        <span className="p-toc-label">{row.nom}</span>
                        {!row.isParent && <span className="p-toc-dots"></span>}
                        {!row.isParent && <span className="p-toc-page">p. {pg(`pg-ch-${row.id}`, chantierPageMap[row.id])}</span>}
                      </div>
                    ))}
                  </>
                )}

                {/* Thèmes d'étude (récap avant) */}
                {themesToPrint.length > 0 && (
                  <>
                    <div className="p-toc-section-head">Thèmes d'étude</div>
                    {sectionPages.recapThemes && (
                      <div className="p-toc-row clickable" onClick={() => goToPage('pg-recap-themes')}><span className="p-toc-label">Récapitulatif des compétences</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-recap-themes', sectionPages.recapThemes)}</span></div>
                    )}
                    {themesToPrint.map(t => (
                      <div key={t.id} className="p-toc-row toc-depth-1 clickable" onClick={() => goToPage(`pg-theme-${t.id}`)}>
                        <span className="p-toc-label">Thème N°{themeNumberMap[t.id]} — {t.title}</span>
                        <span className="p-toc-dots"></span>
                        <span className="p-toc-page">p. {pg(`pg-theme-${t.id}`, themePageMap[t.id])}</span>
                      </div>
                    ))}
                  </>
                )}

                {sectionPages.competences && (
                  <div className="p-toc-row clickable" style={{ marginTop: '8px' }} onClick={() => goToPage('pg-competences')}><span className="p-toc-label">Compétences — Tableau U61</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-competences', sectionPages.competences)}</span></div>
                )}

                {sectionPages.conclusion && (
                  <div className="p-toc-row clickable" style={{ marginTop: '8px' }} onClick={() => goToPage('pg-conclusion-0')}><span className="p-toc-label">Conclusion — bilan et projet professionnel</span><span className="p-toc-dots"></span><span className="p-toc-page">p. {pg('pg-conclusion-0', sectionPages.conclusion)}</span></div>
                )}
              </div>
              <div className="page-context-footer">Sommaire</div>
              <div className="page-number-footer"></div>
            </div>
          )}

          {selection.avantPropos && (
            <>
              <div className="print-page-wrap p-ap-page" id="pg-introduction">
                <div className="p-header-main" style={{ marginBottom: '2rem' }}>
                  <div className="p-info-box">
                    <div className="p-eyebrow">AVANT-PROPOS</div>
                    <SiteLink path="/avant-propos" />
                    <h1 className="p-name">Introduction</h1>
                  </div>
                </div>
                <div className="p-ap-body">
                  {INTRODUCTION.map((txt, i) => <p key={i} className="p-ap-text">{txt}</p>)}
                </div>
                <div className="page-context-footer">Introduction</div>
                <div className="page-number-footer"></div>
              </div>

              <div className="print-page-wrap p-ap-page" id="pg-mission">
                <div className="p-header-main" style={{ marginBottom: '1.5rem' }}>
                  <div className="p-info-box">
                    <div className="p-eyebrow">AVANT-PROPOS</div>
                    <SiteLink path="/avant-propos" />
                    <h1 className="p-name">Ma mission en entreprise</h1>
                    <div className="p-sub">{MISSION.poste}{MISSION.posteReel ? ` — ${MISSION.posteReel.toLowerCase()}` : ''}</div>
                  </div>
                </div>
                <div className="p-ap-infos">
                  {MISSION.infos.map((info, i) => (
                    <div key={i} className="p-ap-info"><span>{info.label}</span><strong>{info.value}</strong></div>
                  ))}
                </div>
                <div className="p-ap-groupes">
                  {MISSION.groupes.map((g, gi) => (
                    <div key={gi} className="print-card p-ap-groupe">
                      <div className="p-ap-groupe-head">
                        <span>{g.titre}</span>
                        <span className="p-ap-comps">{g.competences.map(c => <em key={c}>{c}</em>)}</span>
                      </div>
                      <ul>{g.items.map((it, j) => <li key={j}>{it}</li>)}</ul>
                    </div>
                  ))}
                </div>
                <div className="page-context-footer">Ma mission en entreprise</div>
                <div className="page-number-footer"></div>
              </div>

              <div className="print-page-wrap p-ap-page" id="pg-calendrier">
                <div className="p-header-main" style={{ marginBottom: '1.2rem' }}>
                  <div className="p-info-box">
                    <div className="p-eyebrow">AVANT-PROPOS</div>
                    <SiteLink path="/avant-propos" />
                    <h1 className="p-name">Calendrier d'alternance</h1>
                    <div className="p-sub">2 semaines en entreprise / 2 semaines au CFA</div>
                  </div>
                </div>
                <CalendrierAlternance periods={periodesAlternance} compact />
                {NOTE_EXAMENS && <p className="p-ap-note">{NOTE_EXAMENS}</p>}
                <div className="page-context-footer">Calendrier d'alternance</div>
                <div className="page-number-footer"></div>
              </div>
            </>
          )}

          {selection.profil && (
            <>
              <div className="print-page-wrap" id="pg-profil">
                <div className="p-header-main">
                  <div className="p-avatar-box"><div className="p-avatar-ring">
                    <img src={profile.avatar_url} style={{ position: 'absolute', top: '50%', left: '50%', transform: `translate(-50%, -50%) translate(${avatarStyle.x}px, ${avatarStyle.y}px) scale(${avatarStyle.scale})`, minWidth: '100%', minHeight: '100%', width: 'auto', height: 'auto', maxWidth: 'none', maxHeight: 'none' }} />
                  </div></div>
                  <div className="p-info-box">
                    <div className="p-eyebrow">{profile.eyebrow}</div>
                    <SiteLink path="/profil" label="Mon profil sur le site" />
                    <h1 className="p-name">{profile.full_name}</h1>
                    <div className="p-sub">{withLiveAge(profile.age_text, profile.birth_date)}</div>
                    <div className="p-contact-row">
                       <div className="p-chip"><Mail size={12}/> <span>{profile.email}</span></div>
                       <div className="p-chip"><Phone size={12}/> <span>{profile.phone}</span></div>
                       <div className="p-chip"><MapPin size={12}/> <span>{profile.address}</span></div>
                    </div>
                  </div>
                </div>
                <div className="p-content-grid">
                   <div className="p-col-left">
                      <div className="print-card"><div className="p-card-head"><User size={20}/> <span>À propos de moi</span></div><p className="p-card-text">{profile.description}</p></div>
                   </div>
                   <div className="p-col-right">
                      {sections.filter(s => s.column === 'RIGHT' && s.title?.includes('Expériences')).map(renderSection)}
                   </div>
                </div>
                <div className="page-context-footer">Mon Profil — {profile.full_name}</div>
                <div className="page-number-footer"></div>
              </div>
              <div className="print-page-wrap">
                <div className="p-content-grid" style={{ marginTop: '0' }}>
                   <div className="p-col-left">
                      {sections.filter(s => s.column === 'LEFT' && s.title?.includes('Formation')).map(renderSection)}
                      {sections.filter(s => s.column === 'LEFT' && s.title?.includes('Compétences')).map(renderSection)}
                   </div>
                   <div className="p-col-right">
                      {sections.filter(s => s.column === 'RIGHT' && !s.title?.includes('Expériences')).map(renderSection)}
                      {!sections.find(s => s.title?.toLowerCase().includes('langue')) && renderSection({ id: 'lang', title: 'Langues', type: 'CUSTOM' })}
                   </div>
                </div>
                <div className="page-context-footer">Mon Profil — {profile.full_name}</div>
                <div className="page-number-footer"></div>
              </div>
            </>
          )}

          {selection.formation && (
            <div className="print-page-wrap" id="pg-formation">
               <div className="p-header-main formation-header">
                  <div className="p-avatar-box formation-logo-box">
                     <div className="logo-stripes-bg"><img src={formation.avatar_url?.includes('UFA + CFA') ? '/logo-ufa-corbusier.png' : formation.avatar_url} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /></div>
                  </div>
                  <div className="p-info-box">
                     <div className="p-eyebrow">{formation.eyebrow || 'FORMATION PROFESSIONNELLE'}</div>
                     <SiteLink path="/formation" label="Ma formation sur le site" />
                     <h1 className="p-name">{formation.name || 'BTS Bâtiment'}</h1>
                     <div className="p-sub">{formation.sub || 'En alternance'}</div>
                     <div className="p-contacts">
                        <div className="p-chip"><Globe size={12}/> <span>{formation.website}</span></div>
                     </div>
                  </div>
               </div>
               <div className="p-content-grid">
                  <div className="p-col-left">
                     <div className="print-card"><div className="p-card-head"><Building2 size={20}/> <span>À propos de la formation</span></div><p className="p-card-text">{formation.description}</p></div>
                     {formSections.filter(s => s.column === 'LEFT').map(renderSection)}
                  </div>
                  <div className="p-col-right">{formSections.filter(s => s.column === 'RIGHT').map(renderSection)}</div>
               </div>
               <div className="page-context-footer">Ma Formation</div>
               <div className="page-number-footer"></div>
            </div>
          )}

          {selection.entreprise && (
            <>
              <div className="print-page-wrap" id="pg-entreprise">
                <div className="p-header-main formation-header">
                  <div className="p-avatar-box">
                    <div className="p-avatar-ring p-logo-ring" style={{ width: '130px', height: '130px', border: '3.5px solid var(--accent)' }}>
                      <img src="/logo-sogea.png" alt="Logo Sogea" style={{ position: 'absolute', inset: 0, margin: 'auto', width: '74%', height: '74%', objectFit: 'contain', transform: 'none', minWidth: 0, minHeight: 0 }} />
                    </div>
                  </div>
                  <div className="p-info-box">
                    <div className="p-eyebrow">{entreprise.eyebrow}</div>
                    <SiteLink path="/entreprise" label="Mon entreprise sur le site" />
                    <h1 className="p-name">{entreprise.name}</h1>
                    <div className="p-sub">{entreprise.sub}</div>
                    <div className="p-contacts">
                        <div className="p-chip"><Globe size={12}/> <span>{entreprise.website}</span></div>
                    </div>
                  </div>
                </div>
                <div className="p-content-grid">
                  <div className="p-col-left">
                    <div className="print-card"><div className="p-card-head"><Building2 size={20}/> <span>À propos de l'entreprise</span></div><p className="p-card-text">{entreprise.description}</p></div>
                    {entPage(1).filter(s => s.column === 'LEFT').map(renderSection)}
                  </div>
                  <div className="p-col-right">
                    {entPage(1).filter(s => s.column !== 'LEFT').map(renderSection)}
                  </div>
                </div>
                <div className="page-context-footer">Mon Entreprise</div>
                <div className="page-number-footer"></div>
              </div>

              <div className="print-page-wrap" id="pg-entreprise-2">
                <div className="p-content-grid">
                  <div className="p-col-left">
                    {entPage(2).filter(s => s.column === 'LEFT').map(renderSection)}
                  </div>
                  <div className="p-col-right">
                    {(entreprise.map_page || 2) === 2 && renderEntMap()}
                    {entPage(2).filter(s => s.column !== 'LEFT').map(renderSection)}
                  </div>
                </div>
                <div className="page-context-footer">Mon Entreprise</div>
                <div className="page-number-footer"></div>
              </div>

              {Array.from({ length: Math.max(0, entPagesCount - 2) }, (_, k) => k + 3).map(n => (
                <div className="print-page-wrap" key={`ent-p${n}`}>
                  <div className="p-content-grid">
                    <div className="p-col-left">{entPage(n).filter(s => s.column === 'LEFT').map(renderSection)}</div>
                    <div className="p-col-right">{(entreprise.map_page || 2) === n && renderEntMap()}{entPage(n).filter(s => s.column !== 'LEFT').map(renderSection)}</div>
                  </div>
                  <div className="page-context-footer">Mon Entreprise</div>
                  <div className="page-number-footer"></div>
                </div>
              ))}

              <div className="print-page-wrap">
                <div className="p-card-head" style={{ marginBottom: '1.5rem' }}><Users size={24}/> <span style={{ fontSize: '24px' }}>Organigramme de l'agence</span></div>
                <div className="print-org-tree-container">
                  <OrgChart data={entreprise.org_data || DEFAULT_COMPANY.org_data} compact />
                </div>
                <div className="page-context-footer">Mon Entreprise — Organigramme</div>
                <div className="page-number-footer"></div>
              </div>
            </>
          )}

          {/* Récapitulatif des compétences par chantier (AVANT les pages chantiers, scindé si nécessaire) */}
          {/* PARTIE 1 : appels d'offres (récap puis fiches) */}
          {showRecapAO && aoChunks.map((chunk, i) => renderRecapMatrix(
            chunk.map(c => ({ id: c.id, label: c.nom })),
            (id) => chantierCompsMap[id],
            `Récapitulatif des compétences — Appels d'offres${aoChunks.length > 1 ? ` (${i + 1}/${aoChunks.length})` : ''}`,
            "Récapitulatif — Appels d'offres",
            `recap-ao-${i}`,
            i === 0 ? 'pg-recap-ao' : undefined
          ))}
          {aoChantiers.map(renderChantierPage)}

          {/* PARTIE 2 : chantiers (récap puis fiches) */}
          {showRecapChantiers && chantierChunks.map((chunk, i) => renderRecapMatrix(
            chunk.map(c => ({ id: c.id, label: c.nom })),
            (id) => chantierCompsMap[id],
            `Récapitulatif des compétences — Chantiers${chantierChunks.length > 1 ? ` (${i + 1}/${chantierChunks.length})` : ''}`,
            'Récapitulatif — Chantiers',
            `recap-ch-${i}`,
            i === 0 ? 'pg-recap-chantiers' : undefined
          ))}

          {/* Pages chantiers (feuilles uniquement, dans l'ordre de l'arborescence) */}
          {travauxChantiers.map(renderChantierPage)}

          {/* Récapitulatif des compétences par thème (AVANT les pages thèmes) */}
          {showRecapThemes && renderRecapMatrix(
            themesToPrint.map(t => ({ id: t.id, label: `Thème N°${themeNumberMap[t.id]} — ${t.title}` })),
            (id) => new Set((themesToPrint.find(t => t.id === id)?.competences) || []),
            'Récapitulatif des compétences — Thèmes',
            'Récapitulatif — Thèmes',
            'recap-themes',
            'pg-recap-themes'
          )}

          {/* Pages thèmes (avant les compétences) */}
          {themesToPrint.map(renderThemePage)}

          {selection.competences && renderCompetencesU61()}

          {/* CONCLUSION : bilan et projet professionnel */}
          {selection.conclusion && CONCLUSION_PAGES.map((page, i) => (
            <div key={page.id} className="print-page-wrap p-ap-page" id={`pg-conclusion-${i}`}>
              <div className="p-header-main" style={{ marginBottom: '1.5rem' }}>
                <div className="p-info-box">
                  <div className="p-eyebrow">CONCLUSION</div>
                  <SiteLink path="/conclusion" />
                  <h1 className="p-name">{page.titre}</h1>
                </div>
              </div>
              <div className="p-ap-body">
                {page.blocs.map(b => (
                  <div key={b.titre} className="p-concl-bloc">
                    <h3 className="p-concl-titre">{b.titre}</h3>
                    {b.paragraphes.map((txt, j) => <p key={j} className="p-ap-text">{txt}</p>)}
                  </div>
                ))}
              </div>
              <div className="page-context-footer">Conclusion</div>
              <div className="page-number-footer"></div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,800;0,900;1,400;1,700&family=Syne:wght@600;700;800&family=Inter:wght@300;400;500;600;700;800&display=swap');
        :root { --bg: #EDE5D8; --bg-card: #F5EFE4; --ink: #2C2318; --accent: #8B6E4E; --border: rgba(44,35,24,0.12); }
        @media print {
          @page { margin: 0; size: A4; }
          html, body { background-color: var(--bg) !important; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .impression-sidebar { display: none !important; }
          .content, .impression-page, .impression-preview { padding: 0 !important; margin: 0 !important; }
          .print-page-wrap:last-child { page-break-after: auto; }
          .p-cover { height: 296mm; min-height: 0; overflow: hidden; }
          /* Carte satellite : l'ombre et les calques 3D de Leaflet sortent en rectangle noir dans le PDF */
          .p-large-map-section { box-shadow: none !important; }
          .p-large-map-section .leaflet-pane, .p-large-map-section .leaflet-layer, .p-large-map-section .leaflet-tile-container, .p-large-map-section .leaflet-tile { will-change: auto !important; }
        }
        body { margin: 0; background: #111; counter-reset: page; }
        .print-document { width: 210mm; margin: 0 auto; }
        .print-page-wrap {
          width: 210mm; min-height: 296mm; padding: 60px 70px 100px; box-sizing: border-box;
          page-break-after: always; position: relative; background: var(--bg) !important; -webkit-print-color-adjust: exact;
          counter-increment: page;
        }
        @media screen {
          .print-document { padding: 40px 0; background: #d6cfc1; min-height: 100vh; display: flex; flex-direction: column; align-items: center; gap: 40px; }
          .print-page-wrap {
            box-shadow: 0 15px 45px rgba(0,0,0,0.15);
            border-radius: 2px;
            margin-bottom: 0;
          }
        }
        .print-page-wrap { -webkit-box-decoration-break: clone; box-decoration-break: clone; }
        .p-main-photo-frame, .p-gallery-preview-mini { break-inside: avoid; }
        .print-page-wrap.is-flow .print-card, .print-page-wrap.is-flow .p-comp-cat, .print-page-wrap.is-flow .print-org-col-item { break-inside: auto; }
        .p-docpage { padding: 0 !important; background: #fff !important; }
        .p-docpage img { display: block; width: 210mm; height: 296mm; object-fit: contain; }
        .page-number-footer { position: absolute; bottom: 30px; right: 60px; font-size: 11px; font-family: 'Inter', sans-serif; font-weight: 800; color: var(--accent); letter-spacing: 1.5px; opacity: 0.6; text-transform: uppercase; z-index: 100; }
        .page-number-footer::after { content: "PAGE " counter(page) " / " var(--total-pages, ""); }
        .page-context-footer { position: absolute; bottom: 30px; left: 70px; font-size: 10px; font-family: 'Inter', sans-serif; font-weight: 800; color: var(--accent); letter-spacing: 1.2px; opacity: 0.55; text-transform: uppercase; z-index: 100; max-width: 60%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .p-comp-table-page .page-context-footer { left: 28px; }
        .p-eyebrow { font-family: 'Inter', sans-serif; font-weight: 500; font-size: 11px; color: var(--accent); margin-bottom: 8px; letter-spacing: 3.5px; text-transform: uppercase; }
        .p-contact-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 15px; }
        .p-chip { background: white !important; border: 1px solid var(--border); border-radius: 20px; padding: 6px 12px; font-size: 10.5px; display: inline-flex; align-items: center; gap: 6px; font-weight: 600; width: auto; -webkit-print-color-adjust: exact; }
        .p-chip svg { color: var(--accent); opacity: 0.8; }
        .p-header-main { display: flex; gap: 3rem; align-items: center; margin-bottom: 2rem; border-bottom: 1.5px solid var(--border); padding-bottom: 2rem; }
        .p-logo-ring { background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .p-avatar-ring { width: 150px; height: 150px; border-radius: 50%; border: 3px solid var(--accent); overflow: hidden; position: relative; flex-shrink: 0; }
        .formation-logo-box { width: 240px !important; height: 100px !important; }
        .logo-stripes-bg { width: 100%; height: 100%; border-radius: 16px; border: 2.5px solid var(--accent); background: repeating-linear-gradient(45deg, rgba(139,110,78,0.05), rgba(139,110,78,0.05) 10px, transparent 10px, transparent 20px) !important; display: flex; align-items: center; justify-content: center; padding: 12px; }
        .p-name { font-family: 'Playfair Display', serif; font-size: 54px; font-weight: 900; margin: 0; line-height: 1; }
        .p-sub { font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700; color: var(--accent); margin: 5px 0 10px; opacity: 0.8; text-transform: uppercase; }
        .p-content-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-top: 0.5rem; }
        .print-card { background: var(--bg-card) !important; border: 1px solid var(--border); border-radius: 28px; padding: 25px; margin-bottom: 1.5rem; -webkit-print-color-adjust: exact; break-inside: avoid; }
        .p-card-head { display: flex; align-items: center; gap: 12px; font-family: 'Playfair Display', serif; font-size: 20px; font-weight: 800; margin-bottom: 1.2rem; }
        .p-card-head svg { color: var(--accent); }
        .p-card-text { font-size: 13px; line-height: 1.6; opacity: 0.9; }
        .print-tl-item { position: relative; padding-left: 24px; border-left: 2px solid var(--accent); margin-bottom: 1.2rem; }
        .print-tl-dot { position: absolute; left: -7px; top: 6px; width: 11px; height: 11px; background: white !important; border: 2.5px solid var(--accent); border-radius: 50%; }
        .p-date { font-weight: 800; font-size: 11px; color: var(--accent); }
        .print-tl-title { font-weight: 800; font-size: 15px; margin: 2px 0; }
        .print-tl-desc { font-size: 12px; opacity: 0.7; }
        .p-skill-title { font-size: 10px; font-weight: 800; opacity: 0.5; margin-bottom: 8px; text-transform: uppercase; }
        .p-skill-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 15px; }
        .p-pill { background: #E2D7C5 !important; padding: 5px 12px; border-radius: 20px; font-size: 11px; font-weight: 600; }
        .p-lang-row { margin-bottom: 20px; }
        .p-lang-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px; }
        .l-name { font-size: 14px; font-family: 'Inter', sans-serif; color: var(--ink); }
        .l-lvl { font-size: 9px; font-family: 'Inter', sans-serif; font-weight: 800; color: var(--accent); opacity: 0.6; text-transform: uppercase; letter-spacing: 1px; }
        .p-lang-bar { height: 5px; background: rgba(139,110,78,0.08) !important; border-radius: 3px; overflow: hidden; }
        .p-lang-bar .fill { height: 100%; background: var(--accent) !important; }

        .print-national-map { background: white !important; border-radius: 20px; position: relative; border: 1.5px solid var(--border); display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 10px; }
        .map-legend-print { font-size: 10px; margin-top: 10px; padding: 0 10px; }
        .leg-item { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; font-weight: 600; }
        .dot { width: 8px; height: 8px; border-radius: 50%; }

        .print-org-tree-container { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 1rem; }
        .print-org-node-wrap { display: flex; flex-direction: column; position: relative; padding-left: 24px; }
        .print-org-node-wrap::before { content: ""; position: absolute; left: 0; top: 0; width: 1.5px; height: 100%; background: var(--border); }
        .print-org-node-wrap::after { content: ""; position: absolute; left: 0; top: 20px; width: 24px; height: 1.5px; background: var(--border); }
        .print-org-node-wrap:last-child::before { height: 20px; }
        .print-org-root { display: flex; flex-direction: column; gap: 14px; }
        .print-org-card.root { width: 320px; border-color: var(--accent); }
        .print-org-columns { columns: 2; column-gap: 28px; }
        .print-org-col-item { break-inside: avoid; margin-bottom: 4px; }
        .print-org-card { background: var(--bg-card) !important; border: 1.5px solid var(--border); border-radius: 10px; padding: 6px 12px; width: 250px; -webkit-print-color-adjust: exact; margin-bottom: 5px; z-index: 2; position: relative; }
        .print-org-card.user-highlight { border: 2px solid var(--accent); background: white !important; box-shadow: 0 4px 10px rgba(139,110,78,0.1); }
        .org-name { font-weight: 800; font-size: 10px; text-transform: uppercase; color: var(--ink); line-height: 1.2; }
        .org-role { font-size: 8px; color: var(--accent); font-weight: 700; margin-top: 2px; text-transform: uppercase; letter-spacing: 0.5px; }
        .print-org-children { display: flex; flex-direction: column; gap: 4px; }

        /* Styles Chantiers */
        .p-chantier-header { margin-bottom: 2rem; }
        .p-chantier-title { font-family: 'Playfair Display', serif; font-size: 40px; font-weight: 900; margin: 5px 0; }
        .p-chantier-meta { display: flex; gap: 15px; font-size: 12px; font-weight: 700; color: var(--accent); opacity: 0.8; text-transform: uppercase; }
        .p-chantier-hero { height: 280px; background: #EEE; border-radius: 32px; overflow: hidden; margin-bottom: 2.5rem; border: 1px solid var(--border); }
        .no-photo-banner { height: 100%; display: flex; align-items: center; justify-content: center; font-style: italic; opacity: 0.3; }
        .p-details-list { display: flex; flex-direction: column; gap: 12px; }
        .p-det-item { font-size: 13px; border-bottom: 1px solid rgba(139,110,78,0.1); padding-bottom: 8px; }
        .p-det-item strong { color: var(--accent); }
        .p-sommaire-grid { display: flex; flex-direction: column; gap: 1.5rem; }
        .p-sommaire-item { display: flex; gap: 2rem; align-items: center; padding: 20px; border-bottom: 1.5px solid var(--border); }
        .p-som-num { font-family: 'Syne', sans-serif; font-size: 32px; font-weight: 800; color: var(--accent); opacity: 0.3; }
        .p-som-name { font-family: 'Inter', sans-serif; font-weight: 800; font-size: 18px; text-transform: uppercase; }
        .p-som-meta { font-size: 12px; opacity: 0.6; margin-top: 4px; font-weight: 500; }

        /* Arborescence du sommaire des réalisations */
        .p-som-tree { display: flex; flex-direction: column; }
        .p-som-row { display: flex; align-items: baseline; gap: 12px; padding: 11px 8px; border-bottom: 1px solid var(--border); }
        .p-som-row.depth-1 { padding-left: 38px; border-bottom: 1px dashed var(--border); }
        .p-som-row.depth-1::before { content: "└"; color: var(--accent); opacity: 0.5; margin-right: 2px; }
        .p-som-row.is-parent { background: rgba(139,110,78,0.06) !important; -webkit-print-color-adjust: exact; border-radius: 8px; margin-top: 8px; }
        .p-som-row .p-som-numero { font-family: 'Courier New', monospace; font-size: 11px; font-weight: 700; color: var(--accent); flex-shrink: 0; }
        .p-som-row .p-som-name { font-family: 'Playfair Display', serif; font-size: 15px; font-weight: 700; text-transform: none; }
        .p-som-row.is-parent .p-som-name { font-size: 16px; font-weight: 900; }
        .p-som-row .p-som-meta { margin: 0 0 0 auto; font-size: 11px; opacity: 0.6; text-align: right; max-width: 45%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

        /* Styles Sidebar Extension */
        .impression-sidebar { position: fixed; left: 0; top: 0; width: 300px; height: 100vh; background: #1A1A1A; padding: 30px; color: white; box-sizing: border-box; display: flex; flex-direction: column; gap: 1.5rem; border-right: 1px solid rgba(255,255,255,0.1); overflow-y: auto; }
        .select-item { display: flex; align-items: center; gap: 12px; cursor: pointer; padding: 8px 10px; border-radius: 8px; transition: 0.2s; font-family: 'Inter'; font-weight: 600; font-size: 14px; }
        .chantiers-selector { border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1.5rem; display: flex; flex-direction: column; gap: 1rem; }
        .sel-head { display: flex; justify-content: space-between; align-items: center; font-size: 10px; font-weight: 800; letter-spacing: 1px; color: rgba(255,255,255,0.4); }
        .sel-head button { background: none; border: none; color: var(--accent); font-weight: 900; cursor: pointer; font-size: 10px; text-decoration: underline; }
        .sel-head-actions { display: flex; gap: 10px; }
        .sel-list { display: flex; flex-direction: column; gap: 6px; max-height: 200px; overflow-y: auto; padding-right: 5px; }
        .sel-chantier-item { display: flex; align-items: center; gap: 10px; font-size: 12px; cursor: pointer; padding: 4px; opacity: 0.7; }
        .sel-chantier-item:hover { opacity: 1; }
        .sel-chantier-item.is-parent { opacity: 1; font-weight: 800; }
        .sel-chantier-item.is-sub { padding-left: 22px; font-size: 11px; opacity: 0.6; }
        .sel-chantier-item.is-sub::before { content: "└"; opacity: 0.5; margin-right: -4px; }
        .btn-print-action { margin-top: auto; padding: 18px; background: var(--accent); color: white; border: none; border-radius: 12px; font-weight: 800; cursor: pointer; font-family: 'Syne'; flex-shrink: 0; }
        @media screen { .impression-preview { margin-left: 300px; padding: 40px; } }

        /* Nouveaux Styles Chantiers Print */
        .p-chantier-header-extended { display: flex; justify-content: space-between; gap: 2rem; margin-bottom: 2rem; border-bottom: 1.5px solid var(--border); padding-bottom: 2rem; }
        .p-header-left { flex: 1; }
        .p-chantier-title-main { font-family: 'Playfair Display', serif; font-size: 38px; font-weight: 900; line-height: 1.1; margin: 0 0 15px; color: var(--ink); }
        .p-address-row { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--ink-muted); margin-bottom: 15px; }
        .p-meta-chips-row { display: flex; gap: 15px; margin-bottom: 20px; }
        .p-meta-chip { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: var(--accent); opacity: 0.8; text-transform: uppercase; }
        .p-status-badge { display: inline-block; padding: 6px 12px; background: #D1FAE5; color: #065F46; border-radius: 20px; font-size: 10px; font-weight: 800; letter-spacing: 0.5px; -webkit-print-color-adjust: exact; }
        
        .p-header-right-photo { width: 220px; height: 160px; flex-shrink: 0; }
        .p-main-photo-frame { width: 100%; height: 100%; border-radius: 20px; overflow: hidden; border: 2px solid var(--accent); }
        .p-main-photo-frame img { width: 100%; height: 100%; object-fit: cover; }
        
        .p-large-map-section { break-inside: avoid; contain: paint; isolation: isolate; width: 100%; height: 300px; border-radius: 32px; overflow: hidden; margin-bottom: 2rem; border: 2px solid white; box-shadow: 0 10px 30px rgba(0,0,0,0.15); position: relative; background: #1a222c !important; }
        .p-map-placeholder-satellite { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; position: relative; background-image: url('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/16/35160/24185') !important; background-size: cover !important; background-position: center !important; -webkit-print-color-adjust: exact; }
        .p-map-marker-center { width: 32px; height: 42px; background: #ef4444 !important; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; z-index: 20; border: 4px solid white; box-shadow: 0 6px 15px rgba(0,0,0,0.5); }
        .p-map-marker-center::after { content: ''; width: 10px; height: 10px; background: white; border-radius: 50%; transform: rotate(45deg); }
        .p-map-info-overlay { position: absolute; bottom: 20px; right: 20px; background: white !important; padding: 6px 14px; border-radius: 10px; font-size: 11px; font-weight: 800; color: #111; box-shadow: 0 2px 8px rgba(0,0,0,0.1); -webkit-print-color-adjust: exact; }
        
        .p-cards-grid-4 { display: grid; grid-template-columns: 1fr 1fr; gap: 1.2rem; }
        .p-data-table-mini { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
        .p-dt-row { display: flex; flex-direction: column; gap: 4px; border-bottom: 1px solid rgba(0,0,0,0.05); padding: 8px 0; font-size: 11px; }
        .p-dt-row span { font-weight: 700; color: var(--accent); opacity: 0.7; font-size: 9px; }
        .p-dt-row strong { color: var(--ink); }
        .p-card-text-small { font-size: 12px; line-height: 1.5; color: var(--ink); opacity: 0.85; }

        .p-cards-grid-mixed { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
        .p-mixed-col { display: flex; flex-direction: column; gap: 1.5rem; }
        .p-bullets-list { list-style: none; padding: 0; margin: 10px 0 0; display: flex; flex-direction: column; gap: 8px; }
        .p-bullets-list li { font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 10px; color: var(--ink); }
        .p-bullets-list li svg { color: var(--accent); }
        
        .p-skills-list-mini { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
        .p-skill-item-mini { padding: 10px 15px; border-radius: 12px; font-size: 12px; font-weight: 700; color: #2C2318; -webkit-print-color-adjust: exact; }
        
        .p-journal-list-mini { display: flex; flex-direction: column; gap: 0.8rem; margin-top: 15px; }
        .p-journal-item-mini { display: flex; gap: 20px; background: white !important; padding: 12px 18px; border-radius: 20px; border: 1.5px solid var(--border); -webkit-print-color-adjust: exact; align-items: center; }
        .p-journal-date-box { width: 95px; flex-shrink: 0; background: #E5E1D8 !important; border-radius: 10px; padding: 8px; font-size: 9px; font-weight: 900; text-align: center; color: var(--ink); -webkit-print-color-adjust: exact; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.3; letter-spacing: 0.3px; }
        .p-journal-desc-box { flex: 1; font-size: 12.5px; line-height: 1.3; display: flex; flex-direction: column; gap: 4px; }
        .p-journal-desc-box strong { font-weight: 800; color: var(--ink); }
        .p-journal-comp-badge { display: inline-block; padding: 3px 10px; background: #F3F4F6 !important; border-radius: 5px; font-size: 9.5px; font-weight: 700; color: #4B5563; -webkit-print-color-adjust: exact; width: fit-content; border: 1px solid rgba(0,0,0,0.05); }
        
        .p-checklists-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1.2rem; }
        .checklist-card { height: auto; min-height: 100px; padding: 25px 20px !important; }
        .p-card-head-mini { font-family: 'Syne', sans-serif; font-size: 13px; font-weight: 800; color: var(--accent); opacity: 0.5; margin-bottom: 1.5rem; letter-spacing: 1px; }
        .p-checklist-dots { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 14px; }
        .p-checklist-dots li { font-size: 12px; font-weight: 600; line-height: 1.4; color: var(--ink); opacity: 0.9; }

        /* Compétences en tête de page chantier */
        .p-comp-top { margin-bottom: 1.5rem; }
        .p-comp-cats { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .p-comp-cat { background: white !important; border: 1px solid var(--border); border-left-width: 4px; border-radius: 14px; padding: 12px 14px; -webkit-print-color-adjust: exact; break-inside: avoid; }
        .p-comp-cat-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; color: var(--ink); margin-bottom: 8px; }
        .p-comp-pills { display: flex; flex-direction: column; gap: 6px; }
        .p-comp-pill { font-size: 10.5px; line-height: 1.35; color: var(--ink); padding: 5px 9px; border-radius: 7px; border: 1px solid; -webkit-print-color-adjust: exact; }
        .p-comp-pill strong { margin-right: 5px; }

        /* PAGE DE GARDE */
        .p-cover { display: flex; align-items: center; justify-content: center; overflow: hidden; }
        .p-cover-accent { position: absolute; top: -120px; right: -120px; width: 320px; height: 320px; background: var(--accent) !important; opacity: 0.08; transform: rotate(45deg); -webkit-print-color-adjust: exact; }
        .p-cover::before { content: ''; position: absolute; bottom: -130px; left: -130px; width: 300px; height: 300px; background: var(--accent) !important; opacity: 0.06; transform: rotate(45deg); -webkit-print-color-adjust: exact; }
        .p-cover-inner { position: relative; z-index: 2; width: 100%; max-width: 540px; margin-top: 70px; text-align: center; display: flex; flex-direction: column; align-items: center; padding: 20px; }
        .p-cover-logos { position: absolute; top: 56px; left: 0; right: 0; z-index: 3; display: flex; justify-content: center; }
        .p-cover-logo-card { background: #ffffff !important; border: 1px solid var(--border); border-radius: 18px; padding: 16px 34px; display: flex; align-items: center; justify-content: center; gap: 30px; box-shadow: 0 6px 18px rgba(44,35,24,0.06); -webkit-print-color-adjust: exact; }
        .p-cover-logo-card img { height: 52px; width: auto; max-width: 200px; object-fit: contain; }
        .p-cover-logo-sep { width: 1px; height: 50px; background: var(--border); flex-shrink: 0; }
        .p-cover-eyebrow { font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 2.5px; text-transform: uppercase; color: var(--accent); margin-bottom: 6px; }
        .p-cover-epreuve { font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700; color: var(--ink); opacity: 0.8; margin-bottom: 20px; }
        .p-cover-name { font-family: 'Playfair Display', serif; font-size: 64px; font-weight: 900; color: var(--ink); line-height: 1; margin: 0; }
        .p-cover-rule { width: 80px; height: 3px; background: var(--accent) !important; border-radius: 3px; margin: 22px 0 18px; -webkit-print-color-adjust: exact; }
        .p-cover-formation { font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: var(--ink); opacity: 0.85; }
        .p-cover-year { font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 700; color: var(--accent); margin-top: 6px; letter-spacing: 1px; }
        .p-cover-portrait { width: 130px; height: 130px; border-radius: 50%; border: 3px solid var(--accent); overflow: hidden; position: relative; margin: 28px 0; flex-shrink: 0; -webkit-print-color-adjust: exact; }
        .p-cover-portrait img { position: absolute; top: 50%; left: 50%; min-width: 100%; min-height: 100%; width: auto; height: auto; }
        .p-cover-info { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; width: 100%; margin-top: 14px; }
        .p-cover-info-item { background: var(--bg-card) !important; border: 1px solid var(--border); border-radius: 16px; padding: 14px 18px; text-align: left; -webkit-print-color-adjust: exact; }
        .p-cover-info-label { display: block; font-family: 'Inter', sans-serif; font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: var(--accent); margin-bottom: 4px; }
        .p-cover-info-value { display: block; font-family: 'Playfair Display', serif; font-size: 15px; font-weight: 700; color: var(--ink); line-height: 1.2; }
        .p-cover-info-sub { display: block; font-family: 'Inter', sans-serif; font-size: 10.5px; font-weight: 500; color: var(--ink); opacity: 0.7; margin-top: 3px; line-height: 1.3; }
        .p-cover-info-qr { display: flex; align-items: center; gap: 12px; padding: 10px 14px; }
        .p-cover-info-qr img { width: 52px; height: 52px; flex-shrink: 0; border-radius: 4px; }
        .p-cover-info-qr .p-cover-info-sub { overflow-wrap: normal; }
        .p-cover-site { display: block; width: 100%; margin-top: 16px; padding: 18px 20px; border-radius: 16px; background: var(--ink) !important; color: #fff !important; text-decoration: none; text-align: center; -webkit-print-color-adjust: exact; }
        .p-cover-site-title { display: block; font-family: 'Inter', sans-serif; font-size: 15px; font-weight: 800; letter-spacing: 0.3px; }
        .p-cover-site-url { display: block; font-family: 'Playfair Display', serif; font-size: 28px; font-weight: 900; margin: 6px 0 4px; color: #fff; text-decoration: underline; text-underline-offset: 4px; }
        .p-cover-site-sub { display: block; font-family: 'Inter', sans-serif; font-size: 10px; font-weight: 500; opacity: 0.75; }
        /* Fiche chantier compacte : chaque page tient sur une feuille A4 */
        .p-ch .p-header-top { margin-bottom: 10px; }
        .p-ch .p-eyebrow { margin-bottom: 2px; }
        .p-ch .print-card { border-radius: 16px; padding: 12px 16px; margin-bottom: 10px; }
        .p-ch .p-card-head { font-size: 15px; gap: 8px; margin-bottom: 8px; }
        .p-ch .p-card-head svg { width: 15px; height: 15px; }
        .p-ch .p-card-text { font-size: 11.5px; line-height: 1.45; margin: 0; }
        .p-ch .p-chantier-header-extended { gap: 1.2rem; margin-bottom: 12px; padding-bottom: 12px; align-items: center; }
        .p-ch .p-chantier-title-main { font-size: 28px; margin: 0 0 6px; }
        .p-ch .p-address-row { font-size: 11.5px; margin-bottom: 6px; }
        .p-ch .p-meta-chips-row { gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
        .p-ch .p-meta-chip { font-size: 10px; }
        .p-ch .p-status-badge { padding: 4px 10px; font-size: 9px; }
        .p-ch .p-header-right-photo { width: 190px; height: 125px; }
        .p-ch .p-main-photo-frame { border-radius: 14px; }
        .p-ch .p-comp-top { margin-bottom: 10px; }
        .p-ch .p-comp-cats { gap: 8px; }
        .p-ch .p-comp-cat { padding: 7px 10px; border-radius: 10px; }
        .p-ch .p-comp-cat-title { font-size: 9.5px; margin-bottom: 5px; }
        .p-ch .p-comp-pills { gap: 3px; }
        .p-ch .p-comp-pill { font-size: 9.5px; line-height: 1.25; padding: 3px 7px; border-radius: 5px; }
        .p-ch .p-large-map-section { height: 210px; border-radius: 18px; margin-bottom: 10px; }
        .p-ch .p-large-map-section .leaflet-container { border-radius: 18px !important; }
        .p-ch .p-cards-grid-4 { gap: 0 10px; }
        .p-ch .p-data-table-mini { gap: 0; margin-top: 0; }
        .p-ch .p-dt-row { flex-direction: row; align-items: baseline; gap: 8px; padding: 4px 0; font-size: 10.5px; }
        .p-ch .p-dt-row span { flex: 0 0 92px; font-size: 8.5px; }
        .p-ch .p-card-text-small { font-size: 10.5px; line-height: 1.4; }
        .p-ch .p-card-text-small p { margin: 0 0 4px; }
        .p-ch .p-cards-grid-mixed { gap: 10px; }
        .p-ch .p-mixed-col { gap: 0; }
        .p-ch .p-gallery-preview-mini img { max-height: 230px; object-fit: cover; }
        .p-ch .p-journal-list-mini { gap: 5px; margin-top: 4px; }
        .p-ch .p-journal-item-mini { gap: 10px; padding: 5px 10px; border-radius: 10px; }
        .p-ch .p-journal-date-box { width: 80px; padding: 4px; font-size: 8.5px; border-radius: 6px; }
        .p-ch .p-journal-desc-box { font-size: 10.5px; gap: 2px; }
        .p-ch .p-journal-comp-badge { padding: 1px 7px; font-size: 8.5px; }
        .p-ch .p-checklists-row { gap: 10px; margin-top: 4px; }
        .p-ch .checklist-card { min-height: 0; padding: 12px 14px !important; }
        .p-ch .p-card-head-mini { font-size: 11px; margin-bottom: 8px; }
        .p-ch .p-checklist-dots { gap: 5px; }
        .p-ch .p-checklist-dots li { font-size: 10.5px; line-height: 1.3; }
        .p-site-link { display: inline-flex; align-items: center; gap: 4px; margin-bottom: 10px; padding: 4px 12px; border-radius: 20px; border: 1px solid var(--accent); background: #fff !important; font-family: 'Inter', sans-serif; font-size: 10.5px; font-weight: 800; color: var(--accent) !important; text-decoration: none; white-space: nowrap; width: fit-content; -webkit-print-color-adjust: exact; }
        .p-site-link-url { text-decoration: underline; font-weight: 700; }
        .p-site-link + h1 { margin-top: 0; }
        .p-docpage { position: relative; }
        /* Cadre exactement à la taille de l'image (rapport 910 × 1287), centré dans la page */
        .p-docpage-frame { position: relative; width: calc(296mm * 910 / 1287); height: 296mm; margin: 0 auto; }
        .p-docpage-frame img { width: 100% !important; height: 100% !important; }
        .p-concl-bloc { margin-bottom: 1.1rem; }
        .p-concl-titre { font-family: 'Syne', sans-serif; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: var(--accent); margin: 0 0 0.5rem; padding-bottom: 4px; border-bottom: 1.5px solid var(--border); }
        .p-docfoot-fix { position: absolute; z-index: 4; display: flex; align-items: center; padding-left: 0.7mm; box-sizing: border-box; background: #ffffff !important; font-family: Arial, Helvetica, sans-serif; font-size: 7pt; letter-spacing: 0.16em; color: #968770; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .p-docband { position: absolute; z-index: 4; display: flex; align-items: center; background: #ffffff !important; padding: 0 6px; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .p-docband-label { flex-shrink: 0; font-family: Arial, Helvetica, sans-serif; font-weight: 700; color: #8B6B4A; letter-spacing: 0.12em; white-space: nowrap; }
        .p-docband-badges { flex: 1; display: flex; gap: 3px; height: 72%; }
        .p-docband-badge { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; font-family: Arial, Helvetica, sans-serif; font-weight: 700; border-top: 1px solid; border-bottom: 1px solid; border-left: none; border-right: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .p-docpage-link { position: absolute; top: 4mm; left: 0; right: 0; display: flex; justify-content: center; z-index: 5; }
        .p-docpage-link .p-site-link { margin: 0; }

        /* Ajustements pour tenir sur une page A4 */
        .p-col-left > .print-card:last-child, .p-col-right > .print-card:last-child { margin-bottom: 0; }
        #pg-formation .p-header-main { padding-bottom: 1.25rem; margin-bottom: 1.25rem; }

        /* AVANT-PROPOS */
        .p-ap-body { max-width: 640px; }
        .p-ap-text { font-family: 'Inter', sans-serif; font-size: 12.5px; line-height: 1.85; color: var(--ink); margin: 0 0 1rem; text-align: justify; }
        .p-ap-infos { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 1.2rem; }
        .p-ap-info { background: var(--bg-card) !important; border: 1px solid var(--border); border-radius: 12px; padding: 10px 14px; display: flex; flex-direction: column; gap: 3px; -webkit-print-color-adjust: exact; }
        .p-ap-info span { font-family: 'Inter', sans-serif; font-size: 8.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: var(--accent); }
        .p-ap-info strong { font-family: 'Inter', sans-serif; font-size: 12px; font-weight: 600; color: var(--ink); }
        .p-ap-groupes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .p-ap-groupe { padding: 14px 16px !important; }
        .p-ap-groupe-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; font-family: 'Playfair Display', serif; font-size: 14px; font-weight: 700; color: var(--ink); margin-bottom: 8px; }
        .p-ap-comps { display: flex; gap: 4px; }
        .p-ap-comps em { font-style: normal; font-family: 'Inter', sans-serif; font-size: 9px; font-weight: 700; color: var(--accent); background: rgba(139,110,78,0.12) !important; border-radius: 5px; padding: 2px 5px; -webkit-print-color-adjust: exact; }
        .p-ap-groupe ul { margin: 0; padding-left: 16px; }
        .p-ap-groupe li { font-family: 'Inter', sans-serif; font-size: 11px; line-height: 1.6; color: var(--ink); }
        .p-ap-note { font-family: 'Inter', sans-serif; font-size: 10px; font-style: italic; color: var(--accent); margin-top: 0.8rem; }

        /* SOMMAIRE intelligent */
        .p-toc-list { column-count: 2; column-gap: 34px; margin-top: 0.5rem; }
        .p-toc-row { display: flex; align-items: baseline; gap: 10px; padding: 5px 4px; border-bottom: 1px solid var(--border); break-inside: avoid; }
        .p-toc-row.clickable { cursor: pointer; border-radius: 8px; transition: background 0.15s ease; }
        @media screen { .p-toc-row.clickable:hover { background: rgba(139,110,78,0.08); } .p-toc-row.clickable:hover .p-toc-label { color: var(--accent); } }
        .p-toc-label { font-family: 'Playfair Display', serif; font-size: 14px; font-weight: 700; color: var(--ink); }
        .p-toc-dots { flex: 1; border-bottom: 2px dotted var(--border); align-self: flex-end; margin-bottom: 4px; }
        .p-toc-page { font-size: 11.5px; font-weight: 700; color: var(--accent); flex-shrink: 0; }
        .p-toc-section-head { font-family: 'Syne', sans-serif; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: var(--accent); margin: 14px 0 4px; break-after: avoid; }
        .p-toc-row.toc-depth-1 { padding-left: 16px; border-bottom: 1px dashed var(--border); }
        .p-toc-row.toc-depth-1 .p-toc-label { font-size: 11.5px; font-weight: 600; font-family: 'Inter', sans-serif; }
        .p-toc-row.toc-depth-1::before { content: "└"; color: var(--accent); opacity: 0.5; }
        .p-toc-row.is-parent .p-toc-label { font-size: 13px; font-weight: 900; }
        .p-toc-row.is-parent { break-after: avoid; }
        .p-theme-imgs { display: flex; gap: 8px; margin-top: 10px; }
        .p-theme-imgs img { flex: 1; max-width: 33%; border-radius: 10px; max-height: 130px; object-fit: cover; }

        /* Matrice récapitulative des compétences */
        .recap-legend { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 18px; margin: 6px 0 14px; padding: 12px 14px; background: var(--bg-card) !important; border: 1px solid var(--border); border-radius: 12px; -webkit-print-color-adjust: exact; }
        .recap-legend-item { display: flex; align-items: baseline; gap: 8px; font-size: 10px; }
        .recap-legend-num { flex-shrink: 0; width: 18px; height: 18px; line-height: 18px; text-align: center; border-radius: 5px; background: var(--accent) !important; color: #fff !important; font-weight: 800; font-size: 9px; -webkit-print-color-adjust: exact; }
        .recap-legend-name { color: var(--ink); line-height: 1.25; }
        .recap-table { width: 100%; border-collapse: collapse; font-size: 10px; table-layout: fixed; background: #fff !important; -webkit-print-color-adjust: exact; }
        .recap-table th, .recap-table td { border: 1px solid var(--border); padding: 5px 4px; }
        .recap-comp-col { text-align: left; vertical-align: middle; }
        .recap-comp-col strong { color: var(--ink); margin-right: 4px; }
        .recap-num-th { text-align: center; font-weight: 800; font-size: 11px; color: var(--accent); background: var(--bg-card) !important; -webkit-print-color-adjust: exact; }
        .recap-cat-row td { font-weight: 800; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--ink); -webkit-print-color-adjust: exact; }
        .recap-x { display: inline-block; width: 17px; height: 17px; line-height: 17px; border-radius: 4px; font-weight: 900; font-size: 10px; color: #000; -webkit-print-color-adjust: exact; }

        /* Tableau officiel U61 — PORTRAIT, condensé pour tenir sur une page A4 */
        .p-comp-table-page { padding: 35px 28px 80px !important; }
        .competences-header-text { text-align: center; margin-bottom: 10px; }
        .competences-header-text h1 { font-size: 12px; font-weight: bold; margin: 0 0 3px; text-transform: uppercase; }
        .competences-header-text h2 { font-size: 13px; font-weight: bold; margin: 0; }
        .competences-table { width: 100%; border-collapse: collapse; font-size: 9px; border: 2px solid #000; background: #fff !important; -webkit-print-color-adjust: exact; table-layout: fixed; }
        .competences-table th, .competences-table td { border: 1px solid #000; padding: 2px 3px; vertical-align: middle; word-wrap: break-word; }
        .competences-table thead th { background-color: #f2f2f2 !important; -webkit-print-color-adjust: exact; }
        .competences-table tbody td { height: 16px; line-height: 1.2; }
        .table-header-left { text-align: left; vertical-align: top !important; font-size: 9px; }
        .etablissement-info { display: flex; flex-direction: column; margin-bottom: 6px; gap: 2px; }
        .nom-prenom-info { display: flex; justify-content: space-between; }
        .competences-table .text-center { text-align: center; }
        .sub-th { font-weight: normal; font-style: italic; font-size: 8px; }
        .sub-headers th { font-size: 8px; font-weight: normal; }
        .col-n, .col-o, .col-r { color: red; }
        .col-fin { font-size: 7.5px; }
        .cat-cell { text-align: center; font-weight: bold; }
        .bg-c2 { background-color: #92bce3 !important; -webkit-print-color-adjust: exact; }
        .bg-c15 { background-color: #fce83a !important; -webkit-print-color-adjust: exact; }
        .bg-c16 { background-color: #a4e174 !important; -webkit-print-color-adjust: exact; }
        .bg-c18 { background-color: #f5b085 !important; -webkit-print-color-adjust: exact; }
        .bold-text { font-weight: bold; }
        .competences-table .text-sm { font-size: 8px; }
        .competences-table .text-xs { font-size: 7.5px; text-align: center; }
        .signature-cell { font-size: 8px; font-style: italic; text-align: center; }
        .signature-cell div { font-size: 8px !important; line-height: 1.25 !important; }
        .center-bold { font-weight: bold; text-align: center; font-style: normal; }
      `}</style>
    </div>
  );
};

export default Impression;
