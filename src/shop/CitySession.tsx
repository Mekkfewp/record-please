import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { currentTimeZone, inMainlandChina } from '../engine/appleLink';
import { previewPlayer } from '../engine/previewPlayer';
import { recordings, notes, sources, storeSongs, type Song } from './cityMusic';
import { venues, readVenue, type VenueId, type Spot } from './venues';
import { SceneMotion, BagFlight, type BagMove } from './SceneMotion';
import { TokyoBroadcast, TokyoRadio, TokyoShelf, type BroadcastMix, type RadioCue } from './TokyoBroadcast';
import { TokyoShoppers } from './TokyoShoppers';
import { TokyoPlaylist } from './TokyoPlaylist';
import './shop.css';

const routes = {
  ozawa: ['lovely', 'vocal', 'rap', 'summer'],
  oyamada: ['zoom', 'remix', 'rap', 'premier', 'cracker'],
} as const satisfies Record<string, readonly Song[]>;
type Person = keyof typeof routes;
const names = { ozawa: '小泽健二', oyamada: '小山田圭吾' };
function urlFor(id: Song) {
  return inMainlandChina(currentTimeZone()) ? recordings[id].cnUrl : recordings[id].url;
}
function receipt(city: VenueId): Song[] | null {
  const q = new URLSearchParams(location.search);
  if (q.get('receipt') !== city) return null;
  return [...new Set((q.get('keep') ?? '').split(',').filter((id): id is Song => storeSongs[city].includes(id as Song)))];
}
type Hotspot = (key: Spot, text: string, action: () => void, label?: string) => ReactNode;
interface Desk {
  play: (id: Song) => void; spot: Hotspot; current: Song | null;
  favorite: ReactNode; leave: () => void; player: (id: Song, broadcast?: boolean) => ReactNode;
}

function Tokyo({ play, spot, current, favorite, leave, player, sceneReady, canCheckout }: Desk & { sceneReady: boolean; canCheckout: boolean }) {
  const [book, setBook] = useState<'shut' | 'open' | 'closing'>('shut');
  const [discovered, setDiscovered] = useState<BroadcastMix[]>([]);
  const [broadcast, setBroadcast] = useState(false);
  const [radioCue, setRadioCue] = useState<RadioCue | null>(null);
  const open = book !== 'shut';
  const openBook = useCallback(() => setBook('open'), []);
  const [person, setPerson] = useState<Person | null>(null);
  const [index, setIndex] = useState(0);
  const path: readonly Song[] = person ? routes[person] : [];
  const disc = path[index];

  function select(id: Song) {
    if (broadcast && current !== id) {
      setRadioCue(cue => ({ id: (cue?.id ?? 0) + 1, kind: 'swap' }));
    }
    play(id);
  }

  function toggleBroadcast() {
    if (!current) return;
    previewPlayer.setShopBroadcast(!broadcast);
    setBroadcast(!broadcast);
    if (broadcast) {
      setRadioCue(null);
    } else {
      setRadioCue({ id: 1, kind: 'intro' });
      play(current);
    }
  }

  function follow(p: Person) {
    setPerson(p);
    setIndex(0);
    setBook('shut');
    select(routes[p][0]);
  }

  function advance() {
    const next = path[index + 1];
    if (!next) return;
    setIndex(index + 1);
    select(next);
  }
  const pair = person === 'ozawa' && disc === 'rap' ? ['vocal','rap'] as const
    : person === 'oyamada' && disc === 'rap' ? ['remix','rap'] as const
    : person === 'oyamada' && disc === 'cracker' ? ['premier','cracker'] as const : null;
  return <>
    <TokyoShoppers sceneReady={sceneReady} sharedOpening={broadcast && current === 'camera'}
      canRead={!open} openBook={openBook} />
    <TokyoBroadcast current={current} broadcast={broadcast} play={select} bookOpen={open}
      discovered={discovered} setDiscovered={setDiscovered} />
    <TokyoRadio current={current} broadcast={broadcast} cue={radioCue} toggle={toggleBroadcast} />
    <TokyoShelf current={current} play={select} />
    {current && <>
      {player(current, broadcast)}
      {favorite}
      {person && index < path.length - 1 && spot('clerk', disc === 'lovely' ? '跳到第 06 轨' : path[index + 1] === 'premier' ? '取回混音碟 · 第 03 轨' : '换入下一张', advance)}
      {(canCheckout || broadcast || (person && index === path.length - 1)) && spot('exit', '结账离店', leave)}
      {pair && !open && <div className="city-deck" role="group" aria-label="双碟试听台">{pair.map((id,i) => <button key={id} aria-pressed={current === id} onClick={() => select(id)}>{i ? 'B' : 'A'} 槽 · {notes[id].edition.split('／')[0]} {id === 'remix' ? '小山田混音' : ''}</button>)}</div>}
    </>}
    {open && <section className="city-book" aria-label="Camera Talk 内页" data-closing={book==='closing'}
      onAnimationEnd={event => { if (event.target===event.currentTarget && book==='closing') setBook('shut'); }}>
      <div className="book-print" aria-hidden="true"><img src={recordings.camera.artworkUrl} alt=""/><strong>CAMERA TALK</strong><small>FLIPPER’S GUITAR</small></div>
      <div className="book-credits"><p>CAMERA TALK ／ 成员索引</p><h2>跟着哪个名字走？</h2>
        <button onClick={() => follow('ozawa')}>小泽健二 <small>歌手／合作演唱</small></button>
        <button onClick={() => follow('oyamada')}>小山田圭吾 <small>作编曲／混音</small></button>
        <button className="city-close" onClick={() => setBook('closing')}>合起内页</button>
      </div>
    </section>}
    {person && !open && <span className="city-route">{names[person]} ／ {notes[disc].disc}</span>}
  </>;
}

