# RuleEngine

A lightweight, declarative, event-driven automation engine written in TypeScript.

RuleEngine combines composable event sources, predicates, and actions into declarative automations. It supports finite and persistent event sources, synchronous and asynchronous actions, and independent engine instances, with no external runtime dependencies.

RuleEngine is also available as a [Hammerspoon 2 Spoon](RuleEngine.spoon2/README.md).

## Installation

Install directly from GitHub:

```sh
npm install github:0x3444ac53/hs2-RuleEngine
```

To install a specific release:

```sh
npm install github:0x3444ac53/hs2-RuleEngine#v1.0.2
```

TypeScript declarations are included. Both ES module imports and CommonJS `require` are supported.

## Quick Start

```typescript
import { createEngine, fromIterable, all } from "ruleengine";

const engine = createEngine();
const positive = (n: number) => n > 0;
const even = (n: number) => n % 2 === 0;

engine.register({
  name: "numbers",
  source: fromIterable(() => [-2, 1, 2, 3, 4]),
  filter: positive,
  rules: [
    {
      predicate: all(positive, even),
      action: (n) => console.log(`${n} is positive and even`),
    },
    {
      predicate: () => true,
      action: (n) => console.log(`${n} is odd`),
    },
  ],
});

engine.startAll();
```

An automation filters incoming events, optionally transforms them, and executes the action associated with the first matching rule. Finite sources emit their values and finish; persistent sources remain active until stopped.

## Building Blocks

| Function | Purpose |
|---|---|
| `createEngine` | Register, start, stop, and inspect automations |
| `fromIterable` | Create a finite source from an iterable factory |
| `fromSubscription` | Adapt a callback-based subscription |
| `mergeSources` | Combine sources emitting compatible values |
| `all`, `any`, `not` | Compose predicates |
| `contramap` | Adapt the input of a function |
| `process`, `start` | Evaluate or start an automation without an engine |

## Examples

See my [Hammerspoon configuration](https://github.com/0x3444ac53/hammerspoon2-config) for more complex examples, including a Downloads organiser that combines an initial directory scan with continuous filesystem monitoring, and asynchronous book-processing automations.

For Spoon installation and usage, see the [Hammerspoon 2 README](RuleEngine.spoon2/README.md).

## Development

```sh
npm install
npm test
```

Use `npm run build` to build both distributions or `npm run check` to type-check the source.

## License

MIT
