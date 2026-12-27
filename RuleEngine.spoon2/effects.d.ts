import type { Action } from "./rules";
export type Effect<T> = () => T | Promise<T>;
export type AsyncEffect<T> = () => Promise<T>;
export type EffectfulAction<T, A> = Action<T, Effect<A>>;
export type AsyncEffectfulAction<T, A> = Action<T, AsyncEffect<A>>;
export declare function flatMap<A, B>(effect: Effect<A>, next: EffectfulAction<A, B>): AsyncEffect<B>;
export declare function then<A, B, C>(first: EffectfulAction<A, B>, second: EffectfulAction<B, C>): AsyncEffectfulAction<A, C>;
export declare function sequence<T>(...actions: EffectfulAction<T, T>[]): AsyncEffectfulAction<T, T>;
