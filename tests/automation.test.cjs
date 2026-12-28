
const { test } = require("node:test");
const assert = require("node:assert/strict");

const { process, start } = require("../dist/automation.js");
const { fromIterable } = require("../dist/sources.js");

// Test helpers

function fromArray(values) {
  return fromIterable(() => values);
}

function makeAutomation(overrides = {}) {
  return {
    name: "test-automation",
    source: fromArray([]),
    filter: () => true,
    rules: [],
    ...overrides,
  };
}

// Input processing

test("process accepts input accepted by the filter", async () => {
  const automation = makeAutomation({
    rules: [
      {
        predicate: () => true,
        action: n => n * 2,
      },
    ],
  });

  assert.equal(await process(automation, 5), 10);
});

test("process ignores input rejected by the filter", async () => {
  const automation = makeAutomation({
    filter: () => false,
    rules: [
      {
        predicate: () => {
          assert.fail("Predicate should not be evaluated");
        },
        action: () => {
          assert.fail("Action should not be executed");
        },
      },
    ],
  });

  assert.equal(await process(automation, 5), undefined);
});

test("process returns undefined when no rule matches", async () => {
  const automation = makeAutomation({
    rules: [
      {
        predicate: () => false,
        action: () => {
          assert.fail("Action should not be executed");
        },
      },
    ],
  });

  assert.equal(await process(automation, 5), undefined);
});

test("process executes only the first matching rule", async () => {
  const automation = makeAutomation({
    rules: [
      {
        predicate: () => false,
        action: () => {
          assert.fail("Non-matching action was executed");
        },
      },
      {
        predicate: () => true,
        action: () => "first",
      },
      {
        predicate: () => true,
        action: () => {
          assert.fail("Second matching action was executed");
        },
      },
    ],
  });

  assert.equal(await process(automation, 5), "first");
});

test("process returns the result of a synchronous action", async () => {
  const automation = makeAutomation({
    rules: [
      {
        predicate: () => true,
        action: n => n * 2,
      },
    ],
  });

  assert.equal(await process(automation, 10), 20);
});

test("process resolves the result of an asynchronous action", async () => {
  const automation = makeAutomation({
    rules: [
      {
        predicate: () => true,
        action: async n => n * 2,
      },
    ],
  });

  assert.equal(await process(automation, 10), 20);
});

test("process propagates synchronous action errors", async () => {
  const automation = makeAutomation({
    rules: [
      {
        predicate: () => true,
        action: () => {
          throw new Error("Action failed");
        },
      },
    ],
  });

  await assert.rejects(
    process(automation, 5),
    /Action failed/,
  );
});

test("process propagates asynchronous action errors", async () => {
  const automation = makeAutomation({
    rules: [
      {
        predicate: () => true,
        action: async () => {
          throw new Error("Async action failed");
        },
      },
    ],
  });

  await assert.rejects(
    process(automation, 5),
    /Async action failed/,
  );
});

// Transformation

test("process filters the original event before transforming it", async () => {
  const automation = makeAutomation({
    filter: event => event.accepted,
    transform: event => event.value,
    rules: [
      {
        predicate: n => n === 5,
        action: n => n * 2,
      },
    ],
  });

  assert.equal(
    await process(automation, {
      accepted: true,
      value: 5,
    }),
    10,
  );
});

test("process does not transform rejected events", async () => {
  const automation = makeAutomation({
    filter: () => false,
    transform: () => {
      assert.fail("Transform should not be executed");
    },
  });

  assert.equal(await process(automation, 5), undefined);
});

test("process passes transformed values to predicates and actions", async () => {
  const automation = makeAutomation({
    transform: event => event.value,
    rules: [
      {
        predicate: n => n === 5,
        action: n => n * 2,
      },
    ],
  });

  assert.equal(
    await process(automation, { value: 5 }),
    10,
  );
});

