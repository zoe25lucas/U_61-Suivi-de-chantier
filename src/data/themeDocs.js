// Thèmes dont le contenu est un document mis en page (générés depuis les fichiers Word).
// key   : dossier dans public/themes-doc/
// pages : nombre de pages du document (pour l'impression)
// Les informations sensibles (montants, n° de commande, codes chantier, coordonnées) sont masquées.
// head / foot : lignes (en pixels, image de 910 × 1287) des bandeaux "COMPÉTENCES VISÉES"
// (page 1) et "COMPÉTENCES ACQUISES" (pied de chaque page), recouverts à l'impression
// par les compétences cochées sur le site.
const HEAD = [194, 211];
const FOOT = [1179, 1194];
export const THEME_DOCS = {
  '56004993-938c-4225-8398-a8081774bb67': { key: 't1', pages: 15, head: HEAD, foot: FOOT }, // Réaliser une commande de matériaux
  '6250ddd4-7fa0-4015-95d1-360643b95f65': { key: 't2', pages: 24, head: HEAD, foot: FOOT }, // Le PPSPS et ses annexes
  '1980eb6d-fb3a-4858-9a0e-cc9cc5b76be0': { key: 't5', pages: 20, head: HEAD, foot: FOOT }, // Levage de dalles
  '32a4a32b-ce8d-459c-a86d-c2914a90d62a': { key: 't6', pages: 18, head: HEAD, foot: [1181, 1195] }, // Rehausse de la crête de surverse
  '2247835c-0022-4d03-a693-fabea70f38cd': { key: 't7', pages: 10, head: [198, 214], foot: FOOT }, // Réaliser un point 0
};

// Dimensions des images de page et colonnes du bandeau (en pixels de l'image)
export const DOC_PAGE = { w: 910, h: 1287, bandLeft: 77, badgesLeft: 253, bandRight: 836 };

export const themeDocPages = (doc) =>
  Array.from({ length: doc.pages }, (_, i) => `/themes-doc/${doc.key}/print/p-${String(i + 1).padStart(2, '0')}.jpg`);
