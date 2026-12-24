import React, { useEffect, useState } from 'react';
import { Habit, NavView, TimeOfDay } from '../../types/planner';

interface LivingLandscapeProps {
  period: TimeOfDay;
  seasonOverride?: 'auto' | 'winter' | 'spring' | 'summer' | 'autumn';
  userName?: string;
  habits?: Habit[];
  todayLogs?: Record<string, number>;
  habitsDone: number;
  habitsTotal: number;
  waterPct: number;
  focusMinutesToday: number;
  dateLabel: string;
  onNavigate: (view: NavView) => void;
  onToggleHabit?: (habitId: string) => void;
}

function getHeroGreeting(period: TimeOfDay, userName?: string): string {
  const name = userName?.trim();
  const base =
    period === 'morning'
      ? 'Good morning'
      : period === 'day'
        ? 'Good afternoon'
        : period === 'evening'
          ? 'Good evening'
          : 'Still up';
  return name ? `${base}, ${name}` : base;
}

export const LivingLandscape: React.FC<LivingLandscapeProps> = ({
  period,
  seasonOverride,
  userName,
  habits = [],
  todayLogs = {},
  habitsDone,
  habitsTotal,
  dateLabel,
  onNavigate,
  onToggleHabit,
}) => {
  const [month, setMonth] = useState(() => new Date().getMonth());
  const season = seasonOverride && seasonOverride !== 'auto' ? seasonOverride : month === 11 || month < 2 ? 'winter' : month < 5 ? 'spring' : month < 8 ? 'summer' : 'autumn';
  const palette = {winter:['#102b40','#79b9df','#477b94','#e4f3fc','#406780','#bdd8e9','#719ab4','#f1f8fc','#183e49','#42766f','#d9edf5','#e9f5fa','#ffffff'],spring:['#302b50','#e7b9d8','#79648c','#fff1f5','#516a67','#b6d6b0','#73917d','#dceecb','#526b64','#719b69','#f5b9d5','#e7b9d8','#f5c0db'],summer:['#163c49','#76c9e9','#3e7777','#fff0ba','#386e60','#a8d393','#65916b','#d9e9a2','#245b48','#4d9257','#91c86e','#d8b779','#ffe6a0'],autumn:['#392c46','#e9a878','#825c68','#ffe4b7','#795c60','#d6a36b','#a47b58','#efd1a0','#8a5849','#b47743','#e9a45f','#d6a06b','#f5bd72']}[season];
  const night = period === 'evening' || period === 'night';
  const [clockLabel, setClockLabel] = useState(() => new Date().toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}));
  useEffect(() => { const id = window.setInterval(() => { const now = new Date(); setClockLabel(now.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'})); setMonth(now.getMonth()); }, 15000); return () => window.clearInterval(id); }, []);
  const slots = habits.filter(h => !h.archived).slice(0, 10);
  const houses = Array.from({length:10}, (_,i) => ({x:55+i*100, y:205+(i%3)*12, habit:slots[i]}));
  return (
    <section className="relative overflow-hidden rounded-[22px] border border-[#72839b]/40" aria-label={`Living ${season} village`}>
      <div className="overflow-x-auto" aria-label="Scroll to explore all habit cottages">
      <svg viewBox="0 0 1020 320" preserveAspectRatio="xMidYMax meet" className="block h-auto w-full min-w-[760px]" aria-label={`${season} village with interactive habit cottages`}>
        <defs>
          <linearGradient id="villageSky" x2="0" y2="1"><stop stopColor={night?palette[0]:palette[1]}/><stop offset="1" stopColor={night?palette[2]:palette[3]}/></linearGradient>
          <radialGradient id="villageGlow"><stop stopColor="#ffe4a0" stopOpacity=".8"/><stop offset="1" stopColor="#ffe4a0" stopOpacity="0"/></radialGradient>
        </defs>
        <rect width="1020" height="320" fill="url(#villageSky)"/>
        <circle cx="845" cy="65" r="48" fill="url(#villageGlow)"/><circle cx="845" cy="65" r="19" fill={night?'#fff8dc':'#fff3ad'}/>
        {Array.from({length:season==='summer'?35:90},(_,i)=><circle key={i} cx={(i*137+17)%1020} cy={(i*73+9)%310} r={season==='summer'?1.8:1+i%3*.35} fill={palette[12]} opacity={night?.55:.8} className="anim-twinkle" style={{animationDelay:(i%9)*.4+'s'}}/>)}
        <path d="M0 190 Q150 100 310 182 T650 170 T1020 160 V320 H0Z" fill={night?palette[4]:palette[5]}/>
        <path d="M0 226 Q220 170 460 218 T1020 205 V320 H0Z" fill={night?palette[6]:palette[7]}/>
        {Array.from({length:17},(_,i)=>{const x=(i*139+20)%1020,y=225+(i*17)%70,h=40+(i*13)%55;return <g key={i} transform={`translate(${x} ${y})`}><rect x="-3" y="-12" width="6" height="15" fill="#624b50"/>{[0,1,2].map(j=><g key={j}><path d={`M0 ${-h+j*h*.22} L${-h*.24-j*3} ${-h*.43+j*h*.22} H${h*.24+j*3}Z`} fill={night?palette[8]:palette[9]}/><path d={`M0 ${-h+j*h*.22} L${-h*.15} ${-h*.65+j*h*.22} L0 ${-h*.72+j*h*.22} L${h*.15} ${-h*.65+j*h*.22}Z`} fill={palette[10]}/></g>)}</g>})}
        {houses.map(({x,y,habit},i)=>{const done=!!habit&&(todayLogs[habit.id]??0)>=habit.targetCount;const activate=()=>habit&&!habit.fitnessRule&&!habit.integrationRule?.enabled&&onToggleHabit?onToggleHabit(habit.id):onNavigate('habits');return <g key={i} transform={`translate(${x} ${y})`} role="button" tabIndex={0} aria-label={habit?`${habit.name}: ${done?'completed':'pending'}`:'Open habits'} onClick={activate} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}}} className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><title>{habit?.name??'Habits'}</title><ellipse cy="33" rx="36" ry="7" fill="#284b66" opacity=".2"/><rect x="-25" y="-5" width="50" height="38" rx="2" fill={['#916c82','#7898ae','#b68b83'][i%3]}/><path d="M-34 -3 L0 -37 L34 -3Z" fill={night?'#263b59':'#647d9b'}/><path d="M-34 -3 L0 -37 L34 -3 L27 -4 L0 -29 L-27 -4Z" fill={palette[11]}/>{done&&<circle cy="11" r="38" fill="url(#villageGlow)"/>}<rect x="-17" y="5" width="12" height="13" rx="2" fill={done?'#ffe7a0':'#354d66'}/><rect x="5" y="5" width="12" height="13" rx="2" fill={done?'#ffe7a0':'#354d66'}/><rect x="-5" y="21" width="10" height="12" rx="2" fill="#43516b"/></g>})}
        <path d="M0 104 Q510 165 1020 104" fill="none" stroke="#a6c6d5" strokeWidth="1.4"/>
        {Array.from({length:21},(_,i)=>{const x=i*51,y=104+122*(i/20)*(1-i/20);return <g key={i}><line x1={x} y1={y} x2={x} y2={y+10} stroke="#b8d0df"/><circle cx={x} cy={y+15} r="15" fill="url(#villageGlow)"/><circle cx={x} cy={y+15} r="4" fill={['#ffe3a4','#d8efff','#f3c5d6'][i%3]}/></g>})}
      </svg>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 p-5 sm:p-7" style={{color:night?'#f3f7ff':'#19364d'}}>
        <h1 className="font-display text-3xl sm:text-[40px] leading-tight">{getHeroGreeting(period,userName)}</h1>
        <p className="mt-1 text-xs sm:text-sm">{dateLabel} · {clockLabel} · {habitsDone} of {habitsTotal} habits complete</p>
      </div>
    </section>
  );
};
