import { Flag } from 'lucide-react';
import { CONCLUSION_PAGES } from '../data/conclusion';
import './AvantPropos.css';

export default function Conclusion() {
  return (
    <div className="profil-wrap avant-propos">
      <div className="profil-header">
        <div className="profil-header-info">
          <div className="profil-eyebrow">RAPPORT D'ACTIVITÉS · ÉPREUVE U61</div>
          <h1 className="profil-name">Conclusion</h1>
          <div className="profil-sub">Bilan de mon alternance et projet professionnel</div>
        </div>
      </div>

      <div className="profil-body">
        {CONCLUSION_PAGES.map((page, i) => (
          <div key={page.id} className={i === 0 ? 'profil-col-left' : 'profil-col-right'}>
            <div className="profil-card">
              <h3 className="profil-card-title"><Flag size={15} /> {page.titre}</h3>
              {page.blocs.map(b => (
                <div key={b.titre} className="ap-groupe">
                  <div className="ap-groupe-head"><span className="ap-groupe-titre">{b.titre}</span></div>
                  {b.paragraphes.map((p, j) => <p key={j} className="ap-text">{p}</p>)}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
