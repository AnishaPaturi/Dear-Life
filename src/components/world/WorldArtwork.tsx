import React from 'react';

export type FurnitureKind = 'bed' | 'plant' | 'desk' | 'bookshelf' | 'altar' | 'treadmill' | 'island' | 'sofa' | 'lamp' | 'easel';

export interface IllustratedRoom {
  id: string;
  name: string;
  subtitle: string;
  destination: import('../../types/planner').NavView;
  wall: string;
  floor: string;
  accent: string;
  sky: string;
  furniture: Array<{ kind: FurnitureKind; label: string; x: number; y: number; destination?: import('../../types/planner').NavView }>;
}

export const ILLUSTRATED_ROOMS: IllustratedRoom[] = [
  {
    id: 'bedroom', name: 'Bedroom', subtitle: 'A softer landing for the day', destination: 'wellness',
    wall: '#e8dff2', floor: '#c9afaa', accent: '#a8809c', sky: '#b6c8de',
    furniture: [
      { kind: 'bed', label: 'Make a little room to rest', x: 27, y: 66, destination: 'wellness' },
      { kind: 'lamp', label: 'Turn on the bedside light', x: 70, y: 66 },
      { kind: 'plant', label: 'Tend the bedroom plant', x: 82, y: 71, destination: 'habits' },
    ],
  },
  {
    id: 'kitchen', name: 'Kitchen', subtitle: 'A little nourishment, made with care', destination: 'nutrition',
    wall: '#f1dfca', floor: '#c6a889', accent: '#967459', sky: '#c9d9e8',
    furniture: [
      { kind: 'island', label: 'Visit your kitchen counter', x: 51, y: 66, destination: 'nutrition' },
      { kind: 'plant', label: 'Tend the kitchen herbs', x: 80, y: 64, destination: 'nutrition' },
      { kind: 'lamp', label: 'Warm the kitchen light', x: 28, y: 65 },
    ],
  },
  {
    id: 'library', name: 'Library', subtitle: 'Just one more chapter', destination: 'chapters',
    wall: '#e5d6c9', floor: '#b89d8d', accent: '#765b4a', sky: '#bbc8d8',
    furniture: [
      { kind: 'bookshelf', label: 'Choose a book', x: 30, y: 65, destination: 'growth' },
      { kind: 'sofa', label: 'Settle in with a chapter', x: 69, y: 67, destination: 'chapters' },
      { kind: 'lamp', label: 'Light the reading nook', x: 83, y: 65 },
    ],
  },
  {
    id: 'fitness', name: 'Fitness Studio', subtitle: 'Move in your own way', destination: 'fitness',
    wall: '#e2d9ed', floor: '#b6a7bd', accent: '#755e86', sky: '#b8cce1',
    furniture: [
      { kind: 'treadmill', label: 'Start a gentle movement session', x: 54, y: 65, destination: 'fitness' },
      { kind: 'plant', label: 'Visit the studio plant', x: 80, y: 65, destination: 'habits' },
      { kind: 'sofa', label: 'Take a mindful pause', x: 23, y: 66, destination: 'wellness' },
    ],
  },
  {
    id: 'study', name: 'Study', subtitle: 'One thing at a time', destination: 'focus',
    wall: '#dfd9ec', floor: '#b7a99f', accent: '#776c8e', sky: '#b9c9dd',
    furniture: [
      { kind: 'desk', label: 'Open your planner', x: 52, y: 65, destination: 'planner' },
      { kind: 'bookshelf', label: 'Visit your bookshelf', x: 25, y: 65, destination: 'growth' },
      { kind: 'lamp', label: 'Turn on the desk lamp', x: 76, y: 65 },
    ],
  },
  {
    id: 'garden', name: 'Garden', subtitle: 'Little things grow', destination: 'habits',
    wall: '#c8d9c3', floor: '#9eae91', accent: '#587656', sky: '#a9c5d6',
    furniture: [
      { kind: 'plant', label: 'Care for the garden', x: 31, y: 66, destination: 'habits' },
      { kind: 'sofa', label: 'Rest among the flowers', x: 68, y: 69, destination: 'wellness' },
      { kind: 'easel', label: 'Make something for the garden', x: 80, y: 66, destination: 'growth' },
    ],
  },
  {
    id: 'sanctuary', name: 'Spiritual Sanctuary', subtitle: 'A moment of devotion', destination: 'sanctuary',
    wall: '#eedec1', floor: '#c9ae83', accent: '#987243', sky: '#b7c8df',
    furniture: [
      { kind: 'altar', label: 'Spend a moment in devotion', x: 50, y: 65, destination: 'sanctuary' },
      { kind: 'plant', label: 'Care for the lotus', x: 27, y: 68 },
      { kind: 'lamp', label: 'Light a gentle diya', x: 75, y: 64 },
    ],
  },
];

