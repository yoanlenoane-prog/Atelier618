import type { InputHTMLAttributes, ReactNode } from 'react';
import type { Coordonnees } from '../types';
import type { ChampsAdresse } from '../lib/adresse';

export function Champ({ label, value, onChange, full, ...input }: { label: string; value?: string; onChange: (v: string) => void; full?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <label className={'f' + (full ? ' full' : '')}>
      {label}
      <input type="text" {...input} value={value || ''} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function ChampsRueVille({ rue, codePostal, ville, onChange }: Partial<ChampsAdresse> & { onChange: (m: Partial<ChampsAdresse>) => void }) {
  return (
    <>
      <Champ label="Rue" full value={rue} onChange={(v) => onChange({ rue: v })} />
      <div className="full cp-ville">
        <Champ label="Code postal" inputMode="numeric" value={codePostal} onChange={(v) => onChange({ codePostal: v })} />
        <Champ label="Ville" value={ville} onChange={(v) => onChange({ ville: v })} />
      </div>
    </>
  );
}

export function ChampsTelMail({ telephone, email, onChange }: Coordonnees & { onChange: (m: Partial<Coordonnees>) => void }) {
  return (
    <div className="full paire">
      <Champ label="Téléphone" type="tel" value={telephone} onChange={(v) => onChange({ telephone: v })} />
      <Champ label="Mail" type="email" value={email} onChange={(v) => onChange({ email: v })} />
    </div>
  );
}

export function Encart({ titre, libre, children }: { titre: string; libre?: boolean; children: ReactNode }) {
  return (
    <section className="encart" aria-label={titre}>
      <h3>{titre}</h3>
      <div className={libre ? 'stack' : 'form-grid'} style={libre ? { alignItems: 'stretch' } : undefined}>{children}</div>
    </section>
  );
}
