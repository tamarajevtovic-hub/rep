import { useState } from 'react';
import { RESCUE_COST } from '../lib/animals';
import { DECOR, decorById } from '../lib/decor';
import { ANIMAL_LABELS, type Key } from '../lib/i18n';
import { addDays, todayISO } from '../lib/dates';
import { buyDecoration, keysAvailable, moveDecoration, nextRescueAnimal, removeDecoration, rescue, seedsAvailable } from '../lib/game';
import { storyFor } from '../lib/stories';
import { useStore, useT } from '../lib/store';
import type { AnimalId, Rescued } from '../lib/types';
import { PixelArt, Sprite } from '../components/ui';
import { Scene, type SceneAnimal } from '../components/Scene';
import { crewMood } from '../lib/cloud';
import { useCloud } from '../lib/cloudStore';
import { CrewPanel } from './Crew';

interface StoryTarget {
  animal: AnimalId;
  name: string;
  tag: string;
}

export function Sanctuary({ onToast }: { onToast: (msg: string) => void }) {
  const { data, setData } = useStore();
  const { lang, tr } = useT();
  const A = ANIMAL_LABELS[lang];
  const p = data.profile!;
  const keys = keysAvailable(data);
  const seeds = seedsAvailable(data);
  const today = todayISO();
  const weekAgo = addDays(today, -6);
  const recent = data.workouts.filter((w) => w.status === 'done' && w.date >= weekAgo && w.date <= today).length;
  const cloud = useCloud();
  const inCrew = !!cloud.crew?.crew;
  const soloMood = recent >= 3 ? 'cveta' : recent >= 1 ? 'ok' : 'pospano';
  const mood = inCrew ? crewMood(cloud.crew!, today) : soloMood;
  // u ekipi: sve životinje svih članova na jednom mestu
  const herd: SceneAnimal[] = inCrew
    ? cloud.crew!.members.flatMap((m) => [
        { animal: m.companion, key: `${m.id}-c` },
        ...m.animals.map((a, i) => ({ animal: a.animal, key: `${m.id}-${i}` })),
      ])
    : [{ animal: p.companion, key: 'c' }, ...data.game.rescued.map((r, i) => ({ animal: r.animal, key: `r${i}` }))];
  const next = nextRescueAnimal(data);
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [story, setStory] = useState<StoryTarget | null>(null);

  const doRescue = () => {
    const r = rescue(data);
    const got: Rescued | undefined = r.rescued;
    if (!got) return;
    setData(() => r.data);
    onToast(tr('sa.rescued', { animal: A[got.animal], name: got.name }));
    setStory({ animal: got.animal, name: got.name, tag: A[got.animal] });
  };

  const buy = (id: string) => {
    const r = buyDecoration(data, id);
    if (!r.ok) return;
    setData(() => r.data);
    setEditing(true);
    setSelected(r.data.game.decorations[r.data.game.decorations.length - 1].id);
    onToast(tr('deco.bought'));
    document.querySelector('.scene2')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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

      <Scene
        animals={herd}
        decorations={data.game.decorations}
        mood={mood}
        lang={lang}
        label={tr('sa.title')}
        editing={editing}
        selectedDecoration={selected}
        onSelectDecoration={setSelected}
        onMove={(id, x, y) => setData((d) => moveDecoration(d, id, x, y))}
      />
      {editing ? (
        <div className="row10 edit-bar">
          <div className="muted small grow">{tr('deco.dragHint')}</div>
          {selected && (
            <button type="button" className="btn ghost small-btn" onClick={() => {
              setData((d) => removeDecoration(d, selected));
              setSelected(null);
            }}>{tr('deco.remove', { n: Math.floor((decorById(data.game.decorations.find((x) => x.id === selected)?.item ?? '')?.price ?? 0) / 2) })}</button>
          )}
          <button type="button" className="btn acid small-btn" onClick={() => { setEditing(false); setSelected(null); }}>{tr('deco.done')}</button>
        </div>
      ) : (
        <div className="row-between">
          <div className="muted small grow">{tr(`sa.${mood}` as Key)} {tr('sa.tapHint')}</div>
          {data.game.decorations.length > 0 && (
            <button type="button" className="btn ghost small-btn" onClick={() => setEditing(true)}>{tr('deco.arrange')}</button>
          )}
        </div>
      )}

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
          <Sprite animal={p.companion} px={4} />
          <div className="pixel tiny">{p.companionName.toUpperCase()}</div>
          <div className="small center">{tr('sa.companion')}</div>
        </button>
        {data.game.rescued.map((r, i) => (
          <button key={i} type="button" className={`pet-card ${r.rare ? 'shadow-pink' : 'shadow-acid'}`} onClick={() => setStory({ animal: r.animal, name: r.name, tag: `${r.rare ? `${tr('sa.rare')} · ` : ''}${A[r.animal]}` })}>
            <Sprite animal={r.animal} px={4} />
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

      <section className="card stack10">
        <div className="row-between">
          <div className="pixel small">{tr('deco.shop')}</div>
          <div className="pixel small acid">{tr('deco.seeds', { n: seeds })}</div>
        </div>
        <div className="muted small">{tr('deco.how')}</div>
        <div className="shop">
          {DECOR.map((item) => (
            <button key={item.id} type="button" className="shop-item" disabled={seeds < item.price} onClick={() => buy(item.id)}>
              <span className="shop-art"><PixelArt def={item} px={item.rows[0].length > 12 ? 2 : 3} /></span>
              <span className="small">{lang === 'en' ? item.en : item.label}</span>
              <span className="price">{item.price}</span>
            </button>
          ))}
        </div>
      </section>

      <CrewPanel onToast={onToast} />

      {story && (
        <div className="sheet-bg" onClick={() => setStory(null)}>
          <div className="sheet stack12 center-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={story.name}>
            <Sprite animal={story.animal} px={7} />
            <div className="pixel">{story.name.toUpperCase()}</div>
            <div className="muted small">{story.tag}</div>
            <p className="story">{storyFor(story.animal, lang).story}</p>
            <p className="small"><b className="acid">{tr('story.likes')}</b> {storyFor(story.animal, lang).likes}</p>
            <button type="button" className="btn ghost" onClick={() => setStory(null)}>{tr('story.close')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
