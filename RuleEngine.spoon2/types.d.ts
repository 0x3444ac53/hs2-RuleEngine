export type Predicate<T> = (value: T) => boolean;
export type Action<T, A> = (value: T) => A | Promise<A>;
export type Transform<E, T> = (event: E) => T | Promise<T>;
export type Rule<T, A> = {
    predicate: Predicate<T>;
    action: Action<T, A>;
};
export type EventSource<T> = (emit: (value: T) => void) => (() => void) | undefined;
export type Automation<T, A, E = T> = {
    name: string;
    source: EventSource<E>;
    filter: Predicate<E>;
    rules: readonly Rule<T, A>[];
} & ([
    E
] extends [T] ? {
    transform?: Transform<E, T>;
} : {
    transform: Transform<E, T>;
});
