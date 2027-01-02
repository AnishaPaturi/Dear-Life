import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronLeft, ChevronRight, Move, Plus, RotateCw, Sparkles, Trash2 } from 'lucide-react';
import type { NavView, WorldCustomizationState, WorldRoomId } from '../../types/planner';
import { useAuth } from '../../store/AuthContext';
import { usePlanner } from '../../store/PlannerContext';
import {
  clampFurniturePosition,
  clampWorldCharacterPosition,
  createDefaultWorldCustomization,
  findWorldPath,
  getPetPosition,
  getWorldDepthKey,
  isWorldFurniturePositionClear,
  isWorldPositionWalkable,
  moveWorldCharacter,
  normalizeWorldCustomization,
} from '../../lib/world';
import { FurnitureSprite, ILLUSTRATED_ROOMS, RoomIllustration, WorldCharacter, WorldPet, type FurnitureKind, type IllustratedRoom } from './WorldArtwork';

type Point = { x: number; y: number };
type FurnitureItem = Point & { id: string; kind: FurnitureKind; rotation: number };
type OutfitState = { hair: string; skin: string; outfit: string; accessory: string; eyes: string; shoes: string };
type RoomState = Partial<Record<WorldRoomId, FurnitureItem[]>>;

const STORAGE = {
  room: 'dear-life-world-room',
  character: 'dear-life-world-character',
  companion: 'dear-life-world-pet',
  lamp: 'dear-life-world-lamp',
  furniture: 'dear-life-world-furniture-v2',
  characterPosition: 'dear-life-world-position',
  customization: 'dear-life-world-avatar-v2',
  legacyPosition: 'dear-life-world-furniture-positions',
  migrationOwner: 'dear-life-world-legacy-migrated-owner',
};
const LEGACY_DECOR_STORAGE = 'dear-life-world-decor-v1';
const LEGACY_FINISH_STORAGE = 'dear-life-world-finish-v1';

const DEFAULT_OUTFIT: OutfitState = { hair: 'waves', skin: 'honey', outfit: 'lavender', accessory: 'flower', eyes: 'brown', shoes: 'plum' };
const INVENTORY: Array<{ kind: FurnitureKind; label: string }> = [
  { kind: 'plant', label: 'Potted plant' }, { kind: 'lamp', label: 'Warm lamp' },
  { kind: 'sofa', label: 'Cozy sofa' }, { kind: 'bookshelf', label: 'Bookcase' },
  { kind: 'easel', label: 'Art easel' }, { kind: 'desk', label: 'Writing desk' },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) as T : fallback;
  } catch {
    return fallback;
  }
}

