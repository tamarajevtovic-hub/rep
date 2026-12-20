import { useEffect, useState } from 'react';
import { RESCUE_COST } from '../lib/animals';
import { DECOR, decorById } from '../lib/decor';
import { OUTFITS } from '../lib/outfits';
import { ANIMAL_LABELS, type Key } from '../lib/i18n';
import { addDays, todayISO } from '../lib/dates';
import {
  buyDecoration, buyOutfit, feed, keysAvailable, moveDecoration, nextRescueAnimal, removeDecoration, rescue, seedsAvailable, toggleOutfit,
} from '../lib/game';
import { storyFor } from '../lib/stories';
import { useStore, useT } from '../lib/store';
import type { AnimalId, Rescued } from '../lib/types';
import { World, type WorldAnimal } from '../components/cozy/World';
import { CritterPortrait } from '../components/cozy/Critter';
import { DecorThumb } from '../components/cozy/Decor';
import { OutfitLayer } from '../components/cozy/Outfit';
import { crewMood } from '../lib/cloud';
import { useCloud } from '../lib/cloudStore';
import { CrewPanel } from './Crew';

interface StoryTarget {
  animal: AnimalId;
  name: string;
  tag: string;
}

function useSanctuaryState() {
  const { data } = useStore();
  const cloud = useCloud();
  const p = data.profile!;
  const today = todayISO();
  const weekAgo = addDays(today, -6);
  const recent = data.workouts.filter((w) => w.status === 'done' && w.date >= weekAgo && w.date <= today).length;
  const inCrew = !!cloud.crew?.crew;
  const soloMood = recent >= 3 ? 'cveta' : recent >= 1 ? 'ok' : 'pospano';
  const mood = inCrew ? crewMood(cloud.crew!, today) : soloMood;
  const wearing = data.game.wearing;
  const herd: WorldAnimal[] = inCrew
    ? cloud.crew!.members.flatMap((m) => [
        { animal: m.companion, key: `${m.id}-c`, wearing: m.id === cloud.userId ? wearing : undefined },
        ...m.animals.map((a, i) => ({ animal: a.animal, key: `${m.id}-${i}` })),
      ])
    : [{ animal: p.companion, key: 'c', wearing }, ...data.game.rescued.map((r, i) => ({ animal: r.animal, key: `r${i}` }))];
  return { mood, herd, inCrew, cloud, today };
}

export function Sanctuary({ onToast }: { onToast: (msg: string) => void }) {
  const { data, setData } = useStore();
  const { lang, tr } = useT();
  const A = ANIMAL_LABELS[lang];
  const p = data.profile!;
  const keys = keysAvailable(data);
  const seeds = seedsAvailable(data);
  const { mood, herd, inCrew, cloud, today } = useSanctuaryState();
  const next = nextRescueAnimal(data);
  const [full, setFull] = useState(false);
  const [story, setStory] = useState<StoryTarget | null>(null);
  const [rescuing, setRescuing] = useState<Rescued | null>(null);

  const doRescue = () => {
    const r = rescue(data);
    if (!r.rescued) return;
    setData(() => r.data);
    setRescuing(r.rescued);
  };

  return (
    <div className="scroll stack16 pad-top">
      <header className="stack8">
        <div className="row10">
          <h1 className="pixel h1 acid">{tr('sa.title')}</h1>
          <span className="sticker pink-sticker">NO CAGES</span>
        </div>
        <div className="muted">{tr('sa.stats2', { n: data.game.rescued.length, k: keys, s: seeds })}</div>
        {inCrew && <div className="muted small">{tr('sa.crewStats', { name: cloud.crew!.crew!.name, n: cloud.crew!.members.length, a: herd.length })}</div>}
      </header>

      <button type="button" className="u-preview" onClick={() => setFull(true)} aria-label={tr('u.enter')}>
        <World animals={herd} decorations={data.game.decorations} mood={mood} lang={lang} compact />
        <span className="u-enter">{tr('u.enter')}</span>
      </button>
      <div className="muted small">{tr(`sa.${mood}` as Key)}</div>

      <section className="card stack10">
        <div className="row-between">
          <div className="pixel small">{tr('sa.next')}</div>
          <div className="pixel small acid">{Math.min(keys, RESCUE_COST)}/{RESCUE_COST}</div>
        </div>
        <div className="muted small">{tr('sa.how', { n: RESCUE_COST })}</div>
        <button type="button" className="btn acid" disabled={keys < RESCUE_COST} onClick={doRescue}>
          {keys >= RESCUE_COST ? tr('sa.rescue', { animal: A[next].toUpperCase() }) : tr('sa.moreKeys', { n: RESCUE_COST - keys })}
        </button>
      </section>

      <section className="grid2">
        <button type="button" className="pet-card shadow-cyan" onClick={() => setStory({ animal: p.companion, name: p.companionName, tag: tr('sa.companion') })}>
          <CritterPortrait kind={p.companion} size={120} overlay={<OutfitLayer animal={p.companion} wearing={data.game.wearing} />} />
          <div className="pixel tiny">{p.companionName.toUpperCase()}</div>
          <div className="small center">{tr('sa.companion')}</div>
        </button>
        {data.game.rescued.map((r, i) => (
          <button key={i} type="button" className={`pet-card ${r.rare ? 'shadow-pink' : 'shadow-acid'}`} onClick={() => setStory({ animal: r.animal, name: r.name, tag: `${r.rare ? `${tr('sa.rare')} · ` : ''}${A[r.animal]}` })}>
            <CritterPortrait kind={r.animal} size={120} />
            <div className="pixel tiny">{r.name.toUpperCase()}</div>
            <div className="small center">{r.rare ? `${tr('sa.rare')} · ` : ''}{A[r.animal]}</div>
          </button>
        ))}
        {!data.game.rareMonths.includes(today.slice(0, 7)) && (
          <div className="pet-card locked pink-border">
            <div className="pixel big pink">?</div>
            <div className="pixel tiny pink">{tr('sa.rare')}</div>
            <div className="small center muted">{tr('sa.rareText', { n: p.monthlyTarget })}</div>
          </div>
        )}
      </section>

      <div className="muted small">{tr('u.shopHint')}</div>

      <CrewPanel onToast={onToast} />

      {story && <StorySheet story={story} onClose={() => setStory(null)} />}
      {rescuing && (
        <RescueOverlay
          r={rescuing}
          onDone={() => { setRescuing(null); setFull(true); onToast(tr('sa.rescued', { animal: A[rescuing.animal], name: rescuing.name })); }}
        />
      )}
      {full && <SanctuaryFull onClose={() => setFull(false)} onToast={onToast} />}
    </div>
  );
}

