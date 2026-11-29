import { useEffect, useState } from 'react';
import './tokyoClerkDesk.css';

const atlas = import.meta.env.BASE_URL + 'shops/tokyo-clerk/floor-handoff.webp';
// Hold the lift, the seated disc, and the push on their contact poses.
const exposure = [220, 120, 125, 215, 125, 130, 165, 160, 125, 135, 160, 130, 190, 120];
const released = exposure.length;

export function TokyoClerkDesk({ onPickup }: { onPickup: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cel, setCel] = useState(0);
  const [taken, setTaken] = useState(false);
  const ready = failed || cel === released;

  useEffect(() => {
    if (!loaded || ready) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCel(released);
      return;
    }
    const timer = window.setTimeout(() => setCel(cel + 1), exposure[cel]);
    return () => window.clearTimeout(timer);
  }, [loaded, ready, cel]);

  const frame = taken ? released + 1 : cel;
  return <>
    <div className="tokyo-clerk-cels" aria-hidden="true">
      <img src={atlas} alt="" onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
        style={{transform: 'translate(' + (-(frame % 4) * 25) + '%,' + (-Math.floor(frame / 4) * 25) + '%)'}} />
    </div>
    {ready && !taken && <button type="button" className="sc-spot tokyo-clerk-take"
      onClick={() => { setTaken(true); onPickup(); }}><span>接过耳机</span></button>}
  </>;
}
