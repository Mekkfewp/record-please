import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { previewPlayer } from '../engine/previewPlayer';

const art = import.meta.env.BASE_URL + 'shops/tokyo-duet/';
// JP Apple clip 290714280: the reader holds the line at 15.96.
// The friend's shoulder turn starts after the long syllable ends.
const beats = [
  [14.78, 1, 0], [14.96, 2, 0], [15.10, 3, 0],
  [15.22, 4, 0], [15.35, 5, 0], [15.48, 6, 0], [15.61, 7, 0], [15.77, 8, 0],
  [15.96, 9, 0], [17.46, 9, 1], [17.77, 9, 2], [18.15, 9, 3],
] as const;
// Let the final look sit before the booklet covers the two characters.
const openAt = beats[beats.length - 1][0] + .4;

interface ShoppersProps {
  sceneReady: boolean;
  sharedOpening: boolean;
  canRead: boolean;
  openBook: () => void;
}

export function TokyoShoppers({ sceneReady, sharedOpening, canRead, openBook }: ShoppersProps) {
  const playback = useSyncExternalStore(previewPlayer.subscribe, previewPlayer.getState);
  const [loaded, setLoaded] = useState(0);
  const [inbetweensReady, setInbetweensReady] = useState(false);
  const [stage, setStage] = useState(-1);
  const [hasShared, setHasShared] = useState(false);
  const openedThisVisit = useRef(false);
  const ready = sceneReady && loaded === 3;

  useEffect(() => {
    if (!sharedOpening || playback.trackId !== 'camera') return;
    if (playback.status === 'loading') setStage(-1);
    if (playback.status !== 'playing') return;
    setHasShared(true);
    let previous = -2;
    let sawTurn = false;
    return previewPlayer.watchAudibleTime('camera', openAt, elapsed => {
      const next = beats.findLastIndex(([time]) => elapsed >= time);
      if (previous !== next) {
        previous = next;
        setStage(next);
      }
      const glance = beats[next]?.[2];
      if (ready && (glance === 1 || glance === 2)) sawTurn = true;
      if (sawTurn && !openedThisVisit.current && elapsed >= openAt) {
        openedThisVisit.current = true;
        openBook();
      }
    });
  }, [sharedOpening, playback, ready, openBook]);

  const mode = sharedOpening ? 'shared' : hasShared ? 'held' : 'free';
  const reader = sharedOpening ? beats[stage]?.[1] ?? 0 : hasShared ? 9 : 0;
  const reaching = reader >= 4 && reader <= 8 && inbetweensReady;
  const originalCel = reader === 9 ? 5 : Math.min(reader, 3);
  const friend = beats[stage]?.[2] ?? 0;
  const onLoad = () => setLoaded(count => count + 1);
  return <div className="tokyo-duet" data-mode={mode} data-ready={ready}
    data-reader={reader} data-friend={friend}>
    <div className="tokyo-duet-art" aria-hidden="true">
      <img className="duet-plate" src={art + 'aisle.webp'} alt="" onLoad={onLoad} />
      <img className="duet-friend" src={art + 'friend.webp'} alt="" onLoad={onLoad}
        style={{transform: 'translateX(' + (-friend * 25) + '%)'}} />
      <img className="duet-reader" hidden={reaching} src={art + 'reader.webp'} alt="" onLoad={onLoad}
        style={{transform: 'translateX(' + (-originalCel * 100 / 6) + '%)'}} />
      <img className="duet-reach" hidden={!reaching} src={art + 'reader-inbetweens.webp'} alt=""
        onLoad={() => setInbetweensReady(true)} style={{transform: 'translateX(' + (-(reader - 4) * 20) + '%)'}} />
    </div>
    {canRead && <button type="button" className="tokyo-booklet-target" data-spot="sleeve"
      aria-label="翻 CD 内页" title="查看《Camera Talk》成员署名" onClick={() => {
        openedThisVisit.current = true;
        openBook();
      }} />}
  </div>;
}
