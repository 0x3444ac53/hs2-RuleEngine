# RuleEngine

A lightweight, declarative, event-driven automation engine written in TypeScript, also available as a Hammerspoon 2 Spoon.

RuleEngine separates the description of an automation from its execution. Rather than manually coordinating event subscriptions, filtering, rule evaluation, and lifecycle management, you describe what should happen and let the engine manage how it happens.

## Features

- Declarative automation definitions
- Composable event sources
- Composable predicates
- First-match rule evaluation
- Synchronous and asynchronous actions
- Automation lifecycle management
- Independent engine instances
- TypeScript support
- No external runtime dependencies

## Installation

### JavaScript / TypeScript

RuleEngine is a standalone library with no runtime dependencies. Hammerspoon is not required.

Install directly from GitHub using npm:

```sh
npm install github:0x3444ac53/hs2-RuleEngine
```

To install a specific release, append its version tag:

```sh
npm install github:0x3444ac53/hs2-RuleEngine#v1.0.1
```

#### JavaScript (CommonJS)

```javascript
const {
  createEngine,
  mergeSources,
  all,
  any,
  not,
} = require("ruleengine");
```

#### JavaScript (ES Modules) / TypeScript

```typescript
import {
  createEngine,
  mergeSources,
  all,
  any,
  not,
} from "ruleengine";
```

RuleEngine includes TypeScript declarations out of the box. No additional type packages are required.

```typescript
import type {
  Engine,
  Automation,
  RunningAutomation,
  EventSource,
  Predicate,
  Action,
  Rule,
} from "ruleengine";
```

### Hammerspoon 2
Load RuleEngine using Hammerspoon's Spoon manager:

```typescript
hs.spoons.use("RuleEngine", {
  source: "0x3444ac53/hs2-RuleEngine",
  fn: () => {
    const { createEngine } = hs.spoons.RuleEngine;

    const engine = createEngine();
  },
});
```

## Quick Start

An automation consists of a name, an event source, an optional filter, and an ordered collection of rules.

The examples below use standard TypeScript imports. In Hammerspoon, obtain runtime functions from `hs.spoons.RuleEngine` after loading the Spoon instead.

```typescript
import { createEngine } from "ruleengine";

const engine = createEngine();

engine.register<number, void>({
  name: "example",

  source: (emit) => {
    [1, 2, 3, 4, 5, 6].forEach(emit);
    return () => {};
  },

  filter: (value) => value > 2,

  rules: [
    {
      predicate: (value) => value % 2 === 0,
      action: (value) => console.log(`${value} is even`),
    },
    {
      predicate: () => true,
      action: (value) => console.log(`${value} is odd`),
    },
  ],
});

engine.startAll();
```

Output:

```text
3 is odd
4 is even
5 is odd
6 is even
```

Each emitted value is passed through the automation's filter. If accepted, its rules are evaluated in order, and the action associated with the first matching predicate is executed.

## Core Concepts

### Predicates

A predicate determines whether a value satisfies a condition.

```typescript
type Predicate<T> = (value: T) => boolean;
```

Predicates can be composed using the provided combinators:

```typescript
import { all, any, not } from "ruleengine";

const positive = (value: number) => value > 0;
const even = (value: number) => value % 2 === 0;

const positiveEven = all(positive, even);
const positiveOrEven = any(positive, even);
const odd = not(even);
```

| Combinator | Behaviour |
|---|---|
| `all(...predicates)` | Accepts values satisfying every predicate |
| `any(...predicates)` | Accepts values satisfying at least one predicate |
| `not(predicate)` | Negates a predicate |

Both `all` and `any` support short-circuit evaluation.

### Actions

An action performs an operation on a value and may return its result synchronously or asynchronously.

```typescript
type Action<T, A> = (value: T) => A | Promise<A>;
```

For example:

```typescript
const double = (value: number) => value * 2;

const log = (value: string) => console.log(value);
```

Actions are invoked only when their associated rules match.

### Rules

