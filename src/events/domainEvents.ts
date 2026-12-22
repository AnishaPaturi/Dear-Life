// Typed Internal Domain-Event Bus for Dear, Life
// Coordinates dashboard updates, habit automation, goal progress, achievements,
// analytics, and native widget snapshots without recursive loops.

export type DomainEventType =
  | 'food.logged'
  | 'food.updated'
  | 'food.deleted'
  | 'hydration.logged'
  | 'sleep.completed'
  | 'workout.completed'
  | 'fasting.completed'
  | 'focus.completed'
  | 'habit.completed'
  | 'task.completed'
  | 'finance.transaction.created'
  | 'reading.session.completed'
  | 'audiobook.session.completed'
  | 'goal.updated';

export interface DomainEvent<T = Record<string, unknown>> {
  id: string;
  type: DomainEventType;
  timestamp: string;
  payload: T;
  source: string;
}

type Listener = (event: DomainEvent) => void;

class DomainEventBus {
  private listeners = new Map<DomainEventType | '*', Set<Listener>>();
  private activeDispatchDepth = 0;
  private readonly maxDepth = 5;

  subscribe(type: DomainEventType | '*', listener: Listener): () => void {
    const set = this.listeners.get(type) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(type, set);
    return () => {
      set.delete(listener);
    };
  }

  emit<T extends Record<string, unknown> = Record<string, unknown>>(type: DomainEventType, payload: T, source = 'app'): void {
    if (this.activeDispatchDepth >= this.maxDepth) {
      console.warn(`[DomainEventBus] Max dispatch depth reached for ${type}; preventing loop.`);
      return;
    }

    const event: DomainEvent<T> = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      type,
      timestamp: new Date().toISOString(),
      payload,
      source,
    };

    this.activeDispatchDepth += 1;
    try {
      this.listeners.get(type)?.forEach((fn) => fn(event));
      this.listeners.get('*')?.forEach((fn) => fn(event));
    } finally {
      this.activeDispatchDepth -= 1;
    }
  }
}

export const domainEvents = new DomainEventBus();
