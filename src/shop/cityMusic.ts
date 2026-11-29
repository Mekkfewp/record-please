import recordings from './city-recordings.json';
import type { VenueId } from './venues';
export { recordings };
export type Song = keyof typeof recordings;
export const storeSongs: Record<VenueId, readonly Song[]> = {
  tokyo: ['camera','lovely','zoom','vocal','rap','summer','remix','premier','cracker'],
  'new-york': ['brains','creeps'],
  stockholm: ['love','heart'],
};
export const sources = {
  shop: 'https://cdfront.tower.jp/~/media/Files/x/Company/PressRelease/pdf/100408shibuya_15th.pdf',
  flipper: 'https://www.youtube.com/watch?v=bJxajh5XOgE',
  cornelius: 'https://www.cornelius-sound.com/jp/biography/index.html',
  ozawa: 'https://www.youtube.com/watch?v=6lKTQbrM9RI',
  sdp: 'https://schadaraparr.net/discography/album/',
};
interface Entry { title: string; artist: string; disc: string; edition: string; story: string; source: string }
export const notes: Record<Song, Entry> = {
  lovely: { title:'ラブリー',artist:'小泽健二',disc:'1994 · LIFE · 02',edition:'2024 重制',story:'从两个人的团名转到小泽自己的唱片。耳机里是《LIFE》第二轨。先记住他把一句旋律拉长的嗓音，再按同一张碟的第六轨：麦克风旁多了三位说唱搭档。',source:recordings.lovely.cnUrl },
  zoom: { title:'ZOOM UP!',artist:'Kahimi Karie',disc:'1995.01 · My First Karie · 03',edition:'EP 录音',story:'你点的是小山田的名字，耳机里唱歌的却是 Kahimi Karie。她为这首歌填词，小山田作曲、编曲。凑近耳机听她轻轻把字吐出来，再看同年十二月的另一张内页，小山田又换了一种工作。',source:'https://www.polystar.co.jp/feature/new-release/000473' },
  camera: { title:'恋とマシンガン',artist:"Flipper’s Guitar",disc:'1990 · Camera Talk · 01',edition:'2006 重制',story:'轻快的节奏一进来，先听吉他怎样追着歌声跑。这张 CD 出版时，组合已经从五人变成了小山田圭吾与小泽健二两人。1991 年组合解散。把旧 CD 的内页摊开，沿一个名字去找他后来的唱片。',source:sources.flipper },
  vocal: { title:'今夜はブギー・バック',artist:'小泽健二 feat. スチャダラパー',disc:'1994 · LIFE · nice vocal',edition:'nice vocal／2024 重制',story:'离开组合后，小泽和说唱组合スチャダラパー做了这首歌。小泽名下的单曲在 1994 年 3 月 9 日发行。先跟住唱出来的那句旋律，再把同一首的另一版装进 B 槽，听谁把话接过去。',source:sources.ozawa },
  rap: { title:'今夜はブギー・バック',artist:'スチャダラパー feat. 小泽健二',disc:'1994 · スチャダラ外伝 · 02',edition:'smooth rap／原专辑版',story:'换到《スチャダラ外伝》的第二轨，唱片脊上的主角换成了スチャダラパー。记住上一版你会跟唱的地方，现在试着跟一句说唱的节奏。你也可以把耳机切回 A 槽。',source:sources.sdp },
  summer: { title:"サマージャム’95",artist:'スチャダラパー',disc:'1995 · 5th WHEEL 2 the COACH · 06',edition:'原专辑版',story:'沿着刚刚接过麦克风的人翻到这张四月发行的 CD。第六轨把夏天唱得像几个人在你身边闲聊。现在耳机里没有小泽了，留意一句话后面留给节拍的空当。',source:sources.sdp },
  remix: { title:'今夜はブギー・バック',artist:'スチャダラパー · 小山田圭吾混音',disc:'1995.12.01 · Cycle Hits · 01',edition:'smooth rap／小山田圭吾混音',story:'小山田在 1993 年以 Cornelius 名义展开个人活动。现在抽出十二月刚出的《Cycle Hits》，第一轨印着他自己的名字，署名是混音。素材恰好是老搭档小泽参与的那首歌。把 1994 年的 smooth rap 放进另一槽，听同一句人声怎样落进两种伴奏。',source:sources.sdp },
  premier: { title:"クラッカーMC’S",artist:'スチャダラパー · DJ Premier 混音',disc:'1995 · Cycle Hits · 03',edition:'DJ Premier 混音',story:'留着《Cycle Hits》，按两下选曲键，从第一轨走到第三轨。歌还是这支日本组合的，混音的人换成了 DJ Premier。跟一小段鼓循环，记住它在哪里折回来。',source:sources.sdp },
  cracker: { title:"クラッカーMC’S",artist:'スチャダラパー',disc:'1993 · Wild Fancy Alliance · 03',edition:'原专辑版',story:'店员找来《Wild Fancy Alliance》。巧的是，原曲也在第三轨。保持曲号，换碟，对听同一段里鼓和人声之间的空隙，挑你明天还想重放的版本。',source:sources.sdp },
  brains: { title:'I Against I',artist:'Bad Brains',disc:'1986 · I Against I',edition:'录音室专辑版',story:'从封套里抽出这张同名曲。先跟着吉他的重音，再听人声怎样从短促的句子里冲出来。',source:recordings.brains.cnUrl },
  creeps: { title:'Too Many Creeps',artist:'Bush Tetras',disc:'1980 · Too Many Creeps',edition:'选集收录的录音',story:'另一叠里的这张小盘把吉他切成短句，贝斯却一直让人想跳舞。听完再决定留哪一张。',source:'https://www.wharfcatrecords.com/store/bush-tetras-too-many-creeps-deluxe-reissue' },
  love: { title:'Lovefool',artist:'The Cardigans',disc:'1996 · First Band on the Moon',edition:'2019 重制',story:'揭开唱片后，留意那条明亮的副歌。你愿意把它介绍给下一个坐下的人吗？',source:recordings.love.cnUrl },
  heart: { title:'Heartbeats',artist:'The Knife',disc:'2003 · Deep Cuts',edition:'专辑版',story:'兄妹组成的 The Knife 把一条容易哼出的旋律放进反复的电子节拍里。你收到的那句听感，跟你的耳朵对得上吗？',source:'https://theknife.net/bio' },
};
