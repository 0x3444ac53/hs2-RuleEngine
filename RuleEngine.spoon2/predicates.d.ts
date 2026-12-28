import type { Predicate } from "./types";
export declare function all<T>(...predicates: Predicate<T>[]): Predicate<T>;
export declare function any<T>(...predicates: Predicate<T>[]): Predicate<T>;
export declare function not<T>(predicate: Predicate<T>): Predicate<T>;
