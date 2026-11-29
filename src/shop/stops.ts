import recordings from './recordings.json';

export type Track = keyof typeof recordings;
export type Route = keyof typeof routes;
export const routes = {
  dave: ['soft', 'metro', 'memo'],
  gloria: ['soft', 'gloria', 'come', 'vixen'],
} as const satisfies Record<string, readonly Track[]>;

export const routeNames = { dave: '封套背面的 Dave Ball', gloria: 'Gloria Jones 的原版' };

const interview = 'https://www.theguardian.com/music/2017/mar/20/how-we-made-tainted-love-mark-almond-dave-ball-interview';
export const notes: Record<Track, { artist: string; title: string; edition: string; story: string; source: string; credit: string }> = {
  soft: {
    artist: 'Soft Cell', title: 'Tainted Love', edition: '1981 · 英国单曲版',
    story: '前两下重音刚落，Marc Almond 的声音就贴了上来。柜台上的封套可以翻面。店员手边还有一张同名的小盘。',
    source: interview, credit: 'Marc Almond 与 Dave Ball 的口述',
  },
  metro: {
    artist: 'Soft Cell', title: 'Metro Mr. X', edition: '1980 · Mutant Moments EP 版',
    story: 'Almond 在利兹上学时听见 Dave Ball 玩合成器，找他给自己的表演配乐。两人后来自己做唱片，Ball 回忆，做第一张 EP 的四百英镑是找妈妈借的。听这张里的短曲，留意合成器怎样跟人声一来一回。',
    source: interview, credit: 'Dave Ball 回忆第一张 EP',
  },
  memo: {
    artist: 'Soft Cell', title: 'Memorabilia', edition: '1981 · 单曲版',
    story: '翻到制作栏，多了 Daniel Miller 的名字。两人请他做这支单曲。刚才那张短得像一口气唱完，这一张却舍得让反复的节拍占住舞池。试着只跟低音走，再听 Almond 什么时候挤进来。',
    source: 'https://thequietus.com/opinion-and-essays/anniversary/soft-cell-non-stop-erotic-cabaret-oral-history-dave-ball-marc-almond-interview/', credit: '制作人 Daniel Miller 的口述',
  },
  gloria: {
    artist: 'Gloria Jones', title: 'Tainted Love', edition: '1964 年录音 · Champion 原版 B 面',
    story: '店员把小盘翻到 B 面。同一句旋律，这一次是 Gloria Jones 在唱。Almond 当年在利兹 Warehouse 的衣帽间工作，听到 DJ 放这首歌就跑去问歌名；Ball 早在北方灵魂乐的舞会上听过它。',
    source: interview, credit: 'Soft Cell 回忆在哪里听见原版',
  },
  come: {
    artist: 'Gloria Jones', title: 'Come Go With Me', edition: '1966 · 同名专辑',
    story: '店员把那张小盘收到一旁，留下同一个人的名字。这回听她唱自己的专辑同名曲。刚才你认得旋律，现在闭上眼，还认得出她咬住一个字、又突然松开的声音吗？',
    source: recordings.come.cnUrl, credit: 'Apple Music 唱片目录',
  },
  vixen: {
    artist: 'Gloria Jones', title: 'Tainted Love', edition: '1976 · Vixen 重录版',
    story: '离店前，店员又放了一次熟悉的前奏。这张来自《Vixen》，是 Jones 自己重新录的。把它和进店后听过的 B 面轮流放，选你想带走的版本。两张都留下也可以。',
    source: 'https://music.apple.com/us/album/vixen/690630713', credit: 'Vixen 唱片目录',
  },
};
