import type { Action } from "./rules";
export type Effect<T> = () => T;
export type EffectfulAction<T, A> = Action<T, Effect<A>>;
export declare function flatMap<A, B>(effect: Effect<A>, next: EffectfulAction<A, B>): Effect<B>;
export declare function then<A, B, C>(first: EffectfulAction<A, B>, second: EffectfulAction<B, C>): EffectfulAction<A, C>;
export declare function sequence<T>(...actions: EffectfulAction<T, T>[]): EffectfulAction<T, T>;