function NewYork({ play, spot, favorite, leave, current, player }: Desk) {
  const [crate,setCrate] = useState(false);
  const [sleeve,setSleeve] = useState<Song>('brains');
  const [revealed,setRevealed] = useState(false);
  return <>
    {spot('sleeve',crate ? '翻到下一张' : '蹲下翻箱',() => { if (crate) setSleeve(sleeve === 'brains' ? 'creeps' : 'brains'); setCrate(true); setRevealed(false); })}
    {crate && !revealed && <div className="city-insert"><p>手写分隔卡 ／ {sleeve === 'brains' ? '1986 · 硬核 LP' : '1980 · 纽约七寸'}</p><h2>{sleeve === 'brains' ? '封套露出 Bad Brains 的字样。' : '箱底夹着一张 Bush Tetras。'}</h2><button onClick={() => { setRevealed(true); play(sleeve); }}>抽出来，递给店员放</button><button onClick={() => {setSleeve(sleeve === 'brains' ? 'creeps' : 'brains');}}>把这张推后</button></div>}
    {current && (!crate || revealed) && <>{player(current)}{favorite}{spot('exit','去门口结账',leave)}</>}
  </>;
}

function Stockholm({ play, spot, favorite, leave, current, player, blind, setBlind }: Desk & { blind: boolean; setBlind: (v: boolean) => void }) {
  const [exchanged,setExchanged] = useState(false);
  const [message,setMessage] = useState('');
  return <>
    {!current ? spot('player','接过顾客的耳机',() => {setBlind(true);play('love');}) : <>
      {player(current)}
      {blind ? spot('sleeve','请对方揭晓唱片',() => setBlind(false)) : <>
        {favorite}
        {!exchanged ? <div className="city-insert"><p>留给下一位听众的手写签</p><h2>你会请对方先听哪里？</h2>{['跟着副歌哼','只跟着节拍走'].map(cue =>
          <button key={cue} onClick={() => {setMessage(cue);setExchanged(true);setBlind(true);play('heart');}}>{cue}</button>)}</div> : spot('exit','带走交换歌单',leave)}
      </>}
    </>}
    {message && <span className="city-route">你留下「{message}」／ 回签「{message === '跟着副歌哼' ? '试着把合成器那句也哼出来' : '听听电子鼓落在什么地方'}」</span>}
  </>;
}

