
const { test } = require("node:test");
const assert = require("node:assert/strict");

const { createEngine } = require("../dist/engine.js");
const { fromIterable } = require("../dist/sources.js");

// Fixtures

function makeAutomation(name, overrides = {}) {
  let subscriptions = 0;
  let cleanups = 0;
  let emit;

  const automation = {
    name,
    source: (callback) => {
      subscriptions++;
      emit = callback;

      return () => {
        cleanups++;
        emit = undefined;
      };
    },
    filter: () => true,
    rules: [],
    ...overrides,
  };

  return {
    automation,
    emit: (value) => emit?.(value),
    subscriptions: () => subscriptions,
    cleanups: () => cleanups,
  };
}

function makeFiniteAutomation(name, values, overrides = {}) {
  let starts = 0;

  const automation = {
    name,
    source: fromIterable(() => {
      starts++;
      return values;
    }),
    filter: () => true,
    rules: [],
    ...overrides,
  };

  return {
    automation,
    starts: () => starts,
  };
}

// Registration

test("register does not subscribe to the event source", () => {
  const engine = createEngine();
  const fixture = makeAutomation("example");

  engine.register(fixture.automation);

  assert.equal(fixture.subscriptions(), 0);
  assert.deepEqual(engine.list(), [
    { name: "example", running: false },
  ]);
});

test("register does not consume finite sources", () => {
  const engine = createEngine();
  const fixture = makeFiniteAutomation("example", [1, 2, 3]);

  engine.register(fixture.automation);

  assert.equal(fixture.starts(), 0);
  assert.deepEqual(engine.list(), [
    { name: "example", running: false },
  ]);
});

test("register rejects duplicate names", () => {
  const engine = createEngine();

  engine.register(makeAutomation("example").automation);

  assert.throws(() => {
    engine.register(makeAutomation("example").automation);
  });
});

// Starting persistent automations

test("start subscribes to the event source", () => {
  const engine = createEngine();
  const fixture = makeAutomation("example");

  engine.register(fixture.automation);
  engine.start("example");

  assert.equal(fixture.subscriptions(), 1);
  assert.deepEqual(engine.list(), [
    { name: "example", running: true },
  ]);
});

test("start rejects unknown automations", () => {
  const engine = createEngine();

  assert.throws(() => engine.start("unknown"));
});

test("start does not create duplicate subscriptions", () => {
  const engine = createEngine();
  const fixture = makeAutomation("example");

  engine.register(fixture.automation);

  engine.start("example");
  engine.start("example");

  assert.equal(fixture.subscriptions(), 1);
});

// Starting finite automations

test("start consumes a finite source", () => {
  const engine = createEngine();
  const results = [];

  const fixture = makeFiniteAutomation("example", [1, 2, 3], {
    rules: [
      {
        predicate: () => true,
        action: value => results.push(value),
      },
    ],
  });

  engine.register(fixture.automation);
  engine.start("example");

  assert.equal(fixture.starts(), 1);
  assert.deepEqual(results, [1, 2, 3]);
});

test("exhausted finite automations remain registered but inactive", () => {
  const engine = createEngine();
  const fixture = makeFiniteAutomation("example", [1, 2, 3]);

  engine.register(fixture.automation);
  engine.start("example");

  assert.deepEqual(engine.list(), [
    { name: "example", running: false },
  ]);
});

test("finite automations can be started repeatedly without stopping", () => {
  const engine = createEngine();
  const results = [];

  const fixture = makeFiniteAutomation("example", [1, 2], {
    rules: [
      {
        predicate: () => true,
        action: value => results.push(value),
      },
    ],
  });

  engine.register(fixture.automation);

  engine.start("example");
  engine.start("example");

  assert.equal(fixture.starts(), 2);
  assert.deepEqual(results, [1, 2, 1, 2]);
  assert.deepEqual(engine.list(), [
    { name: "example", running: false },
  ]);
});

// Stopping

test("stop invokes cleanup and updates running state", () => {
  const engine = createEngine();
  const fixture = makeAutomation("example");

  engine.register(fixture.automation);
  engine.start("example");
  engine.stop("example");

  assert.equal(fixture.cleanups(), 1);
  assert.deepEqual(engine.list(), [
    { name: "example", running: false },
  ]);
});

test("stop is idempotent", () => {
  const engine = createEngine();
  const fixture = makeAutomation("example");

  engine.register(fixture.automation);
  engine.start("example");

  engine.stop("example");
  engine.stop("example");

  assert.equal(fixture.cleanups(), 1);
});

test("stop ignores unknown automations", () => {
  const engine = createEngine();

  assert.doesNotThrow(() => engine.stop("unknown"));
});