function readLegacyWorldCustomization(world: WorldCustomizationState, accountScope: string): WorldCustomizationState {
  let migrationOwner: string | null = null;
  try { migrationOwner = localStorage.getItem(STORAGE.migrationOwner); } catch { /* browser storage may be unavailable */ }
  const canImport = !migrationOwner || migrationOwner === accountScope;
  if (!canImport) return normalizeWorldCustomization({ ...world, legacyMigrated: true });

  const legacyExists = Object.values(STORAGE)
    .filter((key) => key !== STORAGE.migrationOwner)
    .concat([LEGACY_DECOR_STORAGE, LEGACY_FINISH_STORAGE])
    .some((key) => {
      try { return localStorage.getItem(key) !== null; } catch { return false; }
    });
  if (!legacyExists) return normalizeWorldCustomization({ ...world, legacyMigrated: true });

  const roomValue = (() => { try { return localStorage.getItem(STORAGE.room); } catch { return null; } })();
  const selectedRoom = ILLUSTRATED_ROOMS.some((room) => room.id === roomValue) ? roomValue as WorldRoomId : world.selectedRoom;
  const savedStyle = readStorage<Partial<typeof DEFAULT_OUTFIT>>(STORAGE.customization, {});
  const legacyOutfit = (() => { try { return localStorage.getItem(STORAGE.character); } catch { return null; } })();
  const characterStyle = {
    ...world.characterStyle,
    ...savedStyle,
    ...(legacyOutfit && !savedStyle.outfit ? { outfit: legacyOutfit } : {}),
  };
  const legacyFurniturePositions = readStorage<Record<string, Point>>(STORAGE.legacyPosition, {});
  const savedFurniture = readStorage<RoomState | null>(STORAGE.furniture, null);
  const furnitureByRoom = { ...world.furnitureByRoom };
  for (const room of ILLUSTRATED_ROOMS) {
    if (Array.isArray(savedFurniture?.[room.id])) {
      furnitureByRoom[room.id] = savedFurniture[room.id];
    } else if (room.id === selectedRoom && Object.keys(legacyFurniturePositions).length > 0) {
      furnitureByRoom[room.id] = room.furniture.map((fixture, index) => {
        const old = legacyFurniturePositions[fixture.kind] ??
          legacyFurniturePositions[index === 0 ? 'chair' : index === 1 ? 'desk' : 'music'];
        const existing = (furnitureByRoom[room.id] ?? []).find((item) => item.kind === fixture.kind);
        return { ...(existing ?? { id: `${room.id}-${fixture.kind}-${index + 1}`, kind: fixture.kind, rotation: 0 }), ...old };
      });
    }
  }
  const oldPosition = readStorage<Point>(STORAGE.characterPosition, { x: 51, y: 22 });
  const companionStored = (() => { try { return localStorage.getItem(STORAGE.companion); } catch { return null; } })();
  const lampStored = (() => { try { return localStorage.getItem(STORAGE.lamp); } catch { return null; } })();
  const decor = readStorage<Record<string, string>>(LEGACY_DECOR_STORAGE, {});
  const finishes = readStorage<Record<string, string>>(LEGACY_FINISH_STORAGE, {});
  const migrated = normalizeWorldCustomization({
    ...world,
    legacyMigrated: true,
    selectedRoom,
    characterStyle,
    companionVisible: companionStored !== 'hidden',
    lampOn: lampStored !== 'off',
    furnitureByRoom,
    characterPositions: { ...world.characterPositions, [selectedRoom]: oldPosition },
    roomDecor: { ...world.roomDecor, ...decor },
    roomFinishes: { ...world.roomFinishes, ...finishes },
  });
  try { localStorage.setItem(STORAGE.migrationOwner, accountScope); } catch { /* migration is also persisted to the account snapshot */ }
  return migrated;
}

interface MyLittleWorldProps {
  userName?: string;
  dateLabel: string;
  onNavigate: (view: NavView) => void;
  todayProgress: number;
  todayGoal: number;
}