test("process supports asynchronous transformations", async () => {
  const automation = makeAutomation({
    transform: async event => event.value,
    rules: [
      {
        predicate: n => n === 5,
        action: n => n * 2,
      },
    ],
  });

  assert.equal(
    await process(automation, { value: 5 }),
    10,
  );
});

test("process propagates transformation errors", async () => {
  const automation = makeAutomation({
    transform: () => {
      throw new Error("Transform failed");
    },
  });

  await assert.rejects(
    process(automation, 5),
    /Transform failed/,
  );
});

// Finite automation lifecycle

test("start processes values emitted by a finite source", () => {
  const results = [];

  const automation = makeAutomation({
    source: fromArray([1, 2, 3, 4, 5, 6]),
    filter: n => n % 2 === 0,
    rules: [
      {
        predicate: () => true,
        action: n => results.push(n),
      },
    ],
  });

  const stop = start(automation);

  assert.deepEqual(results, [2, 4, 6]);
  assert.equal(stop, undefined);
});

test("start returns undefined for an empty finite source", () => {
  const automation = makeAutomation();

  assert.equal(start(automation), undefined);
});

test("finite automations can be started repeatedly", () => {
  const results = [];

  const automation = makeAutomation({
    source: fromArray([1, 2]),
    rules: [
      {
        predicate: () => true,
        action: n => results.push(n),
      },
    ],
  });

  assert.equal(start(automation), undefined);
  assert.equal(start(automation), undefined);

  assert.deepEqual(results, [1, 2, 1, 2]);
});

test("finite source completion does not wait for asynchronous actions", async () => {
  let release;
  let complete;

  const pending = new Promise(resolve => {
    release = resolve;
  });

  const completed = new Promise(resolve => {
    complete = resolve;
  });

  const results = [];

  const automation = makeAutomation({
    source: fromArray([1]),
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

  const stop = start(automation);

  assert.equal(stop, undefined);
  assert.deepEqual(results, []);

  release();
  await completed;

  assert.deepEqual(results, [1]);
});

// Persistent automation lifecycle

test("start returns the source cleanup function directly", () => {
  const cleanup = () => {};

  const automation = makeAutomation({
    source: () => cleanup,
  });

  assert.equal(start(automation), cleanup);
});

test("stop invokes the source cleanup function", () => {
  let subscribed = false;
  let unsubscribed = false;

  const automation = makeAutomation({
    source: () => {
      subscribed = true;

      return () => {
        unsubscribed = true;
      };
    },
  });

  const stop = start(automation);

  assert.equal(subscribed, true);
  assert.equal(unsubscribed, false);

  stop();

  assert.equal(unsubscribed, true);
});

test("start processes events emitted after subscription", () => {
  const results = [];
  let emit;

  const automation = makeAutomation({
    source: callback => {
      emit = callback;

      return () => {
        emit = undefined;
      };
    },
    rules: [
      {
        predicate: () => true,
        action: value => results.push(value),
      },
    ],
  });

  const stop = start(automation);

  assert.deepEqual(results, []);

  emit(10);
  emit(20);

  assert.deepEqual(results, [10, 20]);

  stop();

  assert.equal(emit, undefined);
});

// Error handling

test("start propagates source startup errors", () => {
  const automation = makeAutomation({
    source: () => {
      throw new Error("Source failed");
    },
  });

  assert.throws(
    () => start(automation),
    /Source failed/,
  );
});

test("start catches and logs processing errors", async t => {
  const logger = t.mock.method(console, "error", () => {});
  const error = new Error("Action failed");

  const automation = makeAutomation({
    source: fromArray([1]),
    rules: [
      {
        predicate: () => true,
        action: () => {
          throw error;
        },
      },
    ],
  });

  assert.equal(start(automation), undefined);

  await new Promise(resolve => setImmediate(resolve));

  assert.equal(logger.mock.callCount(), 1);
  assert.deepEqual(
    logger.mock.calls[0].arguments,
    ["[test-automation]", error],
  );
});
