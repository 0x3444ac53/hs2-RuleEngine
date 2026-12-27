# Hammerspoon RuleEngine

A lightweight, generic rule engine for Hammerspoon 2, built around composable predicates and deferred effects.

RuleEngine is domain-agnostic. It can be used for file organisation, window management, application automation, or any other rule-based behaviour.

## Features

- Generic rule evaluation
- Composable predicates
- Deferred side effects
- Sequential action composition
- First-match rule semantics
- TypeScript support
- No runtime dependencies

## Installation

```javascript
hs.spoons.load("RuleEngine", {
    source: "0x3444ac53/hs2-RuleEngine",
});
```

## Usage

```javascript
const { evaluate, all, sequence } =
    hs.spoons.load("RuleEngine");

const rules = [
    {
        predicate: all(
            n => n > 0,
            n => n % 2 === 0
        ),
        action: sequence(
            n => () => n * 2,
            n => () => n + 1
        )
    }
];

const effect = evaluate(4, rules);

console.log(effect?.()); // 9
```

Rules are evaluated in order. The first matching rule's action is invoked. If no rule matches, `evaluate` returns `undefined`.

Effects are represented by functions that defer execution until explicitly invoked.

_a more in depth example can be found [here](https://github.com/0x3444ac53/hammerspoon2-config/blob/main/src/files.ts)_

## API

### Rule evaluation

| Function | Description |
|---|---|
| `evaluate(value, rules)` | Evaluate the first matching rule. |

### Predicate composition

| Function | Description |
|---|---|
| `all(...predicates)` | Match when every predicate succeeds. |
| `any(...predicates)` | Match when at least one predicate succeeds. |
| `not(predicate)` | Negate a predicate. |

### Effect composition

| Function | Description |
|---|---|
| `flatMap(effect, next)` | Compose an effect with an effectful action. |
| `then(first, second)` | Compose two effectful actions. |
| `sequence(...actions)` | Compose any number of homogeneous effectful actions. |

Effects are synchronous. If an action throws, subsequent actions are not executed. Actions should defer side effects until their returned effect is invoked.

## Development

```sh
npm ci
npm run build
```

The compiled Spoon is generated in `RuleEngine.spoon2/`.

To load a local development copy:

```javascript
hs.spoons.load("RuleEngine", {
    path: "/path/to/RuleEngine/RuleEngine.spoon2"
});
```
