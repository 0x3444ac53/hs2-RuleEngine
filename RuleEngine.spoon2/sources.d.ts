import type { EventSource } from "./types";
export interface Subscribable {
    start(): unknown;
    stop(): unknown;
}
export declare function fromSubscription<Args extends unknown[], T>(factory: (callback: (...args: Args) => void) => Subscribable, transform: (...args: Args) => Iterable<T>): EventSource<T>;
export declare function fromIterable<T>(factory: () => Iterable<T>): EventSource<T>;
export declare function fromIterable<T, E>(factory: () => Iterable<T>, transform: (value: T) => E): EventSource<E>;
export declare function mergeSources<T>(...sources: EventSource<T>[]): EventSource<T>;
