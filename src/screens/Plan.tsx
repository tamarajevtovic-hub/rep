import { useState } from 'react';
import { addDays, dayName, dayNum, monthKey, monthName, parseISO, startOfWeek, toISO, todayISO, uid } from '../lib/dates';
import { suggestRun, suggestWorkout } from '../lib/recommend';
import { useStore, useT } from '../lib/store';
import { DAY_NAMES, t, type Key, type Lang } from '../lib/i18n';
import type { Workout, WorkoutKind } from '../lib/types';
import { summary } from './Home';

type Status = 'done' | 'planned' | 'missed';
type View = 'week' | 'month';

function statusOf(w: Workout, today: string): Status {
  if (w.status === 'done') return 'done';
  return w.date < today ? 'missed' : 'planned';
}

const TAG: Record<Status, { key: Key; cls: string }> = {
  done: { key: 'st.done', cls: 'acid-tag' },
  planned: { key: 'st.planned', cls: 'pink-tag' },
  missed: { key: 'st.missed', cls: 'gray-tag' },
};

const KINDS: WorkoutKind[] = ['strength', 'run', 'basket', 'quick'];
const KIND_KEY: Record<WorkoutKind, Key> = { strength: 'kind.strength', run: 'kind.run', basket: 'kind.basket', quick: 'kind.quick' };

const byDate = (a: Workout, b: Workout) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

export function Plan({ onOpen }: { onOpen: (w: Workout) => void }) {
  const { data, setData } = useStore();
  const { lang, tr } = useT();
  const p = data.profile!;
  const today = todayISO();
  const [view, setView] = useState<View>('week');
  const [weekStart, setWeekStart] = useState(startOfWeek(today));
  const [month, setMonth] = useState(today.slice(0, 7) + '-01');
  const [selected, setSelected] = useState(today);
  const [adding, setAdding] = useState(false);

  /** Napravi trening date vrste. U režimu "Napravi mi plan" snaga i trčanje dobijaju predlog. */
  const make = (kind: WorkoutKind, date: string): Workout => {
    if (p.mode === 'plan' && kind === 'strength') return suggestWorkout(p, data.workouts, date, lang);
    if (p.mode === 'plan' && kind === 'run') return suggestRun(data.workouts, date, lang);
    return blank(kind, date, lang);
  };

  const quickAdd = (kind: WorkoutKind, date: string) => {
    const w = make(kind, date);
    setData((d) => ({ ...d, workouts: [...d.workouts, w] }));
  };

  const shiftMonth = (n: number) => {
    const d = parseISO(month);
    d.setMonth(d.getMonth() + n);
    setMonth(toISO(d));
  };

  const dateLabel = (d: string) =>
    lang === 'sr' ? `${dayNum(d)}. ${monthName(d, lang)}` : `${monthName(d, lang).slice(0, 3)} ${dayNum(d)}`;

  return (
    <div className="screen">
      <header className="row-between pad">
        <h1 className="pixel h1">{tr('plan.title')}</h1>
        <div className="seg" role="group">
          <button type="button" aria-pressed={view === 'week'} className={view === 'week' ? 'on' : ''} onClick={() => setView('week')}>{tr('plan.week')}</button>
          <button type="button" aria-pressed={view === 'month'} className={view === 'month' ? 'on' : ''} onClick={() => setView('month')}>{tr('plan.month')}</button>
        </div>
      </header>

      {view === 'week' ? (
        <WeekView
          weekStart={weekStart}
          setWeekStart={setWeekStart}
          today={today}
          lang={lang}
          dateLabel={dateLabel}
          onOpen={onOpen}
        />
      ) : (
        <MonthView
          month={month}
          shiftMonth={shiftMonth}
          resetMonth={() => { setMonth(today.slice(0, 7) + '-01'); setSelected(today); }}
          selected={selected}
          setSelected={setSelected}
          today={today}
          lang={lang}
          dateLabel={dateLabel}
          onOpen={onOpen}
          onQuickAdd={quickAdd}
          target={p.monthlyTarget}
        />
      )}

      {view === 'week' && (
        <footer className="foot grid2">
          <button type="button" className="btn ghost" onClick={() => onOpen(blank('quick', today, lang))}>{tr('plan.quick')}</button>
          <button type="button" className="btn acid" onClick={() => setAdding(true)}>{tr('plan.add')}</button>
        </footer>
      )}

      {adding && (
        <AddSheet
          suggest={p.mode === 'plan'}
          onClose={() => setAdding(false)}
          onPick={(kind, date, suggest) => {
            setAdding(false);
            onOpen(suggest ? make(kind, date) : blank(kind, date, lang));
          }}
        />
      )}
    </div>
  );
}

