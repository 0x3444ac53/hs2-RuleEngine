import type { EventSource } from "./types";
export interface Subscribable<Args extends unknown[]> {
    setCallback(callback: (...args: Args) => void): unknown;
    start(): unknown;
    stop(): unknown;
}
export declare function fromSubscription<Args extends unknown[], T>(factory: () => Subscribable<Args>, transform: (...args: Args) => Iterable<T>): EventSource<T>;
export declare function fromIterable<T>(factory: () => Iterable<T>): EventSource<T>;
export declare function fromIterable<T, E>(factory: () => Iterable<T>, transform: (value: T) => E): EventSource<E>;
export declare function mergeSources<T>(...sources: EventSource<T>[]): EventSource<T>;
