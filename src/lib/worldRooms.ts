import type { NavView, WorldFurnitureKind, WorldRoomId } from '../types/planner';

export interface IllustratedRoom {
  id: WorldRoomId;
  name: string;
  subtitle: string;
  destination: NavView;
  wall: string;
  floor: string;
  accent: string;
  sky: string;
  furniture: Array<{ kind: WorldFurnitureKind; label: string; x: number; y: number; destination?: NavView }>;
}

export const ILLUSTRATED_ROOMS: IllustratedRoom[] = [
  {
    id: 'bedroom', name: 'Bedroom', subtitle: 'A softer landing for the day', destination: 'wellness',
    wall: '#f6dce7', floor: '#cda6ab', accent: '#bb7595', sky: '#b6c8de',
    furniture: [
      { kind: 'bed', label: 'Make a little room to rest', x: 27, y: 66, destination: 'wellness' },
      { kind: 'lamp', label: 'Turn on the bedside light', x: 70, y: 66 },
      { kind: 'plant', label: 'Tend the bedroom plant', x: 82, y: 71, destination: 'habits' },
    ],
  },
  {
    id: 'kitchen', name: 'Kitchen', subtitle: 'A little nourishment, made with care', destination: 'nutrition',
    wall: '#f5e0dc', floor: '#c6a889', accent: '#ac786a', sky: '#c9d9e8',
    furniture: [
      { kind: 'island', label: 'Visit your kitchen counter', x: 51, y: 66, destination: 'nutrition' },
      { kind: 'plant', label: 'Tend the kitchen herbs', x: 80, y: 64, destination: 'nutrition' },
      { kind: 'lamp', label: 'Warm the kitchen light', x: 28, y: 65 },
    ],
  },
  {
    id: 'library', name: 'Library', subtitle: 'Just one more chapter', destination: 'chapters',
    wall: '#f0d6dd', floor: '#b89898', accent: '#956475', sky: '#bbc8d8',
    furniture: [
      { kind: 'bookshelf', label: 'Choose a book', x: 30, y: 65, destination: 'growth' },
      { kind: 'sofa', label: 'Settle in with a chapter', x: 69, y: 67, destination: 'chapters' },
      { kind: 'lamp', label: 'Light the reading nook', x: 83, y: 65 },
    ],
  },
  {
    id: 'fitness', name: 'Fitness Studio', subtitle: 'Move in your own way', destination: 'fitness',
    wall: '#f4d9e4', floor: '#c6a6b2', accent: '#a96985', sky: '#b8cce1',
    furniture: [
      { kind: 'treadmill', label: 'Start a gentle movement session', x: 54, y: 65, destination: 'fitness' },
      { kind: 'plant', label: 'Visit the studio plant', x: 80, y: 65, destination: 'habits' },
      { kind: 'sofa', label: 'Take a mindful pause', x: 23, y: 66, destination: 'wellness' },
    ],
  },
  {
    id: 'study', name: 'Study', subtitle: 'One thing at a time', destination: 'focus',
    wall: '#efdae4', floor: '#b7a99f', accent: '#a56b85', sky: '#b9c9dd',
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
    wall: '#f3dfd4', floor: '#c9ae83', accent: '#987243', sky: '#b7c8df',
    furniture: [
      { kind: 'altar', label: 'Spend a moment in devotion', x: 50, y: 65, destination: 'sanctuary' },
      { kind: 'plant', label: 'Care for the lotus', x: 27, y: 68 },
      { kind: 'lamp', label: 'Light a gentle diya', x: 75, y: 64 },
    ],
  },
];
