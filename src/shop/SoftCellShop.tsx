import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { currentTimeZone, inMainlandChina } from '../engine/appleLink';
import { previewPlayer } from '../engine/previewPlayer';
import recordings from './recordings.json';
import { notes, routeNames, routes, type Route, type Track } from './stops';
import { venues, readVenue, type VenueId, type Spot } from './venues';
import './shop.css';

type Visit = { route: Route | null; track: Track; bag: Track[]; outside: boolean; started: boolean; flipped: boolean };
const fresh = (): Visit => ({ route: null, track: 'soft', bag: [], outside: false, started: false, flipped: false });

function readVisit(): Visit {
  const params = new URLSearchParams(location.search);
  const route = params.get('bag');
  if (route !== 'dave' && route !== 'gloria') return fresh();
  const selected = (params.get('keep') ?? '').split(',');
  const path: readonly Track[] = routes[route];
  return { ...fresh(), started: true, outside: true, route, track: path[path.length - 1], bag: path.filter(id => selected.includes(id)) };
}

function songUrl(track: Track) {
  const recording = recordings[track];
  return inMainlandChina(currentTimeZone()) ? recording.cnUrl : recording.url;
}

export function SoftCellShop() {
  const [city, setCity] = useState(readVenue);
  const venue = venues[city];
  const [visit, setVisit] = useState(readVisit);
  const playback = useSyncExternalStore(previewPlayer.subscribe, previewPlayer.getState);
  const heading = useRef<HTMLHeadingElement>(null);
  const { route, track, bag, started, outside, flipped } = visit;
  const path: readonly Track[] = route ? routes[route] : ['soft'];
  const position = path.indexOf(track);
  const note = notes[track];
  const sideB = flipped && track === 'soft' && !outside;
  const status = playback.trackId === track ? playback.status : 'idle';
  const playing = status === 'playing' || status === 'loading';

  useEffect(() => {
    previewPlayer.setMuted(false);
    const restore = () => { previewPlayer.stop(); setCity(readVenue()); setVisit(readVisit()); };
    window.addEventListener('popstate', restore);
    return () => { window.removeEventListener('popstate', restore); previewPlayer.stop(); };
  }, []);
  useEffect(() => {
    if (started) heading.current?.focus({ preventScroll: true });
  }, [started, track, outside, sideB]);

  function place(next: Track, nextRoute = route) {
    previewPlayer.start(next, recordings[next]);
    setVisit(v => ({ ...v, started: true, outside: false, flipped: false, route: nextRoute, track: next }));
  }
  function toggleBag(id: Track) {
    setVisit(v => ({ ...v, bag: v.bag.includes(id) ? v.bag.filter(item => item !== id) : [...v.bag, id] }));
  }
  function leave() {
    if (!route) return;
    previewPlayer.stop();
    const url = new URL(location.href);
    url.search = new URLSearchParams({ shop: city, bag: route, keep: path.filter(id => bag.includes(id)).join(',') }).toString();
    history.pushState(null, '', url);
    setVisit(v => ({ ...v, outside: true }));
  }
  function restart() {
    previewPlayer.stop();
    history.pushState(null, '', '?softcell&shop=' + city);
    setVisit(fresh());
  }
  function selectCity(value: VenueId) {
    const url = new URL(location.href);
    url.searchParams.set('shop', value);
    history.replaceState(null, '', url);
    setCity(value);
  }
  const next = path[position + 1];
  const kept = path.filter(id => bag.includes(id));
  const nextAction = next === 'memo' ? '沿着制作署名，听 Memorabilia' : next === 'come' ? '再听 Gloria 唱一首别的' : '把 1976 重录版放上唱机';
  function spot(key: Spot, short: string, label: string, onClick: () => void, pressed?: boolean) {
    const [left, top] = venue.spots[key];
    return <button type="button" className="sc-spot" data-spot={key} style={{ left: left + '%', top: top + '%' }}
      aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}><span>{short}</span></button>;
  }

  return (
    <main className="sc-shop" data-city={city}>
      <header className="sc-header">
        <span className="sc-wordmark">RECORD, PLEASE</span>
        {!outside && <nav aria-label="选择唱片店">{(Object.keys(venues) as VenueId[]).map(id =>
          <button key={id} aria-pressed={id === city} onClick={() => selectCity(id)}>{venues[id].city}<small>{venues[id].year}</small></button>
        )}</nav>}
      </header>
      <figure className="sc-store">
        <div className="sc-scene">
          <img className="sc-drawing" src={import.meta.env.BASE_URL + 'shops/' + city + '.webp'} alt={venue.alt} />
          {!outside && <>
            {spot('player', !started ? '试听 Soft Cell' : playing ? '停止' : '试听', !started ? '落针，听 Tainted Love' : playing ? '停止试听' : '播放试听',
              () => started ? previewPlayer.toggle(track, recordings[track]) : place('soft'))}
            {started && !route && <>
              {spot('sleeve', sideB ? '跟着 Dave Ball' : '翻封套', sideB ? '跟着 Dave Ball，听那张 EP' : '翻封套，看谁在弹合成器',
                () => sideB ? place('metro', 'dave') : setVisit(v => ({ ...v, flipped: true })))}
              {spot('clerk', '问原版', '请店员放 Gloria Jones 的原版', () => place('gloria', 'gloria'))}
            </>}
            {started && spot('bag', bag.includes(track) ? '已收好' : '收片', bag.includes(track) ? '已收好 · 移出' : '收进唱片袋', () => toggleBag(track), bag.includes(track))}
            {route && next && spot('clerk', '听下一张', nextAction, () => place(next))}
            {route && !next && spot('exit', '离店', '带上唱片袋，离店', leave)}
          </>}
        </div>
        <figcaption><b>{venue.name}</b><span>{venue.city} · {venue.year} ／ 视觉参考：{venue.direction}</span></figcaption>
      </figure>
      {outside && route ? <section className="sc-receipt" aria-label="离店小票">
        <h1 ref={heading} tabIndex={-1}>你的唱片袋</h1>
        <p>{venue.name} · {routeNames[route]} · {kept.length} 首</p>
        {kept.length ? <ol className="sc-list">{kept.map(id => <li key={id}><div><b>{notes[id].title}</b><small>{notes[id].artist} · {notes[id].edition}</small></div>
          <a href={songUrl(id)} target="_blank" rel="noreferrer" aria-label={notes[id].artist + ' ' + notes[id].title + ' ' + notes[id].edition + '，在 Apple Music 打开'}>Apple Music ↗</a></li>)}</ol>
          : <p>这次空手出店。下次遇到想重听的录音，点「收片」。</p>}
        <p>收藏本页，就能找回这张小票。</p>
        <button onClick={restart}>再进店，走另一条路</button>
      </section> : <section className="sc-counter" aria-label="试听柜台">
        <div className="sc-track">
          <h1 ref={heading} tabIndex={-1}>{sideB ? 'Dave Ball' : note.title}</h1>
          <p className="sc-edition">{sideB ? 'Soft Cell · 封套署名／合成器' : note.artist + ' · ' + note.edition}</p>
        </div>
        {started && <div className="sc-story">
          <p>{sideB ? '封套上写着 Dave Ball，合成器。点他的名字，请店员找出 Soft Cell 自己做的第一张 EP。' : note.story}</p>
          {status === 'unavailable' && <p role="status">试听暂时无法载入，可直接在 Apple Music 打开。</p>}
          <details key={track}><summary>唱片内页 · 唱片袋 {bag.length}</summary>
            <div className="sc-notes">
              <a href={songUrl(track)} target="_blank" rel="noreferrer">在 Apple Music 听这版 ↗</a>
              <a href={note.source} target="_blank" rel="noreferrer">{note.credit} ↗</a>
              {sideB && <button onClick={() => setVisit(v => ({ ...v, flipped: false }))}>翻回正面</button>}
              {route && path.slice(0,position).map(id => <label key={id}><input type="checkbox" checked={bag.includes(id)} onChange={() => toggleBag(id)} />{notes[id].artist} · {notes[id].title} · {notes[id].edition}</label>)}
              {track === 'vixen' && <button onClick={() => previewPlayer.toggle('gloria',recordings.gloria)}>{playback.trackId === 'gloria' && playback.status !== 'unavailable' ? '停止对听' : '对听原版 B 面'}</button>}
            </div>
          </details>
        </div>}
      </section>}
      <footer className="sc-footer"><span>试听由 iTunes 提供</span><nav><a href="?slice">地下唱片架</a><a href="?quick">九轮快听</a></nav></footer>
    </main>
  );
}
