import type { EventSource } from "./types";

export interface Subscribable<Args extends unknown[]> {
  setCallback(callback: (...args: Args) => void): unknown;
  start(): unknown;
  stop(): unknown;
}

export function fromSubscription<Args extends unknown[], T>(
  factory: () => Subscribable<Args>,
  transform: (...args: Args) => Iterable<T>,
): EventSource<T> {
  return (emit) => {
    const subscription = factory();
    subscription.setCallback((...args) => {
      for (const event of transform(...args)) {
        emit(event);
      }
    });

    subscription.start();

    return () => {
      subscription.stop();
    };
  };
}
export function fromIterable<T>(
  factory: () => Iterable<T>,
): EventSource<T>;

export function fromIterable<T, E>(
  factory: () => Iterable<T>,
  transform: (value: T) => E,
): EventSource<E>;

  export function fromIterable<T, E = T>(
  factory: () => Iterable<T>,
  transform?: (value: T) => E,
): EventSource<T | E> {
  return (emit) => {
    for (const item of factory()) {
      emit(transform ? transform(item) : item);
    }
    return undefined;
  };
}


export function mergeSources<T>(...sources: EventSource<T>[]): EventSource<T> {
  return (emit) => {
    const cleanups: (() => void)[] = [];
    try {
      for (const source of sources) {
        const cleanup = source(emit)
        if (cleanup) cleanups.push(cleanup);
      }
    } catch (error) {
      cleanups.forEach((cleanup) => cleanup());
      throw error;
    }

    return cleanups.length === 0
      ? undefined
      : () => cleanups.forEach((cleanup) => cleanup());
  };
}