function WorkoutRow({ w, today, lang, onOpen, showDate = true }: { w: Workout; today: string; lang: Lang; onOpen: (w: Workout) => void; showDate?: boolean }) {
  const st = statusOf(w, today);
  return (
    <button type="button" className={`wrow ${st}`} onClick={() => onOpen(w)}>
      {showDate ? (
        <div className="wdate"><div className="xs muted">{dayName(w.date, lang)}</div><div className="pixel small">{dayNum(w.date)}</div></div>
      ) : (
        <i className={`kmark k-${w.kind} ${st}`} aria-hidden="true" />
      )}
      <div className="grow left">
        <div className="wtitle">{w.title}</div>
        <div className="muted small">{summary(w, lang)}</div>
      </div>
      <span className={`tag ${TAG[st].cls}`}>{t(lang, TAG[st].key)}</span>
    </button>
  );
}

function WeekView({ weekStart, setWeekStart, today, lang, dateLabel, onOpen }: {
  weekStart: string; setWeekStart: (s: string) => void; today: string; lang: Lang; dateLabel: (d: string) => string; onOpen: (w: Workout) => void;
}) {
  const { data } = useStore();
  const { tr } = useT();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const inWeek = data.workouts.filter((w) => w.date >= weekStart && w.date <= days[6]).sort(byDate);

  const dot = (d: string) => {
    const ws = data.workouts.filter((w) => w.date === d);
    if (ws.some((w) => w.status === 'done')) return 'done';
    if (ws.some((w) => statusOf(w, today) === 'missed')) return 'missed';
    if (ws.length) return 'planned';
    return 'none';
  };

  const section = (w: Workout) => (w.date < today ? 'past' : w.date === today ? 'today' : 'next');
  let lastSection = '';

  return (
    <>
      <div className="row-between nav-row">
        <button type="button" className="icon-btn" aria-label={tr('plan.prev')} onClick={() => setWeekStart(addDays(weekStart, -7))}>‹</button>
        <button type="button" className="chip small-chip" onClick={() => setWeekStart(startOfWeek(today))}>{dateLabel(weekStart)} – {dateLabel(days[6])}</button>
        <button type="button" className="icon-btn" aria-label={tr('plan.next')} onClick={() => setWeekStart(addDays(weekStart, 7))}>›</button>
      </div>
      <div className="week">
        {days.map((d) => (
          <div key={d} className={d === today ? 'day today' : 'day'}>
            <div className="xs">{dayName(d, lang)}</div>
            <div className="pixel small">{dayNum(d)}</div>
            <div className={`dot ${dot(d)}`} />
          </div>
        ))}
      </div>
      <div className="legend">
        <span><i className="dot done" />{tr('lg.done')}</span>
        <span><i className="dot planned" />{tr('lg.planned')}</span>
        <span><i className="dot missed" />{tr('lg.missed')}</span>
      </div>

      <main className="scroll stack10">
        {inWeek.length === 0 && <div className="empty">{tr('plan.empty')}</div>}
        {inWeek.map((w) => {
          const s = section(w);
          const head = s !== lastSection ? s : null;
          lastSection = s;
          return (
            <div key={w.id} className="stack10">
              {head && <div className={`pixel tiny sec-${s === 'today' ? 'acid' : s === 'next' ? 'pink' : 'muted'}`}>{tr(`sec.${s}` as Key)}</div>}
              <WorkoutRow w={w} today={today} lang={lang} onOpen={onOpen} />
            </div>
          );
        })}
      </main>
    </>
  );
}

