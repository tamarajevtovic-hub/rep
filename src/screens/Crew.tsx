import { useState } from 'react';
import {
  clearPendingCrewCode, createCrew, joinCrew, pendingCrewCode, sendCode, sendPoke, verifyCode, type CrewState,
} from '../lib/cloud';
import { useCloud } from '../lib/cloudStore';
import { addDays, daysBetween, todayISO } from '../lib/dates';
import { LINES } from '../lib/i18n';
import { useT } from '../lib/store';
import { Sprite } from '../components/ui';
import { summary } from './Home';

function errMsg(e: unknown): string {
  return (e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e));
}

/** Panel ekipe u Svetilištu: prijava, pravljenje/ulazak, članovi, bockanje i feed. */
export function CrewPanel({ onToast }: { onToast: (m: string) => void }) {
  const cloud = useCloud();
  const { tr } = useT();

  if (!cloud.enabled) {
    return (
      <section className="card stack8">
        <div className="pixel small">{tr('sa.crew')}</div>
        <div className="muted small">{tr('sa.crewText')}</div>
        <span className="tag gray-tag self-start">{tr('sa.soon')}</span>
      </section>
    );
  }
  const err = cloud.error ? <div className="warn small">{tr('cr.err', { msg: cloud.error })}</div> : null;
  if (!cloud.userId) return <Login onToast={onToast} />;
  if (!cloud.crew?.crew) return <>{err}<NoCrew onToast={onToast} /></>;
  return <>{err}<CrewView state={cloud.crew} onToast={onToast} /></>;
}

function Login({ onToast }: { onToast: (m: string) => void }) {
  const { tr } = useT();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = pendingCrewCode();

  return (
    <section className="card stack10">
      <div className="pixel small">{tr('sa.crew')}</div>
      {pending && <span className="tag pink-tag self-start">{tr('cr.pending', { code: pending })}</span>}
      <div className="muted small">{tr('cr.loginText')}</div>
      {!sent ? (
        <>
          <label className="field">
            <span className="muted xs">{tr('cr.email')}</span>
            <input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button type="button" className="btn acid" disabled={busy || !/.+@.+\..+/.test(email)} onClick={async () => {
            setBusy(true);
            try { await sendCode(email); setSent(true); } catch (e) { onToast(tr('cr.err', { msg: errMsg(e) })); }
            setBusy(false);
          }}>{tr('cr.sendCode')}</button>
        </>
      ) : (
        <>
          <div className="small">{tr('cr.codeSent', { email })}</div>
          <label className="field">
            <span className="muted xs">{tr('cr.code')}</span>
            <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          </label>
          <button type="button" className="btn acid" disabled={busy || code.length < 6} onClick={async () => {
            setBusy(true);
            try { await verifyCode(email, code); } catch { onToast(tr('cr.badCode')); }
            setBusy(false);
          }}>{tr('cr.enter')}</button>
          <button type="button" className="link-btn self-start" onClick={() => { setSent(false); setCode(''); }}>{tr('cr.otherEmail')}</button>
        </>
      )}
    </section>
  );
}

function NoCrew({ onToast }: { onToast: (m: string) => void }) {
  const { tr } = useT();
  const cloud = useCloud();
  const [name, setName] = useState('');
  const [code, setCode] = useState(pendingCrewCode() ?? '');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      clearPendingCrewCode();
      await cloud.refresh();
    } catch (e) {
      const m = errMsg(e);
      onToast(m.includes('crew not found') ? tr('cr.noSuchCrew') : tr('cr.err', { msg: m }));
    }
    setBusy(false);
  };

  return (
    <section className="card stack10">
      <div className="pixel small">{tr('sa.crew')}</div>
      <div className="muted small">{tr('cr.noCrew')}</div>
      <label className="field">
        <span className="muted xs">{tr('cr.joinCode')}</span>
        <input value={code} autoCapitalize="characters" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
      </label>
      <button type="button" className="btn acid" disabled={busy || code.length < 4} onClick={() => run(() => joinCrew(code))}>{tr('cr.join')}</button>
      <div className="muted xs center">{tr('cr.or')}</div>
      <label className="field">
        <span className="muted xs">{tr('cr.crewName')}</span>
        <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
      </label>
      <button type="button" className="btn ghost" disabled={busy || !name.trim()} onClick={() => run(() => createCrew(name))}>{tr('cr.create')}</button>
    </section>
  );
}

function CrewView({ state, onToast }: { state: CrewState; onToast: (m: string) => void }) {
  const { lang, tr } = useT();
  const cloud = useCloud();
  const today = todayISO();
  const weekFrom = addDays(today, -6);
  const crew = state.crew!;
  const nameOf = (id: string) => state.members.find((m) => m.id === id)?.name ?? '?';
  const feed = state.workouts
    .filter((w) => w.status === 'done' && w.date <= today)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 15);

  const ago = (d: string) => {
    const n = daysBetween(d, today);
    return n === 0 ? tr('cr.ago0') : n === 1 ? tr('cr.ago1') : tr('cr.agoN', { n });
  };

  const invite = async () => {
    const url = `${window.location.origin}${window.location.pathname}?ekipa=${crew.code}`;
    const text = tr('cr.shareText', { code: crew.code });
    try {
      if (navigator.share) await navigator.share({ title: 'REP', text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); onToast(tr('cr.copied')); }
    } catch { /* korisnik je odustao */ }
  };

  const poke = async (to: string, name: string) => {
    const list = LINES[lang].poke;
    try {
      await sendPoke(cloud.userId!, to, list[Math.floor(Math.random() * list.length)]);
      onToast(tr('cr.poked', { name }));
    } catch (e) {
      onToast(tr('cr.err', { msg: errMsg(e) }));
    }
  };

  return (
    <>
      <section className="card stack10">
        <div className="row-between">
          <div className="pixel small">{crew.name.toUpperCase()}</div>
          <button type="button" className="link-btn" disabled={cloud.syncing} onClick={() => cloud.refresh()}>{tr('cr.refresh')}</button>
        </div>
        <div className="row-between">
          <span className="pixel acid">{tr('cr.codeLabel', { code: crew.code })}</span>
          <button type="button" className="btn ghost small-btn" onClick={invite}>{tr('cr.share')}</button>
        </div>
        <div className="label">{tr('cr.members')}</div>
        <div className="stack8">
          {state.members.map((m) => {
            const week = state.workouts.filter((w) => w.userId === m.id && w.status === 'done' && w.date >= weekFrom && w.date <= today).length;
            const me = m.id === cloud.userId;
            return (
              <div key={m.id} className="member">
                <Sprite animal={m.companion} px={3} sleepy={week === 0} />
                <div className="grow">
                  <div className="wtitle">{m.name}{me ? ` (${tr('cr.you')})` : ''}</div>
                  <div className="muted xs">{tr('cr.thisWeek', { n: week })}</div>
                </div>
                {!me && <button type="button" className="btn ghost small-btn" onClick={() => poke(m.id, m.name)}>{tr('cr.poke')}</button>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="card stack8">
        <div className="pixel small">{tr('cr.feed')}</div>
        {feed.length === 0 && <div className="muted small">{tr('cr.feedEmpty')}</div>}
        {feed.map((w) => (
          <div key={`${w.userId}-${w.id}`} className="feed-row">
            <div><b>{nameOf(w.userId)}</b> · {w.title}</div>
            <div className="muted xs">{summary(w, lang)} · {ago(w.date)}</div>
          </div>
        ))}
      </section>
    </>
  );
}
