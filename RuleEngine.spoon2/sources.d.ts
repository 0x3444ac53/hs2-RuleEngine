import type { EventSource } from "./types";
export declare function mergeSources<T>(...sources: EventSource<T>[]): EventSource<T>;
