# RuleEngine for Hammerspoon 2

RuleEngine is a declarative, composable, event-driven automation engine. This Spoon exposes the standalone [RuleEngine library](../README.md) to Hammerspoon 2.

## Installation

Load the Spoon using Hammerspoon's Spoon manager:

```typescript
hs.spoons.use("RuleEngine", {
  source: "0x3444ac53/hs2-RuleEngine",
  fn: () => {
    const { createEngine, fromIterable } = hs.spoons.RuleEngine;
    const engine = createEngine();

    engine.register({
      name: "example",
      source: fromIterable(() => [1, 2, 3, 4]),
      filter: () => true,
      rules: [
        {
          predicate: (n) => n % 2 === 0,
          action: (n) => console.log(n),
        },
      ],
    });

    engine.startAll();
  },
});
```

TypeScript declarations are included with the Spoon.

## Filesystem Events

Use `fromSubscription` to adapt a Hammerspoon watcher into an event source. The transformation converts the watcher's callback arguments into individual events.

```typescript
const { createEngine, fromSubscription } = hs.spoons.RuleEngine;

const directory = hs.fs.pathToAbsolute("~/Downloads");
if (directory === null) throw new Error("Cannot resolve Downloads");

const source = fromSubscription(
  (callback: Parameters<HSPathWatcher["setCallback"]>[0]) =>
    hs.fs.createPathWatcher(directory).setCallback(callback),
  (paths, flags) =>
    paths.map((path, i) => ({ path, flags: flags[i] })),
);

const engine = createEngine();

engine.register({
  name: "downloads",
  source,
  filter: (event) =>
    event.flags.includes("itemCreated") &&
    !event.flags.includes("ownEvent"),
  transform: (event) => event.path,
  rules: [
    {
      predicate: (path: string) => hs.fs.isFile(path),
      action: (path) => console.log(path),
    },
  ],
});

engine.startAll();
```

Run this example after the Spoon has loaded. The filter operates on the original event, while the rules receive the transformed file path. Calling `engine.stop("downloads")` stops the underlying watcher.

## Further Examples

My [Hammerspoon configuration](https://github.com/0x3444ac53/hammerspoon2-config/blob/main/src/rules.ts#L91) demonstrates more complex automations, including:

- Organising downloaded files by extension.
- Combining a finite directory scan with a persistent filesystem watcher.
- Extracting book search results and presenting them in an interactive chooser.
- Moving downloaded EPUBs into Proton Drive.

See the [main README](../README.md) for the library's core concepts and building blocks.

## License

MIT
