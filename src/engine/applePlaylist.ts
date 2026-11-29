const developerToken = import.meta.env.VITE_APPLE_MUSIC_DEVELOPER_TOKEN?.trim();
const apiOrigin = 'https://api.music.apple.com';
const sdkUrl = 'https://js-cdn.music.apple.com/musickit/v3/musickit.js';

type MusicKitInstance = { authorize(): Promise<string | undefined> };
type MusicKitSdk = {
  configure(config: { developerToken: string; app: { name: string } }): Promise<unknown>;
  getInstance(): MusicKitInstance;
};

type PlaylistResource = {
  id: string;
  attributes?: { url?: string; playParams?: { globalId?: string }; };
};
type AppleSession = { userToken: string; storefront: string };
type ApplePlaylist = { id: string; url?: string };
type AppleResponse<T> = { data?: T[] };

export const hasApplePlaylistConfig = Boolean(developerToken);

let sdk: Promise<MusicKitInstance> | undefined;
export function prepareAppleMusic(): Promise<MusicKitInstance> {
  if (sdk) return sdk;
  if (!developerToken) return Promise.reject(new Error('Apple Music 尚未接通。'));

  const scope = window as Window & { MusicKit?: MusicKitSdk };
  const loaded = scope.MusicKit ? Promise.resolve() : new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = sdkUrl;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Apple Music 连接失败。'));
    };
    document.head.append(script);
  });

  sdk = loaded.then(async () => {
    const musicKit = scope.MusicKit;
    if (!musicKit) throw new Error('Apple Music 连接失败。');
    await musicKit.configure({developerToken, app: {name: 'Record, Please'}});
    return musicKit.getInstance();
  }).catch((error: unknown) => {
    sdk = undefined;
    throw error;
  });
  return sdk;
}

async function apple<T>(path: string, userToken?: string, body?: unknown): Promise<AppleResponse<T> | null> {
  const headers = new Headers({Authorization: 'Bearer ' + developerToken});
  if (userToken) headers.set('Music-User-Token', userToken);
  if (body) headers.set('Content-Type', 'application/json');
  const response = await fetch(apiOrigin + path, {
    headers, method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 404 && !body) return null;
  if (!response.ok) throw new Error(response.status === 401 || response.status === 403
    ? 'Apple Music 授权没有通过。' : 'Apple Music 暂时没有完成请求。');
  return await response.json() as AppleResponse<T>;
}

export async function authorizePlaylist(music: MusicKitInstance): Promise<AppleSession> {
  const userToken = await music.authorize();
  if (!userToken) throw new Error('请授权 Apple Music 后再创建歌单。');
  const response = await apple<{ id: string }>('/v1/me/storefront', userToken);
  const storefront = response?.data?.[0]?.id;
  if (!storefront || !/^[a-z]{2}$/.test(storefront)) throw new Error('未能确认 Apple Music 目录地区。');
  return { userToken, storefront };
}

export function playlistUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.origin === 'https://music.apple.com' && /\/playlist\//.test(url.pathname)) return url.href;
  } catch { /* An Apple Music link is only shown if Apple returned a valid playlist URL. */ }
  return undefined;
}

export async function createApplePlaylist(session: AppleSession, name: string, ids: readonly number[]): Promise<ApplePlaylist> {
  const strings = ids.map(String);
  const catalog = await apple<{ id: string; attributes?: { playParams?: { id?: string } } }>(
    '/v1/catalog/' + session.storefront + '/songs?ids=' + strings.join(','),
  );
  const playable = new Set(catalog?.data?.filter(song => song.attributes?.playParams?.id).map(song => song.id));
  if (strings.some(id => !playable.has(id))) throw new Error('这袋歌里有版本在你的 Apple Music 地区无法播放。');

  const response = await apple<PlaylistResource>('/v1/me/library/playlists', session.userToken, {
    attributes: { name, description: '在东京涩谷 1995 发现的唱片，按发现顺序排列。', isPublic: true },
    relationships: { tracks: { data: strings.map(id => ({id, type: 'songs'})) } },
  });
  const resource = response?.data?.[0];
  if (!resource?.id) throw new Error('Apple Music 没有返回歌单编号，请先查看资料库。');
  return { id: resource.id, url: playlistUrl(resource.attributes?.url) };
}

export async function resolveApplePlaylist(session: AppleSession, id: string): Promise<string | undefined> {
  const item = await apple<PlaylistResource>('/v1/me/library/playlists/' + encodeURIComponent(id), session.userToken);
  const attributes = item?.data?.[0]?.attributes;
  const direct = playlistUrl(attributes?.url);
  if (direct) return direct;
  const globalId = attributes?.playParams?.globalId;
  if (!globalId) return undefined;
  const catalog = await apple<PlaylistResource>('/v1/catalog/' + session.storefront + '/playlists/' + encodeURIComponent(globalId));
  return playlistUrl(catalog?.data?.[0]?.attributes?.url);
}
