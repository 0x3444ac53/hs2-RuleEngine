import type { Action } from "./rules";

export type Effect<T> = () => T;

export type EffectfulAction<T, A> =
    Action<T, Effect<A>>;

// Effect composition

export function flatMap<A, B>(
    effect: Effect<A>,
    next: EffectfulAction<A, B>
): Effect<B> {
    return () => next(effect())();
}

// Action composition

export function then<A, B, C>(
    first: EffectfulAction<A, B>,
    second: EffectfulAction<B, C>
): EffectfulAction<A, C> {
    return value => flatMap(first(value), second);
}

export function sequence<T>(
    ...actions: EffectfulAction<T, T>[]
): EffectfulAction<T, T> {
    return value =>
        actions.reduce(
            (effect, action) => flatMap(effect, action),
            () => value
        );
}
