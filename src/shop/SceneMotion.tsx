import type { CSSProperties } from 'react';
import type { VenueId } from './venues';
import './motion.css';

function Displays({city}: {city: VenueId}) {
  const meters = city === 'tokyo' ? [[450,379],[492,382],[581,382],[708,381],[830,380],[873,382]]
    : city === 'new-york' ? [[725,315]] : [];
  return <svg className="motion-displays" viewBox="0 0 900 600" aria-hidden="true">
    {city==='tokyo' && <>
      {/* Playback indicators sit on the lower rims of the three displays. */}
      <g stroke="#fff1bd" strokeWidth="1.5" className="motion-monitor-rims">
        <path d="M315 166l73 7 M482 189h85 M808 178h65"/>
      </g>
      <rect x="307" y="337" width="68" height="17" fill="#ffab61" opacity=".23"/>
    </>}
    {meters.map(([x,y])=><g key={x} transform={`translate(${x} ${y})`}>
      <rect width="17" height="7" fill="#27352f"/>
      {[0,1,2,3,4].map((n)=><rect className="motion-meter" key={n} x={1+n*3} y="1" width="2" height="5" fill={n===4?'#facc61':'#b9ebbb'} style={{animationDelay:-(x%7+n)*.14+'s'}}/>)}
    </g>)}
    {city==='stockholm'&&<><circle className="motion-cone" cx="847" cy="291" r="9" fill="none" stroke="#cec0ab" strokeWidth="2"/>
      <g transform="translate(849 410) scale(1 .22)"><g className="motion-platter"><circle r="14" fill="none" stroke="#e0ae90" strokeWidth="2" strokeDasharray="12 76"/></g></g></>}
  </svg>;
}

export function SceneMotion({city,playing}: {city: VenueId; playing: boolean}) {
  return <div className="motion-layer" aria-hidden="true">
    {playing && <Displays city={city}/>}
  </div>;
}

export interface BagMove { seq: number; reverse: boolean; artwork: string }
const bags = {
  tokyo: { start:[76,69], mouth:[84.4,88], lip:'polygon(80.4% 89%, 88% 86.2%, 90.3% 100%, 80.5% 100%)' },
  'new-york': { start:[44,58], mouth:[85.8,66.7], lip:'polygon(84.2% 66.9%, 87.3% 65.8%, 88.2% 70%, 87.3% 76.1%, 82.8% 78.5%, 82.4% 73.4%)' },
  stockholm: { start:[67,55], mouth:[84,72.4], lip:'polygon(81.3% 72.8%, 88.5% 72.4%, 87.9% 80.3%, 81.4% 80.4%)' },
};
export function BagFlight({city,move,onDone}: {city: VenueId; move: BagMove; onDone: () => void}) {
  const {start,mouth,lip}=bags[city];
  const style={'--from-x':start[0]+'%','--from-y':start[1]+'%','--to-x':mouth[0]+'%','--to-y':mouth[1]+'%', '--via-x':(start[0]+mouth[0])/2+'%', '--via-y':(Math.min(start[1],mouth[1])-9)+'%'} as CSSProperties;
  return <div aria-hidden="true" className="motion-flight" style={style} data-reverse={move.reverse}>
    <div className="motion-jacket" onAnimationEnd={onDone}><img alt="" src={move.artwork} /></div>
    <img className="motion-lip" alt="" src={import.meta.env.BASE_URL+'shops/'+city+'.webp'} style={{clipPath:lip}}/>
  </div>;
}