export const MyLittleWorld: React.FC<MyLittleWorldProps> = ({ userName, dateLabel, onNavigate, todayProgress, todayGoal }) => {
  const { accountScope } = useAuth();
  const { state, ready, updateWorldState } = usePlanner();
  const worldState = state.worldState ?? createDefaultWorldCustomization();
  const roomId = worldState.selectedRoom;
  const room = ILLUSTRATED_ROOMS.find((item) => item.id === roomId) ?? ILLUSTRATED_ROOMS[0];
  const outfit = worldState.characterStyle;
  const companionVisible = worldState.companionVisible;
  const lampOn = worldState.lampOn;
  const [editMode, setEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inventoryKind, setInventoryKind] = useState<FurnitureKind>('plant');
  const [message, setMessage] = useState('');
  const [walkingPosition, setWalkingPosition] = useState<Point | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragPosition, setDragPosition] = useState<(Point & { id: string }) | null>(null);
  const dragPositionRef = useRef<(Point & { id: string }) | null>(null);
  const movementTimer = useRef<number | null>(null);
  const items = worldState.furnitureByRoom[room.id] ?? [];
  const renderedItems = items.map((item) =>
    dragPosition?.id === item.id ? { ...item, ...dragPosition } : item,
  );
  const savedCharacterPosition = worldState.characterPositions[room.id] ?? { x: 51, y: 22 };
  const characterPosition = walkingPosition ?? savedCharacterPosition;
  const decor = worldState.roomDecor;
  const finish = worldState.roomFinishes;
  const petPosition = getPetPosition(characterPosition);
  const selected = items.find((item) => item.id === selectedId);
  const progress = todayGoal > 0 ? Math.min(100, Math.round((todayProgress / todayGoal) * 100)) : null;
  const roomIndex = ILLUSTRATED_ROOMS.findIndex((item) => item.id === room.id);
  const patchWorld = (partial: Partial<WorldCustomizationState>) =>
    updateWorldState((current) => ({ ...current, ...partial }));
  const palette = useMemo(() => ({
    lavender: { wall: '#e8dff2', floor: '#c9afaa', accent: '#a8809c' },
    rose: { wall: '#f0dce2', floor: '#cbaaa7', accent: '#a56f85' },
    sage: { wall: '#d8e2d2', floor: '#abb69f', accent: '#6f866a' },
    twilight: { wall: '#c7bfd9', floor: '#9089a4', accent: '#655c7b' },
  }), []);
  const colorSet = (finish[room.id] && palette[finish[room.id] as keyof typeof palette]) || room;
  const activeRoom: IllustratedRoom = { ...room, wall: colorSet.wall, floor: colorSet.floor, accent: colorSet.accent };

  useEffect(() => {
    if (!ready || worldState.legacyMigrated) return;
    updateWorldState(readLegacyWorldCustomization(worldState, accountScope));
  }, [ready, worldState, accountScope, updateWorldState]);

  useEffect(() => () => {
    if (movementTimer.current !== null) window.clearTimeout(movementTimer.current);
  }, []);

  const updateItems = (next: FurnitureItem[]) =>
    patchWorld({ furnitureByRoom: { ...worldState.furnitureByRoom, [room.id]: next } });
  const selectRoom = (index: number) => {
    const next = ILLUSTRATED_ROOMS[(index + ILLUSTRATED_ROOMS.length) % ILLUSTRATED_ROOMS.length];
    if (movementTimer.current !== null) window.clearTimeout(movementTimer.current);
    movementTimer.current = null;
    setWalkingPosition(null);
    patchWorld({ selectedRoom: next.id });
    setSelectedId(null);
    setMessage('');
  };
  const walkTo = (goal: Point) => {
    if (movementTimer.current !== null) window.clearTimeout(movementTimer.current);
    movementTimer.current = null;
    const path = findWorldPath(savedCharacterPosition, goal, items);
    if (!path) {
      setWalkingPosition(null);
      setMessage('That spot is blocked by furniture. Choose a nearby place to walk.');
      return;
    }
    if (path.length < 2) {
      setWalkingPosition(null);
      return;
    }
    let step = 0;
    setWalkingPosition(path[step]);
    const advance = () => {
      step += 1;
      if (step >= path.length) {
        setWalkingPosition(null);
        updateWorldState((current) => ({
          ...current,
          characterPositions: { ...current.characterPositions, [room.id]: path[path.length - 1] },
        }));
        movementTimer.current = null;
        return;
      }
      setWalkingPosition(path[step]);
      movementTimer.current = window.setTimeout(advance, 95);
    };
    movementTimer.current = window.setTimeout(advance, 95);
  };
  const moveCharacter = (dx: number, dy: number) => {
    walkTo(moveWorldCharacter(savedCharacterPosition, dx, dy));
  };
  const pointFromEvent = (event: React.PointerEvent<HTMLElement>): Point => {
    const rect = event.currentTarget.closest('.world-stage')?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 75 };
    return clampFurniturePosition({ x: ((event.clientX - rect.left) / rect.width) * 100, y: ((event.clientY - rect.top) / rect.height) * 100 });
  };
  const addFurniture = () => {
    const position = [{ x: 50, y: 69 }, { x: 25, y: 69 }, { x: 75, y: 69 }, { x: 50, y: 58 }, { x: 50, y: 78 }]
      .find((candidate) => {
        const placed = {
          id: 'placement-check',
          kind: inventoryKind,
          ...candidate,
          rotation: 0,
        };
        return isWorldPositionWalkable(characterPosition, [...items, placed]) &&
          isWorldFurniturePositionClear(placed, items);
      });
    if (!position) {
      setMessage('There is no clear spot for that piece right now. Move to a quieter corner first.');
      return;
    }
    const created: FurnitureItem = {
      id: `${room.id}-${inventoryKind}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`}`,
      kind: inventoryKind,
      ...position,
      rotation: 0,
    };
    updateItems([...items, created]);
    setSelectedId(created.id);
    setMessage('Placed. Drag it to find a just-right spot.');
  };
  const rotateFurniture = () => {
    if (!selected) return;
    const next = items.map((item) => item.id === selected.id ? { ...item, rotation: (item.rotation + 15) % 360 } : item);
    const rotated = next.find((item) => item.id === selected.id);
    const others = next.filter((item) => item.id !== selected.id);
    if (!isWorldPositionWalkable(characterPosition, next)) {
      setMessage('Leave a little walking space around your character.');
      return;
    }
    if (rotated && !isWorldFurniturePositionClear(rotated, others)) {
      setMessage('Leave a little room between furniture pieces.');
      return;
    }
    updateItems(next);
  };
  const removeFurniture = () => {
    if (!selected) return;
    updateItems(items.filter((item) => item.id !== selected.id));
    setSelectedId(null);
    setMessage('Furniture returned to your inventory.');
  };
  const setCompanion = () => {
    patchWorld({ companionVisible: !companionVisible });
  };
  const setLight = () => {
    patchWorld({ lampOn: !lampOn });
  };
  const updateOutfit = (part: keyof typeof outfit, value: string) => {
    patchWorld({ characterStyle: { ...outfit, [part]: value } });
  };
  const onStagePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button, .world-hotspot')) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (editMode) {
      if (selected) {
        const position = pointFromEvent(event);
        const moved = { ...selected, ...position };
        const others = items.filter((item) => item.id !== selected.id);
        if (!isWorldFurniturePositionClear(moved, others) ||
          !isWorldPositionWalkable(characterPosition, [...others, moved])) {
          setMessage('Leave a little room around nearby furniture and your character.');
          return;
        }
        updateItems([...others, moved]);
      } else setMessage('Choose a furniture piece or add one from the inventory.');
      return;
    }
    const next = clampWorldCharacterPosition({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: 100 - ((event.clientY - rect.top) / rect.height) * 100,
    });
    walkTo(next);
    setMessage('A little walk to a quiet spot.');
  };
  const onFurniturePointerMove = (event: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (draggingId !== id || !editMode) return;
    event.preventDefault();
    const point = pointFromEvent(event);
    const current = items.find((item) => item.id === id);
    if (!current) return;
    const moved = { ...current, ...point };
    const others = items.filter((item) => item.id !== id);
    if (!isWorldPositionWalkable(characterPosition, [...others, moved]) ||
      !isWorldFurniturePositionClear(moved, others)) {
      setMessage('Leave a little room around nearby furniture and your character.');
      return;
    }
    const draft = { id, ...point };
    dragPositionRef.current = draft;
    setDragPosition(draft);
  };
  const commitFurnitureDrag = (id: string) => {
    const draft = dragPositionRef.current;
    if (draft?.id === id) updateItems(items.map((item) => item.id === id ? { ...item, ...draft } : item));
    dragPositionRef.current = null;
    setDragPosition(null);
  };
  const cancelFurnitureDrag = () => {
    dragPositionRef.current = null;
    setDragPosition(null);
    setDraggingId(null);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
      const direction: Record<string, Point> = {
        ArrowLeft: { x: -3.2, y: 0 }, ArrowRight: { x: 3.2, y: 0 },
        ArrowUp: { x: 0, y: 2.4 }, ArrowDown: { x: 0, y: -2.4 },
      };
      if (direction[event.key]) {
        event.preventDefault();
        moveCharacter(direction[event.key].x, direction[event.key].y);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moveCharacter]);

  return (
    <section className="world-experience" aria-label="My Little World">
      <header className="world-welcome">
        <div>
          <p className="world-eyebrow">YOUR LIFE, YOUR SPACE</p>
          <h1>{userName ? `Welcome home, ${userName}` : 'Your little world awaits'}</h1>
          <p>{dateLabel} <span aria-hidden="true">·</span> {room.subtitle}</p>
        </div>
        <div className="world-today-meter" aria-label={progress === null ? 'No habits due today' : `${progress}% of today's check-ins`}>
          <span className="world-sunmark" aria-hidden="true">✦</span>
          <span><strong>{progress === null ? 'Easy day' : `${progress}%`}</strong><small>{progress === null ? 'nothing due today' : 'little things today'}</small></span>
        </div>
      </header>

      <div className={`world-main ${editMode ? 'is-arranging' : ''}`}>
        <div
          className={`world-stage ${decor[room.id] ? 'has-wall-decor' : ''}`}
          style={{
            '--world-wall': finish[room.id] ? colorSet.wall : room.wall,
            '--world-floor': finish[room.id] ? colorSet.floor : room.floor,
            '--world-accent': finish[room.id] ? colorSet.accent : room.accent,
            '--world-decor': decor[room.id] ?? room.accent,
            '--room-light': lampOn ? 1 : 0,
          } as React.CSSProperties}
          onPointerDown={onStagePointerDown}
          onPointerUp={() => setDraggingId(null)}
          onPointerCancel={cancelFurnitureDrag}
        >
          <RoomIllustration room={activeRoom} />
          <div className="world-room-light" aria-hidden="true" />
          <div className="world-vignette" aria-hidden="true" />
          {renderedItems.map((item) => {
            const roomFurniture = room.furniture.find((fixture) => fixture.kind === item.kind);
            return (
              <button
                key={item.id}
                type="button"
                className={`world-hotspot ${selectedId === item.id ? 'is-selected' : ''} ${draggingId === item.id ? 'is-dragging' : ''}`}
                style={{ left: `${item.x}%`, top: `${item.y}%`, zIndex: getWorldDepthKey(item.y, item.id), transform: `translate(-50%, -68%) rotate(${item.rotation}deg)` }}
                aria-label={`${roomFurniture?.label ?? item.kind}${editMode ? ', movable furniture' : ', open activity'}`}
                onPointerDown={(event) => {
                  event.stopPropagation();
                  setSelectedId(item.id);
                  if (editMode) {
                    dragPositionRef.current = null;
                    setDragPosition(null);
                    setDraggingId(item.id);
                    event.currentTarget.setPointerCapture(event.pointerId);
                  }
                }}
                onPointerMove={(event) => onFurniturePointerMove(event, item.id)}
                onPointerUp={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                  commitFurnitureDrag(item.id);
                  setDraggingId(null);
                }}
                onClick={(event) => {
                  event.stopPropagation();
                  if (!editMode && roomFurniture?.destination) onNavigate(roomFurniture.destination);
                  else if (!editMode && item.kind === 'lamp') setLight();
                  else if (!editMode) setMessage(roomFurniture?.label ?? 'A cozy little moment.');
                  else setMessage('Drag to arrange. Use the controls to rotate or store it.');
                }}
              >
                <span className="world-furniture-art"><FurnitureSprite kind={item.kind} accent={activeRoom.accent} /></span>
                <span className="world-furniture-name">{roomFurniture?.label ?? INVENTORY.find((value) => value.kind === item.kind)?.label ?? item.kind}</span>
              </button>
            );
          })}
          <div
            className="world-character"
            style={{ left: `${characterPosition.x}%`, top: `${100 - characterPosition.y}%`, zIndex: getWorldDepthKey(100 - characterPosition.y, 'character') }}
            aria-label="Your character"
          >
            <WorldCharacter {...outfit} />
          </div>
          {companionVisible && (
            <button type="button" className="world-pet" style={{ left: `${petPosition.x}%`, top: `${100 - petPosition.y}%`, zIndex: getWorldDepthKey(100 - petPosition.y, 'companion') }} onPointerDown={(event) => event.stopPropagation()} onClick={() => setMessage('Your little companion is happy to see you.')}>
              <WorldPet />
            </button>
          )}
          {message && <div className="world-toast" role="status">{message}</div>}
          <div className="world-stage-caption">
            <button type="button" onClick={() => selectRoom(roomIndex - 1)} aria-label="Previous room"><ChevronLeft /></button>
            <span><strong>{room.name}</strong><small>{room.subtitle}</small></span>
            <button type="button" onClick={() => selectRoom(roomIndex + 1)} aria-label="Next room"><ChevronRight /></button>
          </div>
          <div className="world-stage-instruction" aria-live="polite">
            {editMode ? 'Select or drag furniture to make this room yours' : 'Tap the floor to wander · choose a piece to visit a space'}
          </div>
        </div>

        <aside className="world-dressing-room">
          <div className="world-panel-heading">
            <span className="world-panel-icon"><Sparkles size={17} /></span>
            <div><p>MAKE YOURSELF AT HOME</p><h2>{editMode ? 'Room editor' : 'Little details'}</h2></div>
          </div>

          <button type="button" className={`world-arrange-button ${editMode ? 'active' : ''}`} onClick={() => { setEditMode((editing) => !editing); setSelectedId(null); }}>
            {editMode ? <Check size={17} /> : <Move size={17} />}
            {editMode ? 'Finish arranging' : 'Arrange this room'}
          </button>

          {editMode ? (
            <div className="world-editor-tools">
              <div className="world-editor-section">
                <p className="world-editor-label">Add from your little inventory</p>
                <label className="world-select-label" htmlFor="world-inventory">Furniture</label>
                <select id="world-inventory" value={inventoryKind} onChange={(event) => setInventoryKind(event.target.value as FurnitureKind)}>
                  {INVENTORY.map(({ kind, label }) => <option key={kind} value={kind}>{label}</option>)}
                </select>
                <button type="button" className="world-secondary-action" onClick={addFurniture}><Plus size={16} />Place in room</button>
              </div>
              <div className="world-editor-section">
                <p className="world-editor-label">Selected furniture</p>
                <div className="world-selected-label">{selected ? (INVENTORY.find(({ kind }) => kind === selected.kind)?.label ?? selected.kind) : 'Choose a piece in the room'}</div>
                <div className="world-tool-actions">
                  <button type="button" disabled={!selected} onClick={rotateFurniture} aria-label="Rotate selected furniture"><RotateCw size={17} /><span>Rotate</span></button>
                  <button type="button" disabled={!selected} onClick={removeFurniture} aria-label="Remove selected furniture"><Trash2 size={17} /><span>Store</span></button>
                </div>
              </div>
              <div className="world-editor-section">
                <p className="world-editor-label">Wall, floor & light</p>
                <div className="world-swatches" role="group" aria-label="Room color palette">
                  {Object.entries(palette).map(([name, colors]) => (
                    <button key={name} type="button" onClick={() => patchWorld({ roomFinishes: { ...finish, [room.id]: name as keyof typeof palette } })} aria-label={`${name} room finish`} aria-pressed={finish[room.id] === name} style={{ background: `linear-gradient(145deg, ${colors.wall} 50%, ${colors.floor} 50%)` }} />
                  ))}
                </div>
                <button type="button" className="world-secondary-action" onClick={() => {
                  const next = { ...decor };
                  if (next[room.id]) delete next[room.id];
                  else next[room.id] = room.accent;
                  patchWorld({ roomDecor: next });
                }}>
                  <Sparkles size={15} />{decor[room.id] ? 'Remove wall twinkle' : 'Add wall twinkle'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <details className="world-character-editor">
                <summary><span className="world-character-swatch" aria-hidden="true" />Character &amp; outfit</summary>
                <div className="world-editor-section">
                  <label className="world-select-label" htmlFor="world-hair">Hair</label>
                  <select id="world-hair" value={outfit.hair} onChange={(event) => updateOutfit('hair', event.target.value)}>
                    <option value="waves">Soft waves</option><option value="bun">High bun</option><option value="curls">Curly</option><option value="straight">Straight</option>
                  </select>
                  <label className="world-select-label" htmlFor="world-skin">Skin tone</label>
                  <select id="world-skin" value={outfit.skin} onChange={(event) => updateOutfit('skin', event.target.value)}>
                    <option value="peach">Peach</option><option value="honey">Honey</option><option value="warm">Warm brown</option><option value="deep">Deep brown</option>
                  </select>
                  <label className="world-select-label" htmlFor="world-eyes">Eyes</label>
                  <select id="world-eyes" value={outfit.eyes} onChange={(event) => updateOutfit('eyes', event.target.value)}>
                    <option value="brown">Brown</option><option value="hazel">Hazel</option><option value="green">Green</option><option value="blue">Blue</option>
                  </select>
                  <label className="world-select-label" htmlFor="world-outfit">Outfit</label>
                  <select id="world-outfit" value={outfit.outfit} onChange={(event) => updateOutfit('outfit', event.target.value)}>
                    <option value="lavender">Lavender dress</option><option value="rose">Rose dress</option><option value="sage">Sage kurta</option><option value="saffron">Saffron festive wear</option>
                  </select>
                  <label className="world-select-label" htmlFor="world-shoes">Shoes</label>
                  <select id="world-shoes" value={outfit.shoes} onChange={(event) => updateOutfit('shoes', event.target.value)}>
                    <option value="plum">Plum flats</option><option value="rose">Rose sandals</option><option value="sandal">Sandalwood juttis</option><option value="cream">Cream sneakers</option>
                  </select>
                  <label className="world-select-label" htmlFor="world-accessory">Accessory</label>
                  <select id="world-accessory" value={outfit.accessory} onChange={(event) => updateOutfit('accessory', event.target.value)}>
                    <option value="flower">Hair flowers</option><option value="scarf">Soft dupatta</option><option value="glasses">Round glasses</option><option value="none">No accessory</option>
                  </select>
                </div>
              </details>
              <div className="world-editor-section world-companion-actions">
                <button type="button" className="world-secondary-action" onClick={setCompanion}><span aria-hidden="true">♡</span>{companionVisible ? 'Say goodnight to your cat' : 'Invite your cat to join'}</button>
                <button type="button" className="world-secondary-action" onClick={setLight}><span aria-hidden="true">{lampOn ? '☼' : '☾'}</span>{lampOn ? 'Dim the warm lights' : 'Turn on warm lights'}</button>
              </div>
            </>
          )}

          <div className="world-movement-pad" role="group" aria-label="Walk around the room">
            <button type="button" onClick={() => moveCharacter(0, 3)} aria-label="Walk up"><ArrowUp /></button>
            <button type="button" onClick={() => moveCharacter(-4, 0)} aria-label="Walk left"><ArrowLeft /></button>
            <button type="button" onClick={() => moveCharacter(0, -3)} aria-label="Walk down"><ArrowDown /></button>
            <button type="button" onClick={() => moveCharacter(4, 0)} aria-label="Walk right"><ArrowRight /></button>
          </div>
        </aside>
      </div>

      <nav className="world-room-map" aria-label="Explore the rooms in your world">
        {ILLUSTRATED_ROOMS.map((entry, index) => (
          <button key={entry.id} type="button" className={entry.id === room.id ? 'active' : ''} onClick={() => selectRoom(index)} aria-current={entry.id === room.id ? 'page' : undefined}>
            <span className={`world-room-dot room-${entry.id}`} aria-hidden="true" />
            <span>{entry.name}</span>
            {entry.id === room.id && <span className="world-room-current" aria-hidden="true">You are here</span>}
          </button>
        ))}
      </nav>
    </section>
  );
};