function StorySheet({ story, onClose }: { story: StoryTarget; onClose: () => void }) {
  const { lang, tr } = useT();
  const { data } = useStore();
  const isCompanion = story.animal === data.profile?.companion && story.tag === tr('sa.companion');
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet stack12 center-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={story.name}>
        <CritterPortrait kind={story.animal} size={200} overlay={isCompanion ? <OutfitLayer animal={story.animal} wearing={data.game.wearing} /> : undefined} />
        <div className="pixel">{story.name.toUpperCase()}</div>
        <div className="muted small">{story.tag}</div>
        <p className="story">{storyFor(story.animal, lang).story}</p>
        <p className="small"><b className="acid">{tr('story.likes')}</b> {storyFor(story.animal, lang).likes}</p>
        <button type="button" className="btn ghost" onClick={onClose}>{tr('story.close')}</button>
      </div>
    </div>
  );
}

const CONFETTI = ['#ff4d9a', '#ffd23f', '#4de1ff', '#7ed957', '#ff8a3d', '#fff'];

function RescueOverlay({ r, onDone }: { r: Rescued; onDone: () => void }) {
  const { lang, tr } = useT();
  const A = ANIMAL_LABELS[lang];
  return (
    <div className="rescue" role="dialog" aria-label={tr('u.rescueTitle', { name: r.name })}>
      <div className="stage">
        <div className="who"><CritterPortrait kind={r.animal} size={190} /></div>
        <div className="cage" aria-hidden="true">
          <div className="roof" style={{ ['--fx' as string]: '0px', ['--fr' as string]: '-20deg' }} />
          {[20, 55, 90, 125, 160, 195, 222].map((x, i) => (
            <div key={x} className="bar" style={{ left: x, ['--fx' as string]: `${(i - 3) * 70}px`, ['--fr' as string]: `${(i - 3) * 40}deg` }} />
          ))}
        </div>
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} className="conf" style={{ background: CONFETTI[i % CONFETTI.length], ['--cx' as string]: `${Math.cos(i) * 180}px`, ['--cy' as string]: `${Math.sin(i * 1.7) * 160 - 60}px` }} />
        ))}
      </div>
      <h2>{tr('u.rescueTitle', { name: r.name })}</h2>
      <p>{r.rare ? `${tr('sa.rare')} · ` : ''}{A[r.animal]}. {storyFor(r.animal, lang).story}</p>
      <button type="button" className="u-btn primary" onClick={onDone}>{tr('u.letOut')}</button>
    </div>
  );
}

type Sheet = null | 'shop' | 'animals';

