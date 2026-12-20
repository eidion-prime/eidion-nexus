import { useState } from 'react';
import { loadProfile, saveProfile, greeting, exportProfile, importProfile, LANGUAGES, THEMES } from './profilePrefs.js';

export default function ProfilePanel() {
  const [profile, setProfile] = useState(() => loadProfile());
  const [status, setStatus] = useState('');
  const update = (patch) => {
    const next = { ...profile, ...patch };
    const r = saveProfile(next);
    setProfile(r.profile);
    setStatus(r.ok ? 'Saved on this device.' : 'Could not save on this device.');
  };
  const doExport = () => {
    const blob = new Blob([exportProfile(profile)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'eidion-profile.json'; a.click();
    URL.revokeObjectURL(a.href);
  };
  const doImport = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = importProfile(await f.text());
    if (!r.ok) { setStatus(r.error); return; }
    update(r.profile); setStatus('Profile imported.');
  };
  return (
    <section className="profile-panel" aria-label="EIDION profile and preferences">
      <h2>{greeting(profile)}</h2>
      <label>Display name<input value={profile.displayName} maxLength={60}
        onChange={(e) => update({ displayName: e.target.value })} /></label>
      <label>Language<select value={profile.language} onChange={(e) => update({ language: e.target.value })}>
        {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}</select></label>
      <label>Theme<select value={profile.theme} onChange={(e) => update({ theme: e.target.value })}>
        {THEMES.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
      <label><input type="checkbox" checked={profile.reducedMotion}
        onChange={(e) => update({ reducedMotion: e.target.checked })} /> Reduced motion</label>
      <label><input type="checkbox" checked={profile.ambientMode}
        onChange={(e) => update({ ambientMode: e.target.checked })} /> Ambient mode</label>
      <p>Confirm before send / spend / delete stays on unless you turn it off in Settings.</p>
      <button type="button" onClick={doExport}>Export profile</button>
      <label>Import profile<input type="file" accept="application/json" onChange={doImport} /></label>
      {status && <p role="status">{status}</p>}
      <p>Stored only on this device. No account, no tracking.</p>
    </section>
  );
}
