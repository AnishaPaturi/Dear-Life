import React, { useEffect, useMemo, useState } from 'react';
import { Armchair, BedDouble, BookOpen, ChevronLeft, ChevronRight, LampDesk, Move, Music2, Palette, PawPrint, Plus, Sofa, Sparkles, Utensils } from 'lucide-react';
import type { NavView } from '../../types/planner';
import { clampWorldCharacterPosition, clampFurniturePosition, getPetPosition, moveWorldCharacter } from '../../lib/world';

type RoomId = 'living' | 'bedroom' | 'kitchen' | 'studio' | 'sanctuary' | 'garden' | 'library';

interface Room {
  id: RoomId;
  name: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  wall: string;
  floor: string;
  accent: string;
  destination?: NavView;
}

const ROOMS: Room[] = [
  { id: 'living', name: 'Living Room', subtitle: 'Rest & connection', icon: Sofa, wall: '#D8C8EF', floor: '#C0AED4', accent: '#80679E', destination: 'wellness' },
  { id: 'bedroom', name: 'Dreaming Room', subtitle: 'Sleep & quiet', icon: BedDouble, wall: '#CDC3EB', floor: '#ADA3C9', accent: '#665A8F', destination: 'wellness' },
  { id: 'kitchen', name: 'Nourishment', subtitle: 'Eat with care', icon: Utensils, wall: '#E5D6BF', floor: '#CDB99B', accent: '#987F63', destination: 'nutrition' },
  { id: 'studio', name: 'Creative Studio', subtitle: 'Make & become', icon: Palette, wall: '#E2C7DA', floor: '#C7AABD', accent: '#9A6D86', destination: 'growth' },
  { id: 'sanctuary', name: 'Sacred Corner', subtitle: 'Prayer & devotion', icon: Sparkles, wall: '#E7D7B8', floor: '#CBB58F', accent: '#9A7A48', destination: 'sanctuary' },
  { id: 'garden', name: 'Indoor Garden', subtitle: 'Grow gently', icon: Sparkles, wall: '#CAD8C4', floor: '#AEBCA5', accent: '#66805F', destination: 'habits' },
  { id: 'library', name: 'Reading Room', subtitle: 'One more chapter', icon: BookOpen, wall: '#DAC5BB', floor: '#BCA89D', accent: '#80685F', destination: 'chapters' },
];

interface MyLittleWorldProps {
  userName?: string;
  dateLabel: string;
  onNavigate: (view: NavView) => void;
  todayProgress: number;
  todayGoal: number;
}

