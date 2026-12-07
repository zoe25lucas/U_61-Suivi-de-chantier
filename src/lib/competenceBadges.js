// Pastilles de compétences (C2, C15, C16, C18) : tri et couleurs communs
// au site (thèmes mis en page) et à l'impression.

// Couleurs reprises des documents Word des thèmes (C15/C16 vert, C18 orange) ;
// C2 n'y figurait pas : bleu, comme sur la page Thèmes du site.
export const COMP_FAMILY_STYLE = {
  C2: { bg: '#E3EDF7', border: '#9BB8D6', fg: '#2D4F73' },
  C15: { bg: '#E4F2E7', border: '#9CC9A8', fg: '#2F5E3B' },
  C16: { bg: '#E4F2E7', border: '#9CC9A8', fg: '#2F5E3B' },
  C18: { bg: '#FDF0E4', border: '#E9B98F', fg: '#8A4B12' },
};

const parse = (code) => {
  const m = /^C(\d+)\.(\d+)/.exec(String(code).trim());
  return m ? [Number(m[1]), Number(m[2])] : [999, 999];
};

// "C16.3", "C2.1"… triés par famille puis par numéro, sans doublon
export const sortCompetences = (list) =>
  [...new Set((list || []).map(c => String(c).trim()).filter(Boolean))]
    .sort((a, b) => { const [fa, na] = parse(a); const [fb, nb] = parse(b); return fa - fb || na - nb; });

export const compStyle = (code) => COMP_FAMILY_STYLE[`C${parse(code)[0]}`] || COMP_FAMILY_STYLE.C16;

// Ligne "COMPÉTENCES VISÉES :" au format HTML du document (même mise en forme que l'export Word)
export const competencesRowHtml = (label, competences) => {
  const comps = sortCompetences(competences);
  const n = Math.max(comps.length, 1);
  const labelW = 23.22;
  const colW = ((100 - labelW) / n).toFixed(2);
  const span = (txt, color, extra = '') =>
    `<span style="font-family:Arial, Helvetica, sans-serif;font-size:10.0px;font-weight:700;color:${color};${extra}">${txt}</span>`;
  const cells = comps.map(c => {
    const s = compStyle(c);
    return `<td style="background:${s.bg};padding:2.0px 2.7px 2.0px 2.7px;vertical-align:middle;border-top:1px solid ${s.border};border-bottom:1px solid ${s.border};border-left:4px solid #FFFFFF;border-right:4px solid #FFFFFF"><p style="margin:0.0px 0 0.0px 0;text-align:center">${span(c, s.fg)}</p></td>`;
  }).join('');
  return `<table style="width:100%;table-layout:fixed;border-collapse:collapse"><colgroup><col style="width:${labelW}%">${comps.map(() => `<col style="width:${colW}%">`).join('')}</colgroup><tr><td style="padding:0.0px 4.0px 0.0px 0.0px;vertical-align:middle"><p style="margin:0.0px 0 0.0px 0">${span(label, '#8B6B4A', 'letter-spacing:1.3px')}</p></td>${cells || '<td></td>'}</tr></table>`;
};

// Remplace, dans le HTML d'un thème, la ligne "COMPÉTENCES VISÉES" par les compétences cochées
export const replaceCompetencesRow = (html, competences) => {
  if (!html || !competences || competences.length === 0) return html;
  const marker = html.indexOf('COMPÉTENCES VISÉES');
  if (marker < 0) return html;
  const start = html.lastIndexOf('<table', marker);
  const endTag = html.indexOf('</table>', marker);
  if (start < 0 || endTag < 0) return html;
  return html.slice(0, start) + competencesRowHtml('COMPÉTENCES VISÉES :', competences) + html.slice(endTag + '</table>'.length);
};