A rule associates a predicate with an action.

```typescript
type Rule<T, A> = {
  predicate: Predicate<T>;
  action: Action<T, A>;
};
```

Rules are evaluated in declaration order. Only the first matching rule is executed.

A predicate that always returns `true` can be used as a fallback rule.

### Event Sources

An event source describes how values are produced and how the associated subscription is cleaned up.

```typescript
type EventSource<T> = (
  emit: (value: T) => void
) => () => void;
```

An event source may emit values immediately, continuously, or in response to external events.

For example, a one-time source:

```typescript
import type { EventSource } from "ruleengine";

function fromArray<T>(values: readonly T[]): EventSource<T> {
  return (emit) => {
    values.forEach(emit);
    return () => {};
  };
}
```

Persistent event sources return a cleanup function that unsubscribes from the underlying resource.

Event sources should remain inactive until subscribed to.

### Source Composition

Multiple event sources can be combined into a single source using `mergeSources`.

```typescript
import { mergeSources } from "ruleengine";

const source = mergeSources(
  fromArray([1, 2]),
  fromArray([3, 4]),
);
```

All underlying sources emit into the same automation. Stopping the merged source invokes the cleanup functions of its constituent sources.

Merged sources are themselves event sources and can be composed recursively.

### Automations

An automation combines an event source, an optional filter, and a collection of rules.

```typescript
type Automation<T, A> = {
  name: string;
  source: EventSource<T>;
  filter?: Predicate<T>;
  rules: readonly Rule<T, A>[];
};
```

Conceptually, values flow through an automation as follows:

```text
Event Source
     |
     v
   Filter
     |
     v
Rule Evaluation
     |
     v
   Action
```

If no filter is supplied, every emitted value is accepted.

If no rule matches, no action is executed.

## Engine Lifecycle

The engine manages registered automations and their active subscriptions.

```typescript
import { createEngine } from "ruleengine";

const engine = createEngine();

engine.register(automation);

engine.start("example");
engine.stop("example");

engine.startAll();
engine.stopAll();

engine.unregister("example");
```

| Method | Description |
|---|---|
| `register(automation)` | Registers an automation without starting it |
| `unregister(name)` | Stops and removes an automation |
| `start(name)` | Starts a registered automation |
| `stop(name)` | Stops a running automation |
| `startAll()` | Starts all registered automations |
| `stopAll()` | Stops all running automations |
| `list()` | Returns registered automations and their running state |

Automation names must be unique within an engine.

Starting an already running automation or stopping an inactive automation is a no-op. Starting an unknown automation throws an error.

Each engine maintains an independent registry and can manage automations with different input and output types.

### Inspection

```typescript
engine.list();
```

```typescript
[
  { name: "downloads", running: true },
  { name: "books", running: false },
]
```

Inspection returns a snapshot of the engine's lifecycle state without exposing its internal registry.

## Standalone Automations

An engine is not required to evaluate or run an individual automation.

### Manual Evaluation

Use `process` to evaluate an automation against a single value without subscribing to its event source.

```typescript
import { process } from "ruleengine";

const result = await process(automation, value);
```

The returned Promise resolves to the result of the matching action, or `undefined` if the value is rejected or no rule matches.

### Standalone Subscription

Use `start` to subscribe to an automation directly.

```typescript
import { start } from "ruleengine";

const running = start(automation);

// Later:
running.stop();
```

This is useful when a full automation registry is unnecessary.

## Hammerspoon Integration

Hammerspoon-specific event sources, predicates, and actions can be defined independently of RuleEngine.

For example, a filesystem event source:

```typescript
function watchDirectory(
  directory: string,
): EventSource<string> {
  return (emit) => {
    const root = hs.fs.pathToAbsolute(directory);

    if (root === null)
      throw new Error(`Cannot resolve ${directory}`);

    const watcher = hs.fs
      .createPathWatcher(root)
      .setCallback((paths, flags) => {
        paths.forEach((path, i) => {
          if (
            ["itemCreated", "itemRenamed"].some(
              (flag) => flags[i].includes(flag),
            ) &&
            !flags[i].includes("ownEvent")
          ) {
            emit(path);
          }
        });
      })
      .start();

    return () => watcher.stop();
  };
}
```

