export interface WorldPosition {
  x: number;
  y: number;
}

export function clampWorldCharacterPosition(position: WorldPosition): WorldPosition {
  return {
    x: Math.max(18, Math.min(82, position.x)),
    y: Math.max(10, Math.min(38, position.y)),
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
    x: Math.max(12, Math.min(88, position.x)),
    y: Math.max(42, Math.min(78, position.y)),
  };
}

export function getPetPosition(character: WorldPosition): WorldPosition {
  return {
    x: Math.max(12, Math.min(88, character.x + 8)),
    y: Math.max(8, character.y - 4),
  };
}