export function CitySession() {
  const city = readVenue();
  const venue = venues[city];
  const [saved] = useState(() => receipt(city));
  const [sceneReady, setSceneReady] = useState(false);
  const [bag,setBag] = useState<Song[]>([]);
  const [current,setCurrent] = useState<Song | null>(null);
  const [heard,setHeard] = useState<Song[]>([]);
  const [move, setMove] = useState<BagMove | null>(null);
  const [blind,setBlind] = useState(false);
  const playback = useSyncExternalStore(previewPlayer.subscribe, previewPlayer.getState);
  useEffect(() => { previewPlayer.setMuted(false); return () => previewPlayer.stop(); }, []);
  function play(id: Song) {
    if (city === 'tokyo' && current === null) previewPlayer.setShopBroadcast(false);
    setCurrent(id);
    setHeard(items => items.includes(id) ? items : [...items,id]);
    previewPlayer.start(id, recordings[id]);
  }
  function toggle(id: Song) {
    const reverse = bag.includes(id);
    setBag(items => reverse ? items.filter(item => item !== id) : [...items,id]);
    setMove(last => ({seq: (last?.seq ?? 0) + 1, reverse, artwork: recordings[id].artworkUrl}));
  }
  function leave() {
    previewPlayer.stop();
    const keep = heard.filter(id => bag.includes(id));
    const query = new URLSearchParams({shop:city,receipt:city,keep:keep.join(',')});
    location.assign('?' + query.toString());
  }
  const spot: Hotspot = (key,text,action,label=text) => {
    const [x,y] = venue.spots[key];
    return <button className="sc-spot" data-spot={key} style={{left:x+'%',top:y+'%'}} aria-label={label} onClick={action} aria-pressed={key==='bag' && current ? bag.includes(current) : undefined}>
      {key==='bag' && <i aria-hidden="true" className="prop-cue cue-bag"/>}
      <span>{text}</span></button>;
  };
  const desk: Desk = {play,spot,current,leave, favorite:current && spot('bag',bag.includes(current)?'移出袋':'收进唱片袋',() => toggle(current)),
    player:(id, broadcast) => { const active = playback.trackId===id && (playback.status==='playing'||playback.status==='loading');
      return spot('player',broadcast ? (active ? '停止公放' : '重播公放') : (active ? '停止试听' : '重听'),() => previewPlayer.toggle(id,recordings[id])); }};
  const title = city==='tokyo' ? '从《Camera Talk》开始' : city==='new-york' ? '从门边的旧唱片箱开始' : '上一位顾客给你留了一首歌';
  const intro = city==='tokyo' ? '1995 年十二月，神南。点架上一张 CD 试听。喜欢这一首，就点玻璃窗里的主播，请她播给全店。女生手里的内页也能点，沿着署名可以找到下一张唱片。' : city==='new-york' ? '1987 年。蹲到纸箱旁，可以先推开一张封套，也可以抽出一张，请店员放给你听。' : '2021 年。唱片先扣在柜台上。接过耳机，听完再揭晓名字，用一张听感签换对方的下一首。';
  return <main className="sc-shop" data-city={city}>
    <header className="sc-header"><span className="sc-wordmark">RECORD, PLEASE</span><nav aria-label="选择唱片店">{(Object.keys(venues) as VenueId[]).map(id =>
      <a className="city-tab" key={id} aria-current={id===city?'page':undefined} href={'?shop='+id}>{venues[id].city} <small>{venues[id].year}</small></a>)}</nav></header>
    <figure className="sc-store"><div className="sc-scene"><img className="sc-drawing" src={import.meta.env.BASE_URL+'shops/'+city+'.webp'} alt={venue.alt} onLoad={() => setSceneReady(true)}/>
      {saved === null && <SceneMotion city={city} playing={playback.status==='playing' && playback.trackId===current}/>}
      {move && <BagFlight key={move.seq} city={city} move={move} onDone={() => setMove(null)}/>}
      {saved === null && (city==='tokyo'?<Tokyo {...desk} sceneReady={sceneReady} canCheckout={bag.length > 0}/>:city==='new-york'?<NewYork {...desk}/>:<Stockholm {...desk} blind={blind} setBlind={setBlind}/>)}</div>
      <figcaption><b>{venue.name}</b><span>{venue.city} · {venue.year} ／ 视觉参考：{venue.direction}</span></figcaption></figure>
    {saved !== null ? <section className="sc-receipt"><h1>你的唱片袋</h1><p>{venue.name} · {saved.length} 首</p>
      {saved.length===0 && <p>这次空手出店。</p>}
      {city === 'tokyo' && saved.length > 0 && <TokyoPlaylist songs={saved} />}
      <ol className="sc-list">{saved.map(id => <li key={id}><div><b>{notes[id].title}</b><small>{notes[id].artist} · {notes[id].edition}</small></div><a href={urlFor(id)} target="_blank" rel="noreferrer">Apple Music ↗</a></li>)}</ol>
      <p>收藏本页即可保存这张小票。</p><a href={'?shop='+city}>再进店</a></section> :
    <section className="sc-counter" aria-live="polite"><div className="sc-track"><h1>{!current?title:blind?'耳机里的匿名推荐':notes[current].title}</h1>
      {current&&!blind&&<p className="sc-edition">{notes[current].artist} · {notes[current].disc}</p>}</div>
      <div className="sc-story"><p>{!current?intro:blind?'先听。等你想知道是谁，再请对方把封套翻过来。':notes[current].story}</p>
      {current && playback.trackId===current && playback.status==='unavailable' && <p>试听暂时无法载入。<a href={urlFor(current)} target="_blank" rel="noreferrer">在 Apple Music 打开</a></p>}
      {current&&!blind&&<details><summary>试听版本与唱片袋 · {bag.length} 首</summary><div className="sc-notes">
        <a href={urlFor(current)} target="_blank" rel="noreferrer">Apple Music · {notes[current].edition} ↗</a><a href={notes[current].source} target="_blank" rel="noreferrer">查阅唱片资料 ↗</a>
        {heard.map(id=><label key={id}><input type="checkbox" checked={bag.includes(id)} onChange={()=>toggle(id)}/> {notes[id].title} · {notes[id].edition}</label>)}</div></details>}
      </div></section>}
    <footer className="sc-footer"><span>试听由 iTunes 提供</span><nav>{city==='tokyo'&&<a href={sources.shop} target="_blank" rel="noreferrer">涩谷店史</a>}<a href="?softcell">Soft Cell 旧局</a><a href="?slice">地下唱片架</a><a href="?quick">九轮快听</a></nav></footer>
  </main>;
}
