import type { EventSource } from "./types";

export function mergeSources<T>(...sources: EventSource<T>[]): EventSource<T> {
  return (emit) => {
    const cleanups: (() => void)[] = [];
    try {
      for (const source of sources) {
        cleanups.push(source(emit));
      }
    } catch (error) {
      cleanups.forEach((cleanup) => cleanup());
      throw error;
    }

    return () => cleanups.forEach((cleanup) => cleanup());
  };
}