export const MyLittleWorld: React.FC<MyLittleWorldProps> = ({
  userName,
  dateLabel,
  onNavigate,
  todayProgress,
  todayGoal,
}) => {
  const [roomIndex, setRoomIndex] = useState(() => {
    try { return Math.max(0, ROOMS.findIndex((room) => room.id === localStorage.getItem('dear-life-world-room'))); } catch { return 0; }
  });
  const [character, setCharacter] = useState(() => {
    try { return localStorage.getItem('dear-life-world-character') || 'lavender'; } catch { return 'lavender'; }
  });
  const [petVisible, setPetVisible] = useState(() => {
    try { return localStorage.getItem('dear-life-world-pet') !== 'hidden'; } catch { return true; }
  });
  const [lampOn, setLampOn] = useState(() => {
    try { return localStorage.getItem('dear-life-world-lamp') !== 'off'; } catch { return true; }
  });
  const [furnitureHidden, setFurnitureHidden] = useState(() => {
    try { return localStorage.getItem('dear-life-world-furniture') === 'hidden'; } catch { return false; }
  });
  const [editMode, setEditMode] = useState(false);
  const [selectedFurniture, setSelectedFurniture] = useState('chair');
  const [characterPosition, setCharacterPosition] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('dear-life-world-position') || '{}');
      return { x: typeof saved.x === 'number' ? saved.x : 50, y: typeof saved.y === 'number' ? saved.y : 18 };
    } catch { return { x: 50, y: 18 }; }
  });
  const [message, setMessage] = useState('');
  const room = ROOMS[Math.max(0, roomIndex)];
  const RoomIcon = room.icon;

  const progress = Math.round((todayProgress / Math.max(1, todayGoal)) * 100);
  const petPosition = getPetPosition(characterPosition);
  const characterColors: Record<string, string> = {
    lavender: '#B9A3E3',
    plum: '#493951',
    rose: '#D8A2B5',
    sage: '#A8B9A0',
  };

  const selectRoom = (index: number) => {
    const next = (index + ROOMS.length) % ROOMS.length;
    setRoomIndex(next);
    setMessage('');
    try { localStorage.setItem('dear-life-world-room', ROOMS[next].id); } catch { /* local only */ }
  };

  const selectCharacter = (color: string) => {
    setCharacter(color);
    setMessage('Your character is ready.');
    try { localStorage.setItem('dear-life-world-character', color); } catch { /* local only */ }
  };

  const togglePet = () => {
    setPetVisible((value) => {
      const next = !value;
      try { localStorage.setItem('dear-life-world-pet', next ? 'visible' : 'hidden'); } catch { /* local only */ }
      return next;
    });
  };

  const toggleLamp = () => {
    setLampOn((value) => {
      const next = !value;
      try { localStorage.setItem('dear-life-world-lamp', next ? 'on' : 'off'); } catch { /* local only */ }
      return next;
    });
  };

  const toggleFurniture = () => {
    setFurnitureHidden((value) => {
      const next = !value;
      try { localStorage.setItem('dear-life-world-furniture', next ? 'hidden' : 'visible'); } catch { /* local only */ }
      return next;
    });
  };

  const furniture = useMemo(() => [
    { id: 'desk', icon: LampDesk, x: 64, y: 68, label: 'Turn the reading lamp' },
    { id: 'chair', icon: Armchair, x: 38, y: 58, label: 'Sit in the cozy chair' },
    { id: 'music', icon: Music2, x: 76, y: 51, label: 'Play a quiet melody' },
  ], []);

  const [furniturePositions, setFurniturePositions] = useState<Record<string, { x: number; y: number }>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('dear-life-world-furniture-positions') || '{}');
      return typeof saved === 'object' && saved ? saved : {};
    } catch { return {}; }
  });

  const persistPosition = (x: number, y: number) => {
    const next = clampWorldCharacterPosition({ x, y });
    setCharacterPosition(next);
    try { localStorage.setItem('dear-life-world-position', JSON.stringify(next)); } catch { /* local only */ }
  };

  const moveCharacter = (dx: number, dy: number) => {
    const next = moveWorldCharacter(characterPosition, dx, dy);
    persistPosition(next.x, next.y);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key === 'ArrowLeft') { event.preventDefault(); moveCharacter(-4, 0); }
      if (event.key === 'ArrowRight') { event.preventDefault(); moveCharacter(4, 0); }
      if (event.key === 'ArrowUp') { event.preventDefault(); moveCharacter(0, 3); }
      if (event.key === 'ArrowDown') { event.preventDefault(); moveCharacter(0, -3); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [characterPosition]);

  const placeFurniture = (x: number, y: number) => {
    if (!editMode) return;
    const next = {
      ...furniturePositions,
      [selectedFurniture]: clampFurniturePosition({ x, y }),
    };
    setFurniturePositions(next);
    try { localStorage.setItem('dear-life-world-furniture-positions', JSON.stringify(next)); } catch { /* local only */ }
    setMessage('Furniture placement saved.');
  };

  return (
    <section className="world-card overflow-hidden rounded-[28px] border border-[#D8CBEA]">
      <div className="world-toolbar flex items-center justify-between border-b border-white/50 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#76658C]">My Little World</p>
          <h1 className="truncate font-display text-xl font-semibold text-[#493951] sm:text-2xl">
            {userName ? `Make yourself at home, ${userName}` : 'Your little world awaits'}
          </h1>
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          <span className="rounded-full border border-[#D8CBEA] bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#493951]">
            {progress}% today
          </span>
          <button type="button" onClick={toggleFurniture} className="world-icon-button" aria-label={furnitureHidden ? 'Show furniture' : 'Hide furniture'}>
            {furnitureHidden ? <Plus className="h-4 w-4" /> : <Armchair className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="world-layout">
        <div
          className="world-stage"
          style={{ '--world-wall': room.wall, '--world-floor': room.floor, '--world-accent': room.accent } as React.CSSProperties}
          onPointerDown={(event) => {
            if (event.target !== event.currentTarget && (event.target as HTMLElement).closest('button')) return;
            const rect = event.currentTarget.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * 100;
            const y = ((event.clientY - rect.top) / rect.height) * 100;
            if (editMode) {
              placeFurniture(x, y);
            } else {
              persistPosition(x, 36 - y * 0.24);
              setMessage('You moved to a quiet spot.');
            }
          }}
        >
          <div className="world-window" aria-hidden="true"><span /></div>
          <div className="world-shelf" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="world-ceiling-light" aria-hidden="true" />
          <div className="world-floor-plane" aria-hidden="true" />
          <div className="world-wall-plane" aria-hidden="true" />

          {!furnitureHidden && (
            <>
              {furniture.map((item) => {
                const Icon = item.icon;
                const position = furniturePositions[item.id] ?? { x: item.x, y: item.y };
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`world-furniture world-furniture-${item.id} ${editMode && selectedFurniture === item.id ? 'world-furniture-selected' : ''}`}
                    style={{ left: `${position.x}%`, top: `${position.y}%` }}
                    onClick={() => {
                      if (editMode) {
                        setSelectedFurniture(item.id);
                        setMessage(`Move ${item.label.toLowerCase()} by tapping the floor.`);
                        return;
                      }
                      if (item.id === 'desk') toggleLamp();
                      setMessage(item.id === 'desk' ? (lampOn ? 'The lamp is dimming.' : 'Warm light fills the room.') : item.id === 'chair' ? 'A cozy place to pause.' : 'A soft melody is playing.');
                    }}
                    aria-label={item.label}
                  >
                    <Icon className="h-full w-full" />
                  </button>
                );
              })}
              {lampOn && <div className="world-lamp-glow" aria-hidden="true" />}
            </>
          )}

          <div
            className="world-character"
            style={{
              '--character-clothes': characterColors[character],
              left: `${characterPosition.x}%`,
              bottom: `${characterPosition.y}%`,
            } as React.CSSProperties}
            aria-label="Your customizable character"
          >
            <div className="world-character-head"><span /></div>
            <div className="world-character-body" />
            <div className="world-character-arm left" />
            <div className="world-character-arm right" />
          </div>

          {petVisible && (
            <button
              type="button"
              className="world-pet"
              style={{ left: `${petPosition.x}%`, bottom: `${petPosition.y}%` }}
              onClick={() => setMessage('Your little companion is happy to see you.')}
              aria-label="Pet companion"
            >
              <PawPrint className="h-5 w-5" />
            </button>
          )}

          <div className="world-room-picker">
            <button type="button" onClick={() => selectRoom(roomIndex - 1)} aria-label="Previous room"><ChevronLeft className="h-4 w-4" /></button>
            <button type="button" onClick={() => room.destination && onNavigate(room.destination)} className="world-room-name">
              <RoomIcon className="h-4 w-4" />
              <span>{room.name}</span>
            </button>
            <button type="button" onClick={() => selectRoom(roomIndex + 1)} aria-label="Next room"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>

        <aside className="world-controls" aria-label="World customization">
          <div className="world-edit-row">
            <button type="button" onClick={() => setEditMode((value) => !value)} className="world-control-row">
              <Move className="h-4 w-4" />
              <span>{editMode ? 'Finish placement' : 'Arrange room'}</span>
            </button>
          </div>
          {editMode && (
            <div className="world-dpad" aria-label="Character movement controls">
              <button type="button" onClick={() => moveCharacter(0, 3)} aria-label="Move character up">▲</button>
              <button type="button" onClick={() => moveCharacter(-4, 0)} aria-label="Move character left">◀</button>
              <button type="button" onClick={() => moveCharacter(4, 0)} aria-label="Move character right">▶</button>
              <button type="button" onClick={() => moveCharacter(0, -3)} aria-label="Move character down">▼</button>
            </div>
          )}
          <div>
            <p className="world-control-label">Character</p>
            <div className="flex gap-2">
              {Object.entries(characterColors).map(([name, color]) => (
                <button key={name} type="button" onClick={() => selectCharacter(name)} className={`h-8 w-8 rounded-full border-2 transition ${character === name ? 'border-[#493951] scale-110' : 'border-white'}`} style={{ backgroundColor: color }} aria-label={`Choose ${name} outfit`} />
              ))}
            </div>
          </div>
          <button type="button" onClick={togglePet} className="world-control-row">
            <PawPrint className="h-4 w-4" />
            <span>{petVisible ? 'Hide companion' : 'Invite companion'}</span>
          </button>
          <button type="button" onClick={toggleLamp} className="world-control-row">
            <LampDesk className="h-4 w-4" />
            <span>{lampOn ? 'Dim warm light' : 'Light the room'}</span>
          </button>
          {message ? <p className="world-message" role="status">{message}</p> : <p className="text-xs text-[#806F91]">{dateLabel} · {room.subtitle}</p>}
        </aside>
      </div>
    </section>
  );
};
