import type {
  WorldCharacterStyle,
  WorldCustomizationState,
  WorldFurnitureKind,
  WorldRoomId,
} from '../types/planner';
import { ILLUSTRATED_ROOMS } from './worldRooms';

export interface WorldPosition {
  x: number;
  y: number;
}

export interface WorldFurniturePosition extends WorldPosition {
  id: string;
  kind: WorldFurnitureKind;
  rotation?: number;
}

export const DEFAULT_WORLD_CHARACTER_STYLE: WorldCharacterStyle = {
  hair: 'waves',
  skin: 'honey',
  outfit: 'lavender',
  accessory: 'flower',
  eyes: 'brown',
  shoes: 'plum',
};

const ROOM_IDS: WorldRoomId[] = ['bedroom', 'kitchen', 'library', 'fitness', 'study', 'garden', 'sanctuary'];
const FURNITURE_KINDS: WorldFurnitureKind[] = [
  'bed', 'plant', 'desk', 'bookshelf', 'altar', 'treadmill', 'island', 'sofa', 'lamp', 'easel',
];
const FINISHES = ['lavender', 'rose', 'sage', 'twilight'] as const;
const DEFAULT_POSITION: WorldPosition = { x: 51, y: 22 };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRoomId(value: unknown): value is WorldRoomId {
  return typeof value === 'string' && ROOM_IDS.includes(value as WorldRoomId);
}

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function defaultFurniture(): WorldCustomizationState['furnitureByRoom'] {
  return Object.fromEntries(ILLUSTRATED_ROOMS.map((room) => [
    room.id,
    room.furniture.map((item, index) => ({
      id: `${room.id}-${item.kind}-${index + 1}`,
      kind: item.kind,
      x: item.x,
      y: item.y,
      rotation: 0,
    })),
  ]));
}

export function createDefaultWorldCustomization(): WorldCustomizationState {
  return {
    schemaVersion: 1,
    legacyMigrated: false,
    selectedRoom: 'bedroom',
    characterStyle: { ...DEFAULT_WORLD_CHARACTER_STYLE },
    companionVisible: true,
    lampOn: true,
    furnitureByRoom: defaultFurniture(),
    characterPositions: Object.fromEntries(ROOM_IDS.map((id) => [id, { ...DEFAULT_POSITION }])),
    roomFinishes: {},
    roomDecor: {},
  };
}

export function normalizeWorldCustomization(value: unknown): WorldCustomizationState {
  const fallback = createDefaultWorldCustomization();
  if (!isRecord(value)) return fallback;

  const sourceStyle = isRecord(value.characterStyle) ? value.characterStyle : {};
  const characterStyle = { ...DEFAULT_WORLD_CHARACTER_STYLE };
  for (const key of Object.keys(characterStyle) as Array<keyof WorldCharacterStyle>) {
    const candidate = sourceStyle[key];
    if (typeof candidate === 'string' && candidate.length <= 40) characterStyle[key] = candidate;
  }

  const sourceFurniture = isRecord(value.furnitureByRoom) ? value.furnitureByRoom : {};
  const seenIds = new Set<string>();
  const furnitureByRoom: WorldCustomizationState['furnitureByRoom'] = {};
  for (const roomId of ROOM_IDS) {
    const candidate = sourceFurniture[roomId];
    if (!Array.isArray(candidate)) {
      furnitureByRoom[roomId] = fallback.furnitureByRoom[roomId];
      continue;
    }
    furnitureByRoom[roomId] = candidate.flatMap((entry, index) => {
      if (!isRecord(entry) || typeof entry.id !== 'string' || entry.id.length === 0 || entry.id.length > 128 ||
        typeof entry.kind !== 'string' || !FURNITURE_KINDS.includes(entry.kind as WorldFurnitureKind) ||
        !Number.isFinite(entry.x) || !Number.isFinite(entry.y) || !Number.isFinite(entry.rotation) ||
        seenIds.has(entry.id)) return [];
      seenIds.add(entry.id);
      return [{
        id: entry.id,
        kind: entry.kind as WorldFurnitureKind,
        ...clampFurniturePosition({ x: entry.x as number, y: entry.y as number }),
        rotation: ((entry.rotation as number) % 360 + 360) % 360,
      }];
    });
    if (!furnitureByRoom[roomId] && indexInRoom(roomId) >= 0) furnitureByRoom[roomId] = [];
  }

  const sourcePositions = isRecord(value.characterPositions) ? value.characterPositions : {};
  const characterPositions: WorldCustomizationState['characterPositions'] = {};
  for (const roomId of ROOM_IDS) {
    const candidate = sourcePositions[roomId];
    characterPositions[roomId] = isRecord(candidate)
      ? clampWorldCharacterPosition({ x: finite(candidate.x, DEFAULT_POSITION.x), y: finite(candidate.y, DEFAULT_POSITION.y) })
      : { ...DEFAULT_POSITION };
  }

  const sourceFinishes = isRecord(value.roomFinishes) ? value.roomFinishes : {};
  const roomFinishes: WorldCustomizationState['roomFinishes'] = {};
  for (const roomId of ROOM_IDS) {
    const candidate = sourceFinishes[roomId];
    if (typeof candidate === 'string' && FINISHES.includes(candidate as typeof FINISHES[number])) {
      roomFinishes[roomId] = candidate as typeof FINISHES[number];
    }
  }

  const sourceDecor = isRecord(value.roomDecor) ? value.roomDecor : {};
  const roomDecor: WorldCustomizationState['roomDecor'] = {};
  for (const roomId of ROOM_IDS) {
    const candidate = sourceDecor[roomId];
    if (typeof candidate === 'string' && candidate.length > 0 && candidate.length <= 40) roomDecor[roomId] = candidate;
  }

  return {
    schemaVersion: 1,
    legacyMigrated: value.legacyMigrated === true,
    selectedRoom: isRoomId(value.selectedRoom) ? value.selectedRoom : 'bedroom',
    characterStyle,
    companionVisible: typeof value.companionVisible === 'boolean' ? value.companionVisible : true,
    lampOn: typeof value.lampOn === 'boolean' ? value.lampOn : true,
    furnitureByRoom,
    characterPositions,
    roomFinishes,
    roomDecor,
  };
}

