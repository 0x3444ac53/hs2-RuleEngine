export type Predicate<T> = (value: T) => boolean;
export type Action<T, A> = (value: T) => A;
export type Rule<T, A> = {
    predicate: Predicate<T>;
    action: Action<T, A>;
};
export declare function evaluate<T, A>(value: T, rules: readonly Rule<T, A>[]): A | undefined;
export declare function all<T>(...predicates: Predicate<T>[]): Predicate<T>;
export declare function any<T>(...predicates: Predicate<T>[]): Predicate<T>;
export declare function not<T>(predicate: Predicate<T>): Predicate<T>;
