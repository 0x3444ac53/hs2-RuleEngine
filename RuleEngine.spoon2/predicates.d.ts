import type { Predicate } from "./types";
export declare function all<T>(...predicates: Predicate<T>[]): Predicate<T>;
export declare function any<T>(...predicates: Predicate<T>[]): Predicate<T>;
export declare function not<T>(predicate: Predicate<T>): Predicate<T>;
export declare function contramap<A, B, R>(transform: (value: A) => B, fn: (value: B) => R): (value: A) => R;