export const RoomIllustration: React.FC<{ room: IllustratedRoom }> = ({ room }) => (
  <svg className="world-illustration" viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${room.name}, an illustrated 2.5D room`}>
    <defs>
      <linearGradient id={`wall-${room.id}`} x1="0" x2="1" y1="0" y2="1">
        <stop stopColor={room.wall} />
        <stop offset="1" stopColor="#fff8ed" stopOpacity=".56" />
      </linearGradient>
      <linearGradient id={`floor-${room.id}`} x1="0" x2=".8" y1="0" y2="1">
        <stop stopColor={room.floor} />
        <stop offset="1" stopColor={room.accent} stopOpacity=".62" />
      </linearGradient>
      <linearGradient id={`window-${room.id}`} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor={room.sky} />
        <stop offset="1" stopColor="#f8e6d3" />
      </linearGradient>
      <pattern id={`grain-${room.id}`} width="28" height="28" patternUnits="userSpaceOnUse">
        <path d="M2 5h8M17 17h7M5 25h5" stroke="#fff" strokeOpacity=".12" strokeWidth="1.5" />
        <circle cx="20" cy="5" r="1" fill="#493951" fillOpacity=".08" />
      </pattern>
      <filter id={`soft-shadow-${room.id}`} x="-30%" y="-30%" width="160%" height="170%">
        <feGaussianBlur stdDeviation="9" />
      </filter>
    </defs>
    <rect width="1000" height="640" fill={`url(#wall-${room.id})`} />
    <path d="M0 0H1000V392L500 517 0 392Z" fill={`url(#wall-${room.id})`} />
    <path d="M0 392 500 517 1000 392V640H0Z" fill={`url(#floor-${room.id})`} />
    <path d="M0 392 500 517 1000 392" fill="none" stroke="#725b69" strokeOpacity=".22" strokeWidth="10" />
    <path d="M0 412 500 536 1000 412" fill="none" stroke="#fff8ed" strokeOpacity=".32" strokeWidth="3" />
    <path d="M500 517V640M250 455V640M750 455V640M0 520l500 120M1000 520 500 640" stroke="#493951" strokeOpacity=".12" strokeWidth="3" />
    <path d="M0 0H1000V640H0Z" fill={`url(#grain-${room.id})`} />
    {room.id === 'bedroom' && <g><ellipse cx="447" cy="572" rx="244" ry="48" fill="#d9a6b7" opacity=".58" /><ellipse cx="447" cy="572" rx="207" ry="34" fill="none" stroke="#fff3e7" strokeWidth="5" opacity=".8" /><path d="m447 545 15 27-15 27-15-27Zm-168 27 18-12 18 12-18 12Zm300 0 18-12 18 12-18 12Z" fill="#f3d9a1" opacity=".88" /></g>}
    {room.id === 'kitchen' && <g stroke="#fff7eb" strokeOpacity=".34" strokeWidth="4"><path d="M125 480v155m125-124v155m125-94v122m125-92v92m125-122v122m125-153v153" /><path d="m0 540 500 100m-250-162 500 162m-250-100 250 50" /></g>}
    {room.id === 'library' && <g><path d="m190 544 308-83 306 83-306 84Z" fill="#7f5a68" opacity=".68" /><path d="m229 544 269-70 267 70-267 70Z" fill="#a87983" opacity=".7" /><path d="m276 544 222-57 218 57-218 58Z" fill="none" stroke="#e8c99e" strokeWidth="5" /><path d="M498 496v97m-173-49 173 49 173-49m-254-21 81 21 81-21" fill="none" stroke="#f4e3c3" strokeOpacity=".75" strokeWidth="3" /><circle cx="498" cy="544" r="13" fill="#e8c99e" /></g>}
    {room.id === 'fitness' && <g><path d="m235 549 267-70 260 65-267 75Z" fill="#796987" opacity=".6" /><path d="m280 549 222-57 214 53-221 61Z" fill="#b4a1bf" opacity=".82" /><path d="m325 549 177-45 169 42-177 48Z" fill="none" stroke="#efe1f2" strokeWidth="4" strokeDasharray="9 8" /></g>}
    {room.id === 'study' && <g><path d="m200 544 300-78 298 78-298 80Z" fill="#c4a684" opacity=".55" /><path d="m242 544 258-66m-211 82 211-55m-163 71 163-43m47-68 251 66m-208 83 208-54" fill="none" stroke="#795b4b" strokeOpacity=".32" strokeWidth="4" /><path d="m422 551 78-20 79 20-79 22Z" fill="#d9a6b7" opacity=".56" /></g>}
    {room.id === 'garden' && <g><path d="m0 515 500 125m500-125L500 640" fill="none" stroke="#e7d8bd" strokeWidth="10" strokeDasharray="24 17" opacity=".68" /><path d="M151 571q18-20 36 0t36 0m538 15q18-20 36 0t36 0" fill="none" stroke="#d7aeb7" strokeWidth="6" /><circle cx="182" cy="583" r="5" fill="#f3d9a1" /><circle cx="773" cy="556" r="5" fill="#f3d9a1" /></g>}
    {room.id === 'sanctuary' && <g><path d="m500 483 165 61-165 61-165-61Z" fill="#bd8c68" opacity=".6" /><path d="m500 496 127 48-127 48-127-48Z" fill="#e7c89b" opacity=".76" /><path d="m500 509 91 35-91 35-91-35Z" fill="none" stroke="#fff1d2" strokeWidth="5" /><path d="m500 519 47 25-47 25-47-25Z" fill="#d8a2b5" opacity=".83" /><circle cx="500" cy="544" r="10" fill="#fff1d2" /><path d="m500 489 8 55-8 55-8-55Z m-150-1 150 56 150-56m-300 112 150-56 150 56" fill="none" stroke="#fff1d2" strokeWidth="3" opacity=".7" /></g>}
    <ellipse cx="505" cy="530" rx="360" ry="76" fill="#493951" opacity=".18" filter={`url(#soft-shadow-${room.id})`} />

    {room.id === 'garden' ? (
      <>
        <path d="M0 72Q190 15 330 87T660 64T1000 84V0H0Z" fill="#fffdf4" opacity=".5" />
        <circle cx="790" cy="111" r="47" fill="#f3d9a1" opacity=".9" />
        <path d="M48 397Q150 265 253 398M736 396Q844 240 963 397" fill="none" stroke="#587656" strokeWidth="10" opacity=".44" />
        <path d="M98 396q40-72 80 0m-9 0q42-98 85 0m595 0q38-68 75 0m-18 0q41-104 82 0" fill="#7ea276" opacity=".56" />
        <path d="M320 420 500 463 676 420 500 378Z" fill="#dfc5a6" opacity=".6" />
      </>
    ) : (
      <>
        <path d="M96 105Q96 70 132 70H322Q358 70 358 105V335L227 370 96 335Z" fill="#806b7e" opacity=".28" />
        <path d="M106 106Q106 83 132 83H321Q347 83 347 106V323L226 355 106 323Z" fill="#fff8ef" />
        <path d="M118 108Q118 96 135 96H318Q335 96 335 108V313L226 340 118 313Z" fill={`url(#window-${room.id})`} />
        <path d="M118 264Q170 221 221 263T335 255V313L226 340 118 313Z" fill="#a8b9a0" opacity=".84" />
        <path d="M226 97V341M119 215 335 215" stroke="#fff8ef" strokeWidth="12" />
        <path d="M85 366 226 402 369 366" fill="none" stroke="#fff8ef" strokeOpacity=".44" strokeWidth="6" />
        <path d="M451 85v83m0-4-31 45m31-45 32 45" stroke="#987d68" strokeWidth="5" strokeLinecap="round" />
        <path d="M413 208q38-42 76 0v42h-76Z" fill={room.accent} />
        <path d="M409 251h84" stroke="#85634f" strokeWidth="8" strokeLinecap="round" />
        <circle cx="444" cy="219" r="4" fill="#fff8ef" /><circle cx="459" cy="226" r="4" fill="#fff8ef" />
        {room.id === 'sanctuary' && <><path d="M665 138q0-67 68-67t68 67v118H665Z" fill="#d6b36a" opacity=".8" /><path d="M683 245V143a50 50 0 0 1 100 0v102" fill="#fff2d6" /><circle cx="733" cy="150" r="27" fill="#f6ddb0" /><path d="M705 207q28-34 56 0v37h-56Z" fill="#d9a6b7" /><path d="M694 251h78" stroke="#86664f" strokeWidth="8" /></>}
        {room.id === 'library' && <><path d="M612 135h295v13H612Z" fill="#86664f" /><path d="M620 148h14v72h-14m22-72h19v65h-19m27-65h13v72h-13m25-72h20v62h-20m27-62h13v72h-13m25-72h17v63h-17m25-63h13v72h-13" fill="#aa776a" /><path d="M612 225h295v13H612Z" fill="#86664f" /></>}
        {room.id === 'study' && <><path d="M630 107h207v132H630Z" fill="#b9cedd" stroke="#fff8ef" strokeWidth="10" /><path d="M735 110v128m-103-62h205" stroke="#fff8ef" strokeWidth="8" /><path d="M648 211q43-62 87 0t88-4" fill="none" stroke="#829caa" strokeWidth="7" /></>}
        {room.id === 'fitness' && <><circle cx="760" cy="170" r="66" fill="#fff8ef" opacity=".64" /><circle cx="760" cy="170" r="50" fill="none" stroke="#a88db9" strokeWidth="8" /><path d="M760 127v43l31 20" fill="none" stroke="#755e86" strokeWidth="7" strokeLinecap="round" /></>}
        {room.id === 'kitchen' && <><path d="M627 116h246v123H627Z" fill="#fff8ef" opacity=".68" /><path d="M650 138h63v83h-63m82-83h63v83h-63m82-83h63v83h-63" fill="#d2bd9f" /><circle cx="680" cy="161" r="9" fill="#d9a6b7" /><circle cx="761" cy="184" r="10" fill="#a8b9a0" /><circle cx="840" cy="151" r="8" fill="#d6b36a" /></>}
        {room.id === 'bedroom' && <><path d="M622 115h235v104H622Z" fill="#d9c9e6" /><path d="M644 134q25-24 51 0v37h-51m75-37q25-24 51 0v37h-51" fill="#fff8ef" /><path d="M622 218h235v18H622Z" fill="#b28da8" /></>}
      </>
    )}

    {room.id === 'garden' ? <path d="M0 390H1000" stroke="#587656" strokeOpacity=".32" strokeWidth="12" /> : <path d="M0 390H1000" stroke="#fff8ef" strokeOpacity=".45" strokeWidth="7" />}
    <g opacity=".42">
      <path d="M28 34q11-15 22 0t22 0M902 300q10-14 20 0t20 0" fill="none" stroke={room.accent} strokeWidth="3" />
      <circle cx="922" cy="77" r="3" fill="#fff" /><circle cx="891" cy="99" r="2" fill="#fff" /><circle cx="377" cy="49" r="2" fill="#fff" />
    </g>
  </svg>
);

export const FurnitureSprite: React.FC<{ kind: FurnitureKind; accent: string }> = ({ kind, accent }) => {
  const wood = '#936e58';
  return (
    <svg viewBox="0 0 150 118" aria-hidden="true">
      <ellipse cx="76" cy="103" rx="58" ry="10" fill="#493951" opacity=".2" />
      {kind === 'bed' && <><path d="M21 57 75 36l57 22v29L76 109 21 86Z" fill="#a98079" /><path d="m22 56 54-22 56 22-55 23Z" fill="#fff8ef" /><path d="m28 61 48 19 47-19v19L76 100 28 81Z" fill="#d7bddb" /><path d="m38 50 22-9 20 8-22 10Z" fill="#fff4e8" /><path d="m75 81 57-23v29l-56 22Z" fill="#9a7487" /><path d="m21 57 55 22 56-23" fill="none" stroke="#fff8ef" strokeWidth="3" /></>}
      {kind === 'sofa' && <><path d="m28 59 44-21 49 19v30l-48 21-45-19Z" fill={accent} /><path d="m28 58 47-22 48 20-48 20Z" fill="#e7c9d4" /><path d="m28 59 22 8v29l-22-9Zm95-3-22 8v29l22-10Z" fill="#b58395" /><path d="m51 69 24 10v30L51 99Z" fill="#f4e3df" /><path d="m76 80 25-11v30l-25 11Z" fill="#d8c6e1" /><path d="m38 91-3 15m74-15 4 15" stroke={wood} strokeWidth="6" strokeLinecap="round" /></>}
      {kind === 'bookshelf' && <><path d="m35 22 53-18 31 13v73l-53 20-31-13Z" fill="#755541" /><path d="m43 25 43-14v68l-43 16Z" fill="#b68965" /><path d="m89 11 22 9v68l-22-9Z" fill="#896248" /><path d="M44 47 86 33M44 70l42-14M44 91l42-14" stroke="#654c3d" strokeWidth="4" /><path d="m51 43 7-3v9l-7 3m16-13 8-3v12l-8 3m-17 16 8-3v12l-8 3m17-14 8-3v14l-8 3m-17 9 8-3v12l-8 3" fill="#d9a6b7" /><path d="m92 39 15 6v11l-15-6m0 14 15 6v11l-15-6" fill="#d6b36a" /></>}
      {kind === 'desk' && <><path d="m22 47 53-21 54 21-54 21Z" fill="#d7b18b" /><path d="m22 47 53 21v8L22 55Zm107 0L75 68v8l54-21Z" fill="#936e58" /><path d="m35 58 7 3v40l-7-3m76-40-7 4v39l7-3" fill="#815f4c" /><path d="m64 40 22-9 20 8-23 10Z" fill="#a9c0d0" stroke="#fff8ef" strokeWidth="2" /><path d="m70 39 14-6 13 5-15 6Z" fill="#dceaf2" /><path d="m45 46 12-5 8 3-12 5Z" fill="#fff8ef" /></>}
      {kind === 'altar' && <><path d="m30 47 46-19 48 19-48 20Z" fill="#c59b67" /><path d="m30 47 46 20v17L30 64Zm94 0L76 67v17l48-20Z" fill="#86664f" /><path d="m42 64 34 15 36-15v25L76 105 42 89Z" fill="#d6b36a" /><path d="M76 22q-9 14 0 22 10-9 0-22" fill="#edb863" /><path d="M76 39q-6 9 0 13 7-7 0-13" fill="#fff1bc" /><path d="M57 53h38" stroke="#fff4d8" strokeWidth="3" /><circle cx="76" cy="51" r="5" fill="#f6e8be" /></>}
      {kind === 'treadmill' && <><path d="m33 78 75-30 20 9-75 31Z" fill="#655c70" /><path d="m36 76 72-29 12 5-72 30Z" fill="#c4b8cb" /><path d="m52 85-5 15m61-40 7 13" stroke="#494351" strokeWidth="6" strokeLinecap="round" /><path d="m105 49 6-24m0 0 18 2m-18-2-2-10" fill="none" stroke="#655c70" strokeWidth="5" strokeLinecap="round" /><circle cx="50" cy="101" r="4" fill="#493951" /><circle cx="114" cy="84" r="4" fill="#493951" /></>}
      {kind === 'island' && <><path d="m19 48 56-22 57 22-56 23Z" fill="#fff4e4" /><path d="m19 48 57 23v23L19 70Zm113 0L76 71v23l56-23Z" fill="#a98768" /><path d="m31 53 45 18 45-18" fill="none" stroke="#d6bda0" strokeWidth="3" /><path d="M42 43q12-25 24 0m11 1q14-34 27 0" fill="none" stroke="#6b8c6b" strokeWidth="5" strokeLinecap="round" /><circle cx="62" cy="34" r="7" fill="#d9a6b7" /><circle cx="94" cy="31" r="8" fill="#e7a46d" /></>}
      {kind === 'plant' && <><path d="m48 73 56 0-8 31H57Z" fill="#c27f79" /><path d="M55 78h42" stroke="#f2d0b6" strokeWidth="4" /><path d="M76 76V35m0 21Q37 58 44 31q22-4 32 19m2-2q3-31 28-29 2 24-24 35m-6-4Q57 39 61 20q20 0 25 25" fill="#718e6c" stroke="#547255" strokeWidth="3" strokeLinejoin="round" /><path d="M75 41q-2-15 5-24m-2 37q17-17 32-16" fill="none" stroke="#a8b9a0" strokeWidth="3" /></>}
      {kind === 'lamp' && <><path d="M73 40v53m-19 6h39" stroke={wood} strokeWidth="5" strokeLinecap="round" /><path d="m52 40 9-25h28l10 25-23 12Z" fill="#e8c89b" stroke="#a8845c" strokeWidth="3" /><path d="M61 18h27" stroke="#fff4d9" strokeWidth="4" /><path d="m52 40 23 12 24-12" fill="none" stroke="#a8845c" strokeWidth="3" /><circle cx="76" cy="55" r="4" fill="#f5d992" /></>}
      {kind === 'easel' && <><path d="m48 30 55-17v62L48 93Z" fill="#fff3df" stroke="#916d58" strokeWidth="5" /><path d="m55 81-10 26m52-31 11 25m-32-53q13-20 24-3t-9 22q-15 9-23 2" fill="none" stroke="#d9a6b7" strokeWidth="7" strokeLinecap="round" /><path d="M42 108h69" stroke="#916d58" strokeWidth="6" strokeLinecap="round" /></>}
    </svg>
  );
};

const HAIR: Record<string, string> = { waves: '#493951', bun: '#493951', curls: '#785144', straight: '#4d3a31' };
const SKIN: Record<string, string> = { honey: '#d49b76', warm: '#b97d60', peach: '#edc2a0', deep: '#87553f' };
const OUTFITS: Record<string, string> = { lavender: '#a98bcb', rose: '#ce91a4', sage: '#789478', saffron: '#d39a55' };
const EYES: Record<string, string> = { brown: '#6f4939', hazel: '#8b7044', green: '#577c65', blue: '#597995' };
const SHOES: Record<string, string> = { plum: '#493951', rose: '#a56f85', sandal: '#987243', cream: '#fff2dd' };

export const WorldCharacter: React.FC<{ hair: string; skin: string; outfit: string; accessory: string; eyes: string; shoes: string }> = ({ hair, skin, outfit, accessory, eyes, shoes }) => (
  <svg viewBox="0 0 100 150" className="world-character-art" role="img" aria-label={`${hair} hair, ${skin} skin, ${outfit} outfit and ${accessory} accessory`}>
    <ellipse cx="51" cy="143" rx="27" ry="6" fill="#493951" opacity=".2" />
    <path d="M33 107 29 137q8 7 19 2l2-30m6 0 4 30q8 7 18 1l-9-33" fill="#eee1d5" stroke="#493951" strokeWidth="3" />
    <path d="M26 137q12-5 22 2l-1 7H25Zm34 0q11-6 19 0l3 8H61Z" fill={SHOES[shoes]} stroke="#493951" strokeWidth="2" />
    <path d="M27 67q-5 5-9 18l6 23q2 5 7 1l5-23m37-18q7 2 11 14l-2 24q-3 6-8 1l-5-21" fill={SKIN[skin]} stroke="#493951" strokeWidth="3" strokeLinejoin="round" />
    {outfit === 'sage' ? (
      <>
        <path d="M32 64q20-15 38 0l5 39-9 7H36l-9-7Z" fill={OUTFITS[outfit]} stroke="#493951" strokeWidth="3" strokeLinejoin="round" />
        <path d="m49 65 4 39m-9-24h18m-16 7h14m-25 16-2 9m36-9 2 9" fill="none" stroke="#f4ead1" strokeWidth="3" />
        <circle cx="54" cy="79" r="2" fill="#f3d9a1" /><circle cx="54" cy="88" r="2" fill="#f3d9a1" />
      </>
    ) : outfit === 'saffron' ? (
      <>
        <path d="M31 65q19-16 39 0l6 40q-20 17-51 1Z" fill={OUTFITS[outfit]} stroke="#493951" strokeWidth="3" strokeLinejoin="round" />
        <path d="m36 69 8 27 9-28 9 28 5-26M31 78q10 9 22 5 13 6 22-4" fill="none" stroke="#fff0c7" strokeWidth="3" />
        <path d="M29 68q-7 12-2 31l9 15 7-5-9-19 6-18m27-4 9 18-8 20 8 5 12-22q2-14-10-25" fill="#ead39f" stroke="#493951" strokeWidth="2.5" opacity=".96" />
      </>
    ) : (
      <>
        <path d="M31 64q19-15 39 0l7 42q-20 18-51 1Z" fill={OUTFITS[outfit]} stroke="#493951" strokeWidth="3" strokeLinejoin="round" />
        <path d="m49 65 4 26m-2-20 9-6m-15 0 8 9m-17 16q17 8 34 0" fill="none" stroke="#fff8ef" strokeOpacity=".75" strokeWidth="3" />
      </>
    )}
    <path d="M36 28q2-18 17-18t18 18v21q-4 17-18 17T36 49Z" fill={SKIN[skin]} stroke="#493951" strokeWidth="3" />
    <path d={hair === 'bun' ? 'M34 34Q30 9 52 8q18 0 20 24l-4 8-5-14Q49 36 36 24Z' : hair === 'curls' ? 'M34 39Q21 27 31 17q-1-12 12-11 7-10 16-2 15-1 13 13 13 11 0 25l-5-12Q51 38 38 25Z' : hair === 'straight' ? 'M33 35Q30 8 52 8t21 28l-3 28-8-4 1-29Q50 42 39 26l-1 35-6 2Z' : 'M33 35Q29 8 52 8t21 28l-3 21q-5 8-10 0l3-24Q49 42 38 24l1 31q-7 7-9-1Z'} fill={HAIR[hair]} stroke="#352a3d" strokeWidth="3" strokeLinejoin="round" />
    {hair === 'bun' && <circle cx="69" cy="13" r="10" fill={HAIR[hair]} stroke="#352a3d" strokeWidth="3" />}
    <path d="M43 40q3-3 6 0m11 0q3-3 6 0" fill="none" stroke="#493951" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M49 51q5 4 10 0" fill="none" stroke="#9e5e5c" strokeWidth="2" strokeLinecap="round" />
    <path d="M43 45q2 1 4 0m14 0q2 1 4 0" stroke={EYES[eyes]} strokeWidth="4" strokeLinecap="round" />
    {accessory === 'flower' && <><circle cx="71" cy="34" r="5" fill="#d9a6b7" /><circle cx="68" cy="31" r="4" fill="#efcf91" /><circle cx="74" cy="31" r="4" fill="#efcf91" /></>}
    {accessory === 'scarf' && <path d="M33 69q18 11 38 0l4 9q-23 14-45 0Z" fill="#f3d9a1" stroke="#493951" strokeWidth="2" />}
    {accessory === 'glasses' && <><circle cx="46" cy="44" r="7" fill="none" stroke="#493951" strokeWidth="2" /><circle cx="63" cy="44" r="7" fill="none" stroke="#493951" strokeWidth="2" /><path d="M53 44h3" stroke="#493951" strokeWidth="2" /></>}
  </svg>
);

export const WorldPet: React.FC = () => (
  <svg viewBox="0 0 100 76" className="world-pet-art" role="img" aria-label="Your little illustrated cat companion">
    <ellipse cx="52" cy="70" rx="35" ry="5" fill="#493951" opacity=".18" />
    <path d="M69 52q24-2 22-19-2-12-13-7" fill="none" stroke="#a87962" strokeWidth="8" strokeLinecap="round" className="world-pet-tail" />
    <path d="M18 45q0-23 30-26 31-1 34 26l-8 17H28Z" fill="#e5c5a0" stroke="#654c4a" strokeWidth="3" />
    <path d="m19 35 1-23 18 15m22-3 19-15-2 29" fill="#d4aa83" stroke="#654c4a" strokeWidth="4" strokeLinejoin="round" />
    <path d="m25 24 1-6 8 9m35-3 8-8-1 14" fill="#eebfc2" />
    <path d="M31 42q4-5 8 0m20 0q4-5 8 0" fill="none" stroke="#493951" strokeWidth="3" strokeLinecap="round" />
    <path d="m47 49 5 4 5-4" fill="#bf7c7b" stroke="#654c4a" strokeWidth="2" />
    <path d="M47 54q5 6 10 0m-24-2-17-2m18 7-18 4m44-9 17-2m-17 7 18 4" fill="none" stroke="#785c55" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M35 58v10m29-10v10" stroke="#d4aa83" strokeWidth="8" strokeLinecap="round" />
    <path d="M37 58q15 9 28 0" fill="none" stroke="#b48b6e" strokeWidth="3" />
    <circle cx="51" cy="60" r="5" fill="#d9a6b7" /><circle cx="51" cy="60" r="2" fill="#fff3df" />
  </svg>
);
