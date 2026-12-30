export { createEngine } from "./engine";
export { process, start } from "./automation";

export type { Engine } from "./engine";

export type {
  Predicate,
  Action,
  Rule,
  EventSource,
  Automation,
  Transform,
  RuleResult,
  TypeGuard
} from "./types";

export { any, all, not, contramap } from "./predicates";
export { rule, evaluate } from "./rules";
export { mergeSources, fromIterable, fromSubscription } from "./sources";
