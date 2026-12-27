// Types

export type Predicate<T> = (value: T) => boolean;

export type Action<T, A> = (value: T) => A;

export type Rule<T, A> = {
    predicate: Predicate<T>;
    action: Action<T, A>;
};

// eval
export function evaluate<T, A>(
    value: T,
    rules: readonly Rule<T, A>[]
): A | undefined {
    return rules
        .find(rule => rule.predicate(value))
        ?.action(value);
}

// comp

export function all<T>(
    ...predicates: Predicate<T>[]
): Predicate<T> {
    return value => predicates.every(p => p(value));
}

export function any<T>(
    ...predicates: Predicate<T>[]
): Predicate<T> {
    return value => predicates.some(p => p(value));
}

export function not<T>(
    predicate: Predicate<T>
): Predicate<T> {
    return value => !predicate(value);
}
