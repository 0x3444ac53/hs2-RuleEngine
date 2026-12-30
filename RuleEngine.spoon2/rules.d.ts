import type { Predicate, Action, Rule, TypeGuard } from "./types";
export declare function rule<T, A, N extends T>(predicate: TypeGuard<T, N>, action: Action<N, A>): Rule<T, A>;
export declare function rule<T, A>(predicate: Predicate<T>, action: Action<T, A>): Rule<T, A>;
export declare function evaluate<T, A>(value: T, rules: readonly Rule<T, A>[]): Promise<A | undefined>;