function indexInRoom(roomId: WorldRoomId): number {
  return ROOM_IDS.indexOf(roomId);
}

export function clampWorldCharacterPosition(position: WorldPosition): WorldPosition {
  return {
    x: Math.max(18, Math.min(82, finite(position.x, DEFAULT_POSITION.x))),
    y: Math.max(10, Math.min(38, finite(position.y, DEFAULT_POSITION.y))),
  };
}

export function moveWorldCharacter(position: WorldPosition, dx: number, dy: number): WorldPosition {
  return clampWorldCharacterPosition({
    x: position.x + dx,
    y: position.y + dy,
  });
}

export function clampFurniturePosition(position: WorldPosition): WorldPosition {
  return {
    x: Math.max(12, Math.min(88, finite(position.x, 50))),
    y: Math.max(42, Math.min(78, finite(position.y, 65))),
  };
}

export function getPetPosition(character: WorldPosition): WorldPosition {
  return {
    x: Math.max(12, Math.min(88, character.x + 8)),
    y: Math.max(8, Math.min(38, character.y - 4)),
  };
}

const GRID_STEP = 2;
const WALK_BOUNDS = { minX: 18, maxX: 82, minY: 10, maxY: 38 };
const FOOTPRINT: Record<WorldFurnitureKind, WorldPosition> = {
  bed: { x: 7, y: 4 },
  plant: { x: 3, y: 2 },
  desk: { x: 6, y: 3 },
  bookshelf: { x: 5, y: 3 },
  altar: { x: 5, y: 3 },
  treadmill: { x: 6, y: 3 },
  island: { x: 7, y: 4 },
  sofa: { x: 7, y: 4 },
  lamp: { x: 2.5, y: 2 },
  easel: { x: 3, y: 2.5 },
};

function rotatedFootprint(item: WorldFurniturePosition): WorldPosition {
  const base = FOOTPRINT[item.kind];
  const angle = ((item.rotation ?? 0) % 180) * Math.PI / 180;
  return {
    x: Math.abs(Math.cos(angle)) * base.x + Math.abs(Math.sin(angle)) * base.y,
    y: Math.abs(Math.sin(angle)) * base.x + Math.abs(Math.cos(angle)) * base.y,
  };
}

function isWalkable(position: WorldPosition, furniture: WorldFurniturePosition[]): boolean {
  if (position.x < WALK_BOUNDS.minX || position.x > WALK_BOUNDS.maxX ||
    position.y < WALK_BOUNDS.minY || position.y > WALK_BOUNDS.maxY) return false;
  return furniture.every((item) => {
    const footprint = rotatedFootprint(item);
    const centerY = 100 - item.y;
    return Math.abs(position.x - item.x) > footprint.x || Math.abs(position.y - centerY) > footprint.y;
  });
}