function MonthView({ month, shiftMonth, resetMonth, selected, setSelected, today, lang, dateLabel, onOpen, onQuickAdd, target }: {
  month: string; shiftMonth: (n: number) => void; resetMonth: () => void; selected: string; setSelected: (d: string) => void;
  today: string; lang: Lang; dateLabel: (d: string) => string; onOpen: (w: Workout) => void; onQuickAdd: (k: WorkoutKind, d: string) => void; target: number;
}) {
  const { data } = useStore();
  const { tr } = useT();
  const first = parseISO(month);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => addDays(month, i)),
  ];
  const mk = monthKey(month);
  const inMonth = data.workouts.filter((w) => monthKey(w.date) === mk);
  const doneCount = inMonth.filter((w) => w.status === 'done').length;
  const plannedCount = inMonth.filter((w) => w.status === 'planned' && w.date >= today).length;
  const selectedInMonth = monthKey(selected) === mk;
  const dayWorkouts = data.workouts.filter((w) => w.date === selected);

  return (
    <>
      <div className="row-between nav-row">
        <button type="button" className="icon-btn" aria-label={tr('plan.prevMonth')} onClick={() => shiftMonth(-1)}>‹</button>
        <button type="button" className="chip small-chip" onClick={resetMonth}>{monthName(month, lang)} {first.getFullYear()}</button>
        <button type="button" className="icon-btn" aria-label={tr('plan.nextMonth')} onClick={() => shiftMonth(1)}>›</button>
      </div>

      <main className="scroll stack12">
        <div className="mgrid" role="grid">
          {DAY_NAMES[lang].map((n) => <div key={n} className="mhead">{n.slice(0, lang === 'sr' ? 3 : 2)}</div>)}
          {cells.map((d, i) => {
            if (!d) return <div key={`e${i}`} />;
            const ws = data.workouts.filter((w) => w.date === d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={d === selected}
                aria-label={dateLabel(d)}
                className={`mday${d === today ? ' today' : ''}${d === selected ? ' sel' : ''}${d < today ? ' past' : ''}`}
                onClick={() => setSelected(d)}
              >
                <span className="mnum">{dayNum(d)}</span>
                <span className="marks">
                  {ws.slice(0, 3).map((w) => <i key={w.id} className={`kmark k-${w.kind} ${statusOf(w, today)}`} />)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="kind-legend">
          {KINDS.map((k) => <span key={k}><i className={`kmark k-${k} planned`} />{tr(KIND_KEY[k])}</span>)}
        </div>

        <div className="muted small">
          {tr('plan.monthStats', { done: doneCount, planned: plannedCount, target })}
        </div>

        {selectedInMonth && (
          <section className="card stack10">
            <div className="row-between">
              <div className="pixel small">{dayName(selected, lang)} · {dateLabel(selected)}</div>
              {selected < today && <span className="muted xs">{tr('plan.pastDay')}</span>}
            </div>
            {dayWorkouts.length === 0 && <div className="muted small">{tr('plan.dayEmpty')}</div>}
            {dayWorkouts.map((w) => <WorkoutRow key={w.id} w={w} today={today} lang={lang} onOpen={onOpen} showDate={false} />)}
            <div className="muted xs">{tr('plan.tapToAdd')}</div>
            <div className="grid4">
              {KINDS.map((k) => (
                <button key={k} type="button" className={`addk k-${k}`} onClick={() => onQuickAdd(k, selected)}>
                  <i className={`kmark k-${k} planned`} aria-hidden="true" />+ {tr(KIND_KEY[k])}
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}

export function blank(kind: WorkoutKind, date: string, lang: Lang = 'sr'): Workout {
  const titleKey: Key = kind === 'run' ? 'blank.run' : kind === 'quick' ? 'blank.quick' : kind === 'basket' ? 'blank.basket' : 'blank.strength';
  return {
    id: uid(),
    date,
    status: 'planned',
    kind,
    title: t(lang, titleKey),
    exercises: [],
    run: kind === 'run' ? {} : undefined,
    basket: kind === 'basket' ? { type: 'trening' } : undefined,
    durationMin: kind === 'basket' ? 60 : undefined,
    source: 'rucno',
  };
}

function AddSheet({ suggest, onClose, onPick }: { suggest: boolean; onClose: () => void; onPick: (k: WorkoutKind, date: string, suggest: boolean) => void }) {
  const { tr } = useT();
  const [date, setDate] = useState(addDays(todayISO(), 1));
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet stack12" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={tr('add.title')}>
        <div className="pixel small">{tr('add.title')}</div>
        <label className="field">
          <span className="muted small">{tr('add.day')}</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        {suggest && (
          <div className="grid2">
            <button type="button" className="btn acid" onClick={() => onPick('strength', date, true)}>{tr('add.sugStrength')}</button>
            <button type="button" className="btn acid" onClick={() => onPick('run', date, true)}>{tr('add.sugRun')}</button>
          </div>
        )}
        <div className="grid2">
          <button type="button" className="btn ghost" onClick={() => onPick('strength', date, false)}>{tr('add.strength')}</button>
          <button type="button" className="btn ghost" onClick={() => onPick('run', date, false)}>{tr('add.run')}</button>
          <button type="button" className="btn ghost" onClick={() => onPick('basket', date, false)}>{tr('kind.basket')}</button>
          <button type="button" className="btn ghost" onClick={() => onPick('quick', date, false)}>{tr('add.quick')}</button>
        </div>
        <button type="button" className="btn ghost" onClick={onClose}>{tr('cancel')}</button>
      </div>
    </div>
  );
}
