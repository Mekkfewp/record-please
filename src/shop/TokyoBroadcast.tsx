import { useEffect, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from 'react';
import { previewPlayer } from '../engine/previewPlayer';
import { recordings, type Song } from './cityMusic';
import './tokyoBroadcast.css';

const versions = {
  vocal: { listener: '绿帽顾客', song: 'lovely', title: 'ラブリー',
    line: '副歌那句拉得很长吧？想接着听小泽怎么唱，试试〈ラブリー〉。' },
  rap: { listener: '酒红外套顾客', song: 'summer', title: 'サマージャム’95',
    line: '他们接话像在聊天吧？想接着听这种唱法，试试〈サマージャム’95〉。' },
} as const;
export type BroadcastMix = keyof typeof versions;
const shelf = [
  { id: 'camera', spine: 'Camera', label: '《Camera Talk》' },
  { id: 'vocal', spine: 'Vocal', label: 'nice vocal' },
  { id: 'rap', spine: 'Rap', label: 'smooth rap' },
] as const;
const assets = import.meta.env.BASE_URL + 'shops/tokyo-listeners/';
const cueStrips = { intro: assets + 'radio-intro.webp', swap: assets + 'radio-cue.webp' };
export type RadioCue = { id: number; kind: keyof typeof cueStrips };

// Seconds in the shipped JP Apple excerpts, measured from the media element's zero.
// Vocal: move into "party time", settle on the held syllable, then release.
// Rap: count from 2.911; tap on 2 and 3, offer on 4, answer on the "and" of 4.
const vocalSettle = 10.931;
const rapAnswer = 5.181;
const choreography = {
  vocal: {
    steps: [[9.641, 1], [vocalSettle, 2], [11.56, 1], [12.21, -1]],
    revealAt: vocalSettle,
  },
  rap: {
    steps: [[3.541, 3], [3.861, 0], [4.201, 3], [4.546, 0],
      [4.856, 4], [rapAnswer, 5], [5.491, 4], [6.126, -1]],
    revealAt: rapAnswer,
  },
} as const;

export function TokyoBroadcast({ current, broadcast, play, bookOpen, discovered, setDiscovered }: {
  current: Song | null; play: (id: Song) => void;
  broadcast: boolean; bookOpen: boolean;
  discovered: BroadcastMix[]; setDiscovered: Dispatch<SetStateAction<BroadcastMix[]>>;
}) {
  const playback = useSyncExternalStore(previewPlayer.subscribe, previewPlayer.getState);
  const [talking, setTalking] = useState<BroadcastMix | null>(null);
  const pick = talking && versions[talking];

  useEffect(() => {
    setTalking(null);
    return () => previewPlayer.stopShopDialogue();
  }, [current, bookOpen]);

  function hearRecommendation(id: BroadcastMix) {
    setTalking(id);
    void previewPlayer.playShopDialogue(assets + 'recommend-' + id + '.mp3');
  }

  function closeRecommendation() {
    setTalking(null);
    previewPlayer.stopShopDialogue();
  }

  const [pose, setPose] = useState<{ mix: BroadcastMix; frame: number } | null>(null);
  const mix = current === 'rap' || current === 'vocal' ? current : null;
  const active = current !== null && playback.trackId === current;
  const playing = broadcast && active && playback.status === 'playing';

  useEffect(() => {
    if (!mix || !playing) return;
    const {steps, revealAt} = choreography[mix];
    let previousFrame = -1;
    let revealed = false;
    const end = steps[steps.length - 1][0];
    return previewPlayer.watchAudibleTime(mix, end, elapsed => {
      const frame = steps.findLast(([time]) => elapsed >= time)?.[1] ?? -1;
      if (previousFrame !== frame) {
        previousFrame = frame;
        setPose({mix, frame});
      }
      // The pose expires with its musical cue. The recommendation stays on the shelf
      // even if the listener only switches to the speaker after that pose has passed.
      if (!revealed && elapsed >= revealAt) {
        revealed = true;
        setDiscovered(old => old.includes(mix) ? old : [...old, mix]);
      }
    });
  }, [mix, playing, setDiscovered]);

  return <>
    <div className="tokyo-listener" aria-hidden="true">
      <img src={assets + 'conversation.webp'} alt=""
        data-pose={playing && pose?.mix === mix ? Math.max(0, pose.frame) : 0}
        data-reaction={playing && pose?.mix === mix && pose.frame >= 0 ? mix : undefined} />
    </div>
    <div className="tokyo-picks" aria-label="二楼架沿的推荐 CD">
      {discovered.map(id => { const record = versions[id]; return <button type="button" key={id} data-pick={id}
        aria-label={'听' + record.listener + '推荐〈' + record.title + '〉'} title={record.title}
        aria-expanded={talking === id} onClick={() => hearRecommendation(id)}>
        <span className="tokyo-case"><img src={recordings[record.song].artworkUrl} alt="" /></span>
        <span className="tokyo-shelf-label">{record.title}</span>
      </button>; })}
    </div>
    {pick && <section className="tokyo-pick-talk" aria-label={pick.listener + '的推荐'}>
      <header><b>{pick.listener}</b><button type="button" aria-label="合上推荐" onClick={closeRecommendation}>×</button></header>
      <p>{pick.line}</p>
      <button type="button" className="tokyo-pick-preview" aria-label={'试听〈' + pick.title + '〉'}
        onClick={() => { closeRecommendation(); play(pick.song); }}>试听这张</button>
    </section>}
  </>;
}

export function TokyoShelf({ current, play }: { current: Song | null; play: (id: Song) => void }) {
  return <div className="tokyo-shelf" role="group" aria-label="架上试听 CD">
    {shelf.map(({id, spine, label}) => <button type="button" key={id} data-disc={id}
      aria-label={'试听' + label} aria-pressed={current === id} title={label} onClick={() => play(id)}>
      <span className="tokyo-case"><img src={recordings[id].artworkUrl} alt="" /></span>
      <span className="tokyo-spine" aria-hidden="true">{spine}</span>
    </button>)}
  </div>;
}

export function TokyoRadio({ current, broadcast, cue, toggle }: {
  current: Song | null; broadcast: boolean; cue: RadioCue | null; toggle: () => void;
}) {
  const playback = useSyncExternalStore(previewPlayer.subscribe, previewPlayer.getState);
  const onAir = broadcast && playback.trackId === current && playback.status === 'playing';

  return <>
    {Object.values(cueStrips).map(src => <link key={src} rel="preload" as="image" href={src} />)}
    <span className="tokyo-on-air" data-live={onAir} aria-hidden="true" />
    {cue && <div key={cue.id} className="tokyo-radio-cue" data-gesture={cue.kind} aria-hidden="true">
      <img src={cueStrips[cue.kind]} alt="" />
    </div>}
    {current && <button type="button" className="sc-spot tokyo-radio-spot" onClick={toggle}
      aria-label={broadcast ? '切回耳机试听' : '请主播公放'} title={broadcast ? '切回耳机试听' : '公放这张 CD'}>
      <span>{onAir ? '公放中' : broadcast ? '切回耳机' : '请主播公放'}</span>
    </button>}
  </>;
}