export function isWorldFurniturePositionClear(
  candidate: WorldFurniturePosition,
  furniture: WorldFurniturePosition[],
): boolean {
  const candidateFootprint = rotatedFootprint(candidate);
  return furniture.filter((item) => item.id !== candidate.id).every((item) => {
    const footprint = rotatedFootprint(item);
    return Math.abs(candidate.x - item.x) > candidateFootprint.x + footprint.x ||
      Math.abs(candidate.y - item.y) > candidateFootprint.y + footprint.y;
  });
}

export function isWorldPositionWalkable(position: WorldPosition, furniture: WorldFurniturePosition[]): boolean {
  return isWalkable(position, furniture);
}

function gridPosition(position: WorldPosition): WorldPosition {
  return {
    x: WALK_BOUNDS.minX + Math.round((position.x - WALK_BOUNDS.minX) / GRID_STEP) * GRID_STEP,
    y: WALK_BOUNDS.minY + Math.round((position.y - WALK_BOUNDS.minY) / GRID_STEP) * GRID_STEP,
  };
}

function pointKey(position: WorldPosition): string {
  return `${position.x},${position.y}`;
}

function pathHeuristic(a: WorldPosition, b: WorldPosition): number {
  const dx = Math.abs(a.x - b.x) / GRID_STEP;
  const dy = Math.abs(a.y - b.y) / GRID_STEP;
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

export function findWorldPath(
  start: WorldPosition,
  goal: WorldPosition,
  furniture: WorldFurniturePosition[],
): WorldPosition[] | null {
  const from = gridPosition(clampWorldCharacterPosition(start));
  const to = gridPosition(clampWorldCharacterPosition(goal));
  if (!isWalkable(from, furniture) || !isWalkable(to, furniture)) return null;

  const open = [from];
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[pointKey(from), 0]]);
  const fScore = new Map<string, number>([[pointKey(from), pathHeuristic(from, to)]]);
  const closed = new Set<string>();
  const directions = [
    { x: 0, y: -GRID_STEP }, { x: -GRID_STEP, y: 0 }, { x: GRID_STEP, y: 0 }, { x: 0, y: GRID_STEP },
    { x: -GRID_STEP, y: -GRID_STEP }, { x: GRID_STEP, y: -GRID_STEP },
    { x: -GRID_STEP, y: GRID_STEP }, { x: GRID_STEP, y: GRID_STEP },
  ];

  while (open.length > 0) {
    open.sort((a, b) =>
      (fScore.get(pointKey(a)) ?? Infinity) - (fScore.get(pointKey(b)) ?? Infinity) ||
      a.y - b.y || a.x - b.x,
    );
    const current = open.shift()!;
    const currentKey = pointKey(current);
    if (currentKey === pointKey(to)) {
      const path = [current];
      let key = currentKey;
      while (cameFrom.has(key)) {
        key = cameFrom.get(key)!;
        const [x, y] = key.split(',').map(Number);
        path.push({ x, y });
      }
      return path.reverse();
    }
    closed.add(currentKey);

    for (const direction of directions) {
      const next = { x: current.x + direction.x, y: current.y + direction.y };
      const nextKey = pointKey(next);
      if (closed.has(nextKey) || !isWalkable(next, furniture)) continue;
      const diagonal = direction.x !== 0 && direction.y !== 0;
      if (diagonal &&
        (!isWalkable({ x: current.x + direction.x, y: current.y }, furniture) ||
          !isWalkable({ x: current.x, y: current.y + direction.y }, furniture))) continue;
      const tentative = (gScore.get(currentKey) ?? Infinity) + (diagonal ? Math.SQRT2 : 1);
      if (tentative >= (gScore.get(nextKey) ?? Infinity)) continue;
      cameFrom.set(nextKey, currentKey);
      gScore.set(nextKey, tentative);
      fScore.set(nextKey, tentative + pathHeuristic(next, to));
      if (!open.some((point) => pointKey(point) === nextKey)) open.push(next);
    }
  }
  return null;
}

export function getWorldDepthKey(topPercent: number, stableId: string): number {
  let tieBreaker = 0;
  for (let index = 0; index < stableId.length; index += 1) {
    tieBreaker = (tieBreaker * 31 + stableId.charCodeAt(index)) % 997;
  }
  return Math.round(topPercent * 1000) * 1000 + tieBreaker;
}
