// Coordinates refer to each complete 3:2 drawing, from its top-left corner.
type Point = readonly [number, number];
export type Spot = 'player' | 'sleeve' | 'clerk' | 'bag' | 'exit';
interface Venue {
  city: string; name: string; year: number; direction: string; alt: string;
  spots: Record<Spot, Point>;
}
export const venues = {
  tokyo: {
    city: '东京', name: 'Tower Records 涩谷店', year: 1995, direction: '信藤三雄的 CD 美术指导',
    alt: '左边是涩谷路口和黄色 Tower Records 大楼；店内有两层 CD 架、扶梯、耳机试听台和正在翻看内页的顾客。',
    spots: { player: [56, 63], sleeve: [76, 70], clerk: [41, 79], bag: [86, 92], exit: [17, 85] },
  },
  'new-york': {
    city: '纽约', name: 'CBGB Record Canteen', year: 1987, direction: 'John Holmstrom 的朋克漫画',
    alt: '左边是 CBGB 的白色雨篷和街上的乐手；右边的唱片行里，顾客在翻箱，店员站在音响边。',
    spots: { player: [81, 53], sleeve: [43, 59], clerk: [73, 43], bag: [85.8, 73], exit: [14, 68] },
  },
  stockholm: {
    city: '斯德哥尔摩', name: 'Pet Sounds', year: 2021, direction: 'Jockum Nordström 的纸偶剧场',
    alt: '左侧橱窗临街，红招牌下有人经过；店员举着封套，听众戴着耳机站在最右侧的唱机旁。',
    spots: { player: [94, 70], sleeve: [66, 57], clerk: [74, 48], bag: [84, 77], exit: [39, 67] },
  },
} as const satisfies Record<string, Venue>;
export type VenueId = keyof typeof venues;
export function readVenue(): VenueId {
  const id = new URLSearchParams(location.search).get('shop');
  return id === 'new-york' || id === 'stockholm' ? id : 'tokyo';
}
