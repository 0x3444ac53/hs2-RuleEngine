import type { Predicate, Action, Rule, TypeGuard } from "./types";

export function rule<T, A, N extends T>(
  predicate: TypeGuard<T, N>,
  action: Action<N, A>,
): Rule<T, A>;

export function rule<T, A>(
  predicate: Predicate<T>,
  action: Action<T, A>,
): Rule<T, A>;

export function rule<T, A, N extends T>(
  predicate: Predicate<T> | TypeGuard<T, N>,
  action: Action<N, A>,
): Rule<T, A> {
  return async (value: T) =>
    predicate(value)
      ? { matched: true, value: await action(value as N) }
      : { matched: false };
}
export async function evaluate<T, A>(
  value: T,
  rules: readonly Rule<T, A>[],
): Promise<A | undefined> {
  for (const candidate of rules) {
    const result = await candidate(value);
    if (result.matched) return result.value;
  }
  return undefined
}
