export { createEngine } from "./engine";
export { process, start } from "./automation";

export type { Engine } from "./engine";

export type {
  Predicate,
  Action,
  Rule,
  EventSource,
  Automation,
  RunningAutomation,
} from "./types";
export { any, all, not } from "./predicates";
export {mergeSources } from "./sources"
