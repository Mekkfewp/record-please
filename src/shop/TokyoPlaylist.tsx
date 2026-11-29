import { useEffect, useRef, useState } from 'react';
import { authorizePlaylist, createApplePlaylist, hasApplePlaylistConfig, playlistUrl,
  prepareAppleMusic, resolveApplePlaylist } from '../engine/applePlaylist';
import { recordings, type Song } from './cityMusic';

const playlistName = '东京涩谷 1995｜跟着耳朵走';
// A real Apple-generated link for the first Tokyo playthrough, displayed only
// on a receipt with these exact tracks in this exact order.
const exampleTracks = 'camera,lovely,vocal,rap,summer';
const exampleLink = 'https://music.apple.com/cn/playlist/%E4%B8%9C%E4%BA%AC%E6%B6%A9%E8%B0%B7-1995-%E8%B7%9F%E7%9D%80%E8%80%B3%E6%9C%B5%E8%B5%B0/pl.u-oZylMp1CR072zYk';

type Created = { id: string; url?: string };
type Music = Awaited<ReturnType<typeof prepareAppleMusic>>;

function restore(key: string): Created | null {
  try {
    const cached = JSON.parse(localStorage.getItem(key) ?? 'null') as Created | null;
    return cached?.id ? { id: cached.id, url: playlistUrl(cached.url) } : null;
  } catch {
    return null;
  }
}

export function TokyoPlaylist({ songs }: { songs: readonly Song[] }) {
  const orderedTracks = songs.join(',');
  const key = 'record-please:tokyo-playlist:' + orderedTracks;
  const sample = !hasApplePlaylistConfig && orderedTracks === exampleTracks;
  const [created, setCreated] = useState(() => restore(key));
  const [music, setMusic] = useState<Music | null>(null);
  const [sdkFailed, setSdkFailed] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    if (created?.url || !hasApplePlaylistConfig) return;
    let active = true;
    void prepareAppleMusic().then(instance => {
      if (active) setMusic(instance);
    }).catch(() => {
      if (active) setSdkFailed(true);
    });
    return () => { active = false; };
  }, [created?.url]);

  function remember(value: Created) {
    setCreated(value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* The current receipt still keeps the link. */ }
  }

  async function create() {
    if (!music || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setStatus('');
    try {
      const session = await authorizePlaylist(music);
      const playlist = created ?? await createApplePlaylist(session, playlistName, songs.map(id => recordings[id].trackId));
      remember(playlist);
      const url = playlist.url ?? await resolveApplePlaylist(session, playlist.id);
      if (url) remember({...playlist, url});
      else setStatus('已存到 Apple Music 资料库。链接还在同步，可以稍后再取。');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Apple Music 暂时没有完成请求。');
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  const link = created?.url ?? (sample ? exampleLink : undefined);
  return <div className="sc-playlist">
    {link ? <a className="sc-playlist-open" href={link} target="_blank" rel="noreferrer">{sample && !created?.url ? '在 Apple Music 打开样例歌单 ↗' : '在 Apple Music 打开整张歌单 ↗'}</a>
      : hasApplePlaylistConfig ? <>
        <button type="button" onClick={() => void create()} disabled={!music || busy}>
          {busy ? '正在连接 Apple Music…' : created ? '获取 Apple Music 歌单链接' : '创建可分享的 Apple Music 歌单'}
        </button>
        {!created && <p>按发现顺序创建。知道链接的人可以打开歌单。</p>}
        {sdkFailed && <p role="status">Apple Music 没有加载成功，刷新本页可以重试。</p>}
      </> : <p>按发现顺序排好。此试玩版还需要接通 Apple Music 授权才能生成整张歌单。</p>}
    {status && <p role="status">{status}</p>}
  </div>;
}