Using application-defined filesystem helpers, a Downloads organiser can then be expressed declaratively:

```typescript
engine.register({
  name: "downloads",

  source: mergeSources(
    scanDirectory("~/Downloads"),
    watchDirectory("~/Downloads"),
  ),

  filter: eligible("~/Downloads"),

  rules: [
    {
      predicate: hasExtension("png", "jpg", "webp"),
      action: move("~/Downloads/Images"),
    },
    {
      predicate: hasExtension("pdf", "docx", "txt"),
      action: move("~/Downloads/Documents"),
    },
    {
      predicate: hasExtension("zip", "tar", "gz"),
      action: move("~/Downloads/Archives"),
    },
  ],
});

engine.start("downloads");
```

RuleEngine does not need to understand files, directories, filesystem watchers, or Hammerspoon APIs. It only manages the automation's lifecycle and evaluates the supplied rules.

The filesystem helpers in this example are application-defined and are not part of RuleEngine's public API.

### Real-world Example

RuleEngine is used in my personal Hammerspoon configuration to manage several everyday automations, including:

- Automatically organising downloaded files by extension.
- Processing existing files on startup alongside continuous filesystem monitoring.
- Extracting WeeChat book search results and presenting them in an interactive chooser.
- Automatically moving downloaded EPUBs into Proton Drive.

My [Hammerspoon configuration](https://github.com/0x3444ac53/hammerspoon2-config) provides a more complete example of defining custom event sources, composing predicates, and managing synchronous and asynchronous automations within a single engine.

## Execution Semantics

RuleEngine intentionally provides a small set of execution semantics:

- Event sources are subscribed to when an automation starts.
- Filters are evaluated before rules.
- Rules are evaluated in declaration order.
- Only the first matching action is executed.
- Actions may be synchronous or asynchronous.
- Separate events are processed independently.
- Errors during subscribed event processing are logged to the console.
- Errors during manual processing propagate to the caller.
- Stopping an automation invokes its source cleanup function.
- Stopping an automation does not cancel actions already in progress.

RuleEngine does not currently provide event queues, deduplication, retries, or configurable execution policies. The host runtime and event sources are responsible for keeping the application alive. If a source cleanup throws, subsequent cleanups may not run.

## Development

Clone the repository and install its development dependencies:

```sh
git clone https://github.com/0x3444ac53/hs2-RuleEngine.git
cd hs2-RuleEngine
npm install
```

Build both distributions:

```sh
npm run build
```

Run the test suite:

```sh
npm test
```

Type-check without generating output:

```sh
npm run check
```

The build produces two distributions from the same source tree:

- `dist/`: standalone JavaScript and TypeScript declarations for npm installations.
- `RuleEngine.spoon2/`: compiled Spoon, Hammerspoon-specific declarations, and Spoon metadata.

To build either distribution independently:

```sh
npm run build:core
npm run build:spoon
```

The npm `prepare` script builds the standalone distribution when installing directly from GitHub.

### Project Structure

```text
src/
├── automation.ts
├── engine.ts
├── init.ts
├── predicates.ts
├── sources.ts
└── types.ts

tests/
├── automation.test.cjs
├── engine.test.cjs
├── predicates.test.cjs
└── sources.test.cjs

dist/                 # Standalone build
RuleEngine.spoon2/    # Hammerspoon build
scripts/
└── register-types.cjs
```

## Design Philosophy

RuleEngine is built around a small collection of composable primitives.

Event sources describe where values come from. Predicates describe which values are relevant. Actions describe what should happen. Automations bring these components together, and the engine manages their execution.

The objective is to keep automation definitions declarative while leaving domain-specific behaviour in ordinary TypeScript functions.

## License

MIT