function SanctuaryFull({ onClose, onToast }: { onClose: () => void; onToast: (m: string) => void }) {
  const { data, setData } = useStore();
  const { lang, tr } = useT();
  const { mood, herd, today } = useSanctuaryState();
  const seeds = seedsAvailable(data);
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [feeding, setFeeding] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [tab, setTab] = useState<'decor' | 'outfit'>('decor');
  const [story, setStory] = useState<StoryTarget | null>(null);
  const fedToday = data.game.lastFed === today;

  // preko celog ekrana i na telefonima gde pregledač to dozvoljava
  useEffect(() => {
    const el = document.documentElement;
    el.requestFullscreen?.().catch(() => {});
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [onClose]);

  const doFeed = () => {
    const r = feed(data, today);
    if (!r.ok) return;
    setData(() => r.data);
    setFeeding(true);
    onToast(tr('u.fed'));
    setTimeout(() => setFeeding(false), 9000);
  };

  const buy = (id: string) => {
    const r = buyDecoration(data, id);
    if (!r.ok) return;
    setData(() => r.data);
    setSheet(null);
    setEditing(true);
    setSelected(r.data.game.decorations[r.data.game.decorations.length - 1].id);
  };

  const A = ANIMAL_LABELS[lang];
  const p = data.profile!;

  return (
    <div className="u-full" role="dialog" aria-label={tr('sa.title')}>
      <World
        animals={herd}
        decorations={data.game.decorations}
        mood={mood}
        lang={lang}
        editing={editing}
        selected={selected}
        onSelect={setSelected}
        onMove={(id, x, y) => setData((d) => moveDecoration(d, id, x, y))}
        feeding={feeding}
      />

      <div className="u-top">
        <button type="button" className="u-round" aria-label={tr('story.close')} onClick={onClose}>×</button>
        <span className="u-chip">{tr('u.keys', { n: keysAvailable(data) })}</span>
        <span className="u-chip">{tr('deco.seeds', { n: seeds })}</span>
      </div>
      {editing && <div className="u-hint">{tr('deco.dragHint')}</div>}

      <div className="u-bottom">
        {editing ? (
          <>
            {selected && (
              <button type="button" className="u-btn" onClick={() => { setData((d) => removeDecoration(d, selected)); setSelected(null); }}>
                {tr('deco.remove', { n: Math.floor((decorById(data.game.decorations.find((x) => x.id === selected)?.item ?? '')?.price ?? 0) / 2) })}
              </button>
            )}
            <button type="button" className="u-btn primary" onClick={() => { setEditing(false); setSelected(null); }}>{tr('u.done')}</button>
          </>
        ) : (
          <>
            <button type="button" className="u-btn primary" disabled={fedToday} onClick={doFeed}>{fedToday ? tr('u.fedAlready') : tr('u.feed')}</button>
            <button type="button" className="u-btn" onClick={() => setSheet('shop')}>{tr('u.shop')}</button>
            {data.game.decorations.length > 0 && <button type="button" className="u-btn" onClick={() => setEditing(true)}>{tr('deco.arrange')}</button>}
            <button type="button" className="u-btn" onClick={() => setSheet('animals')}>{tr('u.animals')}</button>
          </>
        )}
      </div>

      {sheet && (
        <div className="u-sheet-bg" onClick={() => setSheet(null)}>
          <div className="u-sheet" onClick={(e) => e.stopPropagation()}>
            {sheet === 'shop' ? (
              <>
                <div className="row-between"><h2>{tr('u.shop')}</h2><span className="u-chip">{tr('deco.seeds', { n: seeds })}</span></div>
                <div className="u-tabs">
                  <button type="button" aria-pressed={tab === 'decor'} onClick={() => setTab('decor')}>{tr('u.tabDecor')}</button>
                  <button type="button" aria-pressed={tab === 'outfit'} onClick={() => setTab('outfit')}>{tr('u.tabOutfit', { name: p.companionName })}</button>
                </div>
                {tab === 'decor' ? (
                  <>
                    <div className="u-muted">{tr('deco.how')}</div>
                    <div className="u-grid">
                      {DECOR.map((item) => (
                        <button key={item.id} type="button" className="u-item" disabled={seeds < item.price} onClick={() => buy(item.id)}>
                          <DecorThumb id={item.id} size={70} />
                          <span>{lang === 'en' ? item.en : item.label}</span>
                          <span className="price">{item.price}</span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="u-muted">{tr('u.outfitHow')}</div>
                    <div className="u-grid">
                      {OUTFITS.map((o) => {
                        const owned = data.game.outfits.includes(o.id);
                        const on = data.game.wearing[o.slot] === o.id;
                        return (
                          <button key={o.id} type="button" className={`u-item${on ? ' on' : ''}`} disabled={!owned && seeds < o.price}
                            onClick={() => {
                              if (owned) setData((d) => toggleOutfit(d, o.id));
                              else { const r = buyOutfit(data, o.id); if (r.ok) setData(() => r.data); }
                            }}>
                            <CritterPortrait kind={p.companion} size={86} overlay={<OutfitLayer animal={p.companion} wearing={{ [o.slot]: o.id }} />} />
                            <span>{lang === 'en' ? o.en : o.label}</span>
                            <span className="price">{owned ? (on ? tr('u.wearing') : tr('u.wear')) : o.price}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                <h2>{tr('u.animals')}</h2>
                <div className="u-grid">
                  <button type="button" className="u-item" onClick={() => setStory({ animal: p.companion, name: p.companionName, tag: tr('sa.companion') })}>
                    <CritterPortrait kind={p.companion} size={86} overlay={<OutfitLayer animal={p.companion} wearing={data.game.wearing} />} />
                    <span>{p.companionName}</span>
                  </button>
                  {data.game.rescued.map((r, i) => (
                    <button key={i} type="button" className="u-item" onClick={() => setStory({ animal: r.animal, name: r.name, tag: A[r.animal] })}>
                      <CritterPortrait kind={r.animal} size={86} />
                      <span>{r.name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {story && <StorySheet story={story} onClose={() => setStory(null)} />}
    </div>
  );
}
