
# RuleEngine.spoon2

A generic, composable, predicate-based rule engine for Hammerspoon 2.

RuleEngine provides a small set of primitives for expressing rule-based behaviour declaratively. It separates determining what should happen from how and when it happens, using composable predicates and deferred effects.

RuleEngine is domain-agnostic and has no runtime dependencies.

## Installation

```javascript
hs.spoons.use("RuleEngine", {
    source: "0x3444ac53/hs2-RuleEngine",
    fn: (RuleEngine) => {
        // Configure your rules here.
    },
});
```

If RuleEngine is already installed, it can be loaded synchronously:

```javascript
const RuleEngine = hs.spoons.load("RuleEngine");
```

## Rule Evaluation

A rule consists of a predicate and an action. The predicate determines whether the rule applies to a value, and the action determines what to do with that value.

```javascript
const { evaluate } = RuleEngine;

const rules = [
    {
        predicate: n => n < 0,
        action: n => "negative"
    },
    {
        predicate: n => n === 0,
        action: n => "zero"
    },
    {
        predicate: n => n > 0,
        action: n => "positive"
    }
];

evaluate(4, rules); // "positive"
```

Rules are evaluated in order. Only the first matching rule's action is invoked. If no rule matches, `evaluate` returns `undefined`.

## Predicate Composition

Predicates can be combined to express more complex conditions without introducing additional control flow.

```javascript
const { all, any, not } = RuleEngine;

const positive = n => n > 0;
const even = n => n % 2 === 0;

const positiveEven = all(positive, even);
const positiveOrEven = any(positive, even);
const odd = not(even);

positiveEven(4);    // true
positiveEven(-4);   // false
positiveOrEven(-4); // true
odd(3);             // true
```

Predicates are ordinary functions and can be composed recursively.

## Effects

An effect is a deferred computation represented by a function that takes no arguments and returns a result.

```javascript
const effect = () => console.log("Hello");

effect(); // "Hello"
```

An effectful action is a function that accepts a value and returns an effect.

```javascript
const double = n => () => n * 2;

const effect = double(4);

effect(); // 8
```

Constructing an effect does not execute its computation. This allows rule selection and effect execution to remain separate.

```javascript
const rules = [
    {
        predicate: n => n > 0,
        action: n => () => console.log(n)
    }
];

const effect = evaluate(4, rules);

// Nothing has been logged yet.

effect?.(); // 4
```

Actions should defer side effects until their returned effect is invoked.

## Effect Composition

RuleEngine provides three functions for composing effects and effectful actions: `flatMap`, `then`, and `sequence`.

All composed effects are asynchronous by default. Individual effects may be synchronous or asynchronous, and both can be freely combined.

### flatMap

Composes an effect with an effectful action that consumes its result.

```javascript
const { flatMap } = RuleEngine;

const effect = flatMap(
    () => 4,
    n => () => n * 2
);

effect().then(console.log); // 8
```

### then

Composes two effectful actions. The result of the first action becomes the input of the second.

The actions may have different input and output types.

```javascript
const { then } = RuleEngine;

const stringify = n => () => n.toString();
const length = s => () => s.length;

const action = then(stringify, length);

action(1234)().then(console.log); // 4
```

### sequence

Composes any number of effectful actions that share the same input and output type.

```javascript
const { sequence } = RuleEngine;

const double = n => () => n * 2;
const increment = n => async () => n + 1;

const action = sequence(
    double,
    increment,
    double
);

action(4)().then(console.log); // 18
```

Each effect is executed sequentially, and its result is passed to the next action.

An empty sequence produces an identity computation.

If an effect throws an exception or rejects its Promise, subsequent effects are not executed.

## Putting It Together

Predicates, rules, and effects can be combined to express complete workflows declaratively.

```javascript
const { evaluate, all, sequence } = RuleEngine;

const positive = n => n > 0;
const even = n => n % 2 === 0;

const double = n => () => n * 2;
const increment = n => async () => n + 1;

const log = value => () => {
    console.log(value);
    return value;
};

const rules = [
    {
        predicate: all(positive, even),
        action: sequence(
            double,
            increment,
            log
        )
    }
];

const effect = evaluate(4, rules);

effect?.(); // Logs 9
```

The predicates determine whether the workflow applies, while the composed action describes the workflow itself.

## API Reference

### Rule Evaluation

| Function | Description |
| --- | --- |
| `evaluate(value, rules)` | Invokes the action of the first matching rule, or returns `undefined`. |

### Predicate Composition

| Function | Description |
| --- | --- |
| `all(...predicates)` | Produces a predicate that succeeds when every predicate succeeds. |
| `any(...predicates)` | Produces a predicate that succeeds when at least one predicate succeeds. |
| `not(predicate)` | Produces a predicate that negates another predicate. |

### Effect Composition

| Function | Description |
| --- | --- |
| `flatMap(effect, next)` | Composes an effect with an effectful action. |
| `then(first, second)` | Sequentially composes two effectful actions. |
| `sequence(...actions)` | Sequentially composes homogeneous effectful actions. |

All effect composition functions produce deferred computations that return Promises when executed.

## TypeScript

RuleEngine is implemented in TypeScript and ships with type declarations.

Its core types are:

```typescript
type Predicate<T> = (value: T) => boolean;

type Action<T, A> = (value: T) => A;

type Rule<T, A> = {
    predicate: Predicate<T>;
    action: Action<T, A>;
};

type Effect<T> = () => T | Promise<T>;

type AsyncEffect<T> = () => Promise<T>;

type EffectfulAction<T, A> =
    Action<T, Effect<A>>;

type AsyncEffectfulAction<T, A> =
    Action<T, AsyncEffect<A>>;
```

RuleEngine's composition functions preserve generic type information throughout a computation.

## Development

Clone the repository:

```sh
git clone https://github.com/0x3444ac53/hs2-RuleEngine.git
cd hs2-RuleEngine
npm ci
```

Build the Spoon:

```sh
npm run build
```

Run the test suite:

```sh
npm test
```

The compiled Spoon is generated in `RuleEngine.spoon2/`.

RuleEngine has no dependency on the Hammerspoon runtime, allowing its core functionality to be developed and tested independently using Node.js.

## License

[MIT](LICENSE.md)