test("stop is a no-op for exhausted finite automations", () => {
  const engine = createEngine();
  const fixture = makeFiniteAutomation("example", [1, 2, 3]);

  engine.register(fixture.automation);
  engine.start("example");

  assert.doesNotThrow(() => engine.stop("example"));

  assert.equal(fixture.starts(), 1);
  assert.deepEqual(engine.list(), [
    { name: "example", running: false },
  ]);
});

test("a stopped automation can be restarted", () => {
  const engine = createEngine();
  const fixture = makeAutomation("example");

  engine.register(fixture.automation);

  engine.start("example");
  engine.stop("example");
  engine.start("example");

  assert.equal(fixture.subscriptions(), 2);
  assert.equal(fixture.cleanups(), 1);
  assert.deepEqual(engine.list(), [
    { name: "example", running: true },
  ]);
});

// Bulk operations

test("startAll starts every registered persistent automation", () => {
  const engine = createEngine();
  const first = makeAutomation("first");
  const second = makeAutomation("second");

  engine.register(first.automation);
  engine.register(second.automation);
  engine.startAll();

  assert.equal(first.subscriptions(), 1);
  assert.equal(second.subscriptions(), 1);
  assert.ok(engine.list().every(item => item.running));
});

test("startAll skips already running automations", () => {
  const engine = createEngine();
  const first = makeAutomation("first");
  const second = makeAutomation("second");

  engine.register(first.automation);
  engine.register(second.automation);

  engine.start("first");
  engine.startAll();

  assert.equal(first.subscriptions(), 1);
  assert.equal(second.subscriptions(), 1);
});

test("startAll handles finite and persistent automations", () => {
  const engine = createEngine();
  const finite = makeFiniteAutomation("finite", [1, 2]);
  const persistent = makeAutomation("persistent");

  engine.register(finite.automation);
  engine.register(persistent.automation);

  engine.startAll();

  assert.equal(finite.starts(), 1);
  assert.equal(persistent.subscriptions(), 1);

  assert.deepEqual(engine.list(), [
    { name: "finite", running: false },
    { name: "persistent", running: true },
  ]);
});

test("repeated startAll reruns finite sources but skips active subscriptions", () => {
  const engine = createEngine();
  const finite = makeFiniteAutomation("finite", [1, 2]);
  const persistent = makeAutomation("persistent");

  engine.register(finite.automation);
  engine.register(persistent.automation);

  engine.startAll();
  engine.startAll();

  assert.equal(finite.starts(), 2);
  assert.equal(persistent.subscriptions(), 1);
});

test("stopAll stops every running automation", () => {
  const engine = createEngine();
  const first = makeAutomation("first");
  const second = makeAutomation("second");
  const third = makeAutomation("third");

  engine.register(first.automation);
  engine.register(second.automation);
  engine.register(third.automation);

  engine.start("first");
  engine.start("second");
  engine.stopAll();

  assert.equal(first.cleanups(), 1);
  assert.equal(second.cleanups(), 1);
  assert.equal(third.cleanups(), 0);
  assert.ok(engine.list().every(item => !item.running));
});

test("stopAll handles mixed finite and persistent automations", () => {
  const engine = createEngine();
  const finite = makeFiniteAutomation("finite", [1, 2]);
  const persistent = makeAutomation("persistent");

  engine.register(finite.automation);
  engine.register(persistent.automation);

  engine.startAll();
  engine.stopAll();

  assert.equal(finite.starts(), 1);
  assert.equal(persistent.cleanups(), 1);

  assert.deepEqual(engine.list(), [
    { name: "finite", running: false },
    { name: "persistent", running: false },
  ]);
});

// Unregistration

test("unregister removes an inactive automation", () => {
  const engine = createEngine();
  const fixture = makeAutomation("example");

  engine.register(fixture.automation);
  engine.unregister("example");

  assert.deepEqual(engine.list(), []);
  assert.equal(fixture.cleanups(), 0);
});

test("unregister stops an active automation before removing it", () => {
  const engine = createEngine();
  const fixture = makeAutomation("example");

  engine.register(fixture.automation);
  engine.start("example");
  engine.unregister("example");

  assert.equal(fixture.cleanups(), 1);
  assert.deepEqual(engine.list(), []);
  assert.throws(() => engine.start("example"));
});

test("an unregistered name can be registered again", () => {
  const engine = createEngine();

  engine.register(makeAutomation("example").automation);
  engine.unregister("example");

  assert.doesNotThrow(() => {
    engine.register(makeAutomation("example").automation);
  });
});

