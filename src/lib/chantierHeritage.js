// Héritage des informations communes d'un lot (chantier parent) vers ses sous-chantiers.
// Seuls les intervenants et les dates du marché sont communs ; le rôle, la description,
// le journal, les dates de début/fin, les photos… restent propres à chaque sous-chantier.
// Une valeur saisie sur le sous-chantier est toujours prioritaire.

export const INHERITED_FIELDS = ['maitreOuvrage', 'maitreOeuvre', 'csps', 'controleTechnique', 'marche'];
export const INHERITED_DATES = ['appelOffre', 'gagne'];

const isEmpty = (v) => v == null || String(v).trim() === '';

// Renvoie { values, dates, from } : valeurs affichées (propres ou héritées) et la liste des
// champs repris du lot (pour signaler "repris du lot").
export const withLotDefaults = (chantier, parent) => {
  const values = {};
  const dates = { ...(chantier?.datesChantier || {}) };
  const from = new Set();
  INHERITED_FIELDS.forEach(k => {
    if (isEmpty(chantier?.[k]) && parent && !isEmpty(parent[k])) { values[k] = parent[k]; from.add(k); }
    else values[k] = chantier?.[k];
  });
  INHERITED_DATES.forEach(k => {
    const pv = parent?.datesChantier?.[k];
    if (isEmpty(dates[k]) && !isEmpty(pv)) { dates[k] = pv; from.add(`dates.${k}`); }
  });
  return { values, dates, from };
};

export const findParent = (chantier, list) =>
  chantier?.parent_id ? (list || []).find(c => String(c.id) === String(chantier.parent_id)) || null : null;
