const { test } = require("node:test");
const assert = require("node:assert/strict");

const { process, start } = require(
  "../RuleEngine.spoon2/automation.js"
);

// Test helpers

function fromArray(values) {
  return emit => {
    values.forEach(emit);
    return () => {};
  };
}

function makeAutomation(overrides = {}) {
  return {
    name: "test-automation",
    source: fromArray([]),
    rules: [],
    ...overrides,
  };
}

// Input processing

test("process accepts input when no filter is provided", async () => {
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
    /Action failed/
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
    /Async action failed/
  );
});

// Automation lifecycle

test("start processes values emitted by the source", () => {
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

  const running = start(automation);

  assert.deepEqual(results, [2, 4, 6]);

  running.stop();
});

test("start preserves the automation definition", () => {
  const automation = makeAutomation();

  const running = start(automation);

  assert.equal(running.name, automation.name);
  assert.equal(running.source, automation.source);
  assert.equal(running.rules, automation.rules);
  assert.equal(typeof running.stop, "function");

  running.stop();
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

  const running = start(automation);

  assert.equal(subscribed, true);
  assert.equal(unsubscribed, false);

  running.stop();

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

  const running = start(automation);

  assert.deepEqual(results, []);

  emit(10);
  emit(20);

  assert.deepEqual(results, [10, 20]);

  running.stop();

  assert.equal(emit, undefined);
});