test("unregister ignores unknown automations", () => {
  const engine = createEngine();

  assert.doesNotThrow(() => engine.unregister("unknown"));
});

// Inspection

test("list returns an empty array for a new engine", () => {
  assert.deepEqual(createEngine().list(), []);
});

test("list accurately reports mixed lifecycle states", () => {
  const engine = createEngine();

  engine.register(makeAutomation("first").automation);
  engine.register(makeAutomation("second").automation);
  engine.start("second");

  assert.deepEqual(engine.list(), [
    { name: "first", running: false },
    { name: "second", running: true },
  ]);
});

test("list does not expose mutable internal state", () => {
  const engine = createEngine();

  engine.register(makeAutomation("example").automation);

  const result = engine.list();

  result[0].name = "modified";
  result[0].running = true;
  result.push({ name: "injected", running: true });

  assert.deepEqual(engine.list(), [
    { name: "example", running: false },
  ]);
});

// Event processing

test("engine processes automations with different event types", () => {
  const engine = createEngine();
  const results = [];

  const numbers = makeAutomation("numbers", {
    rules: [
      {
        predicate: value => typeof value === "number",
        action: value => results.push(value * 2),
      },
    ],
  });

  const strings = makeAutomation("strings", {
    rules: [
      {
        predicate: value => typeof value === "string",
        action: value => results.push(value.toUpperCase()),
      },
    ],
  });

  engine.register(numbers.automation);
  engine.register(strings.automation);
  engine.startAll();

  numbers.emit(21);
  strings.emit("hello");

  assert.deepEqual(results, [42, "HELLO"]);
});

test("stopped automations no longer receive source events", () => {
  const engine = createEngine();
  const results = [];

  const fixture = makeAutomation("example", {
    rules: [
      {
        predicate: () => true,
        action: value => results.push(value),
      },
    ],
  });

  engine.register(fixture.automation);
  engine.start("example");

  fixture.emit(1);
  engine.stop("example");
  fixture.emit(2);

  assert.deepEqual(results, [1]);
});

test("pending asynchronous actions do not affect finite source lifecycle", async () => {
  const engine = createEngine();
  const results = [];

  let release;
  let complete;

  const pending = new Promise(resolve => {
    release = resolve;
  });

  const completed = new Promise(resolve => {
    complete = resolve;
  });

  const fixture = makeFiniteAutomation("example", [1], {
    rules: [
      {
        predicate: () => true,
        action: async value => {
          await pending;
          results.push(value);
          complete();
        },
      },
    ],
  });

  engine.register(fixture.automation);
  engine.start("example");

  assert.deepEqual(results, []);
  assert.deepEqual(engine.list(), [
    { name: "example", running: false },
  ]);

  engine.stop("example");

  release();
  await completed;

  assert.deepEqual(results, [1]);
  assert.deepEqual(engine.list(), [
    { name: "example", running: false },
  ]);
});

// Error handling

test("failed subscription leaves automation inactive", () => {
  const engine = createEngine();

  engine.register({
    name: "broken",
    source: () => {
      throw new Error("Subscription failed");
    },
    filter: () => true,
    rules: [],
  });

  assert.throws(() => engine.start("broken"), /Subscription failed/);

  assert.deepEqual(engine.list(), [
    { name: "broken", running: false },
  ]);
});

test("failed cleanup preserves running state", () => {
  const engine = createEngine();

  engine.register({
    name: "broken",
    source: () => () => {
      throw new Error("Cleanup failed");
    },
    filter: () => true,
    rules: [],
  });

  engine.start("broken");

  assert.throws(() => engine.stop("broken"), /Cleanup failed/);

  assert.deepEqual(engine.list(), [
    { name: "broken", running: true },
  ]);
});

test("failed cleanup prevents unregistration", () => {
  const engine = createEngine();

  engine.register({
    name: "broken",
    source: () => () => {
      throw new Error("Cleanup failed");
    },
    filter: () => true,
    rules: [],
  });

  engine.start("broken");

  assert.throws(() => engine.unregister("broken"), /Cleanup failed/);

  assert.deepEqual(engine.list(), [
    { name: "broken", running: true },
  ]);
});

// Engine isolation

test("engine instances maintain independent registries", () => {
  const first = createEngine();
  const second = createEngine();

  first.register(makeAutomation("example").automation);
  first.start("example");

  assert.deepEqual(second.list(), []);

  second.register(makeAutomation("example").automation);

  assert.deepEqual(second.list(), [
    { name: "example", running: false },
  ]);

  assert.deepEqual(first.list(), [
    { name: "example", running: true },
  ]);
});
