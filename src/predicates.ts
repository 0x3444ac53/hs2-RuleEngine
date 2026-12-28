import type { Predicate } from "./types";

export function all<T>(
  ...predicates: Predicate<T>[]
): Predicate<T> {
  return (value) => predicates.every(pred => pred(value))
}

export function any<T>(
  ...predicates: Predicate<T>[]
): Predicate<T> {
  return (value) => predicates.some(pred => pred(value))
}
export function not<T>(
  predicate: Predicate<T>
): Predicate<T> {
  return (value) => !predicate(value)
}

