const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  mergeSources,
} = require("../RuleEngine.spoon2/sources.js");

function fromArray(values) {
  return (emit) => {
    values.forEach(emit);
    return () => {};
  };
}

function makeSource() {
  let subscriptions = 0;
  let cleanups = 0;

  const listeners = new Set();

  return {
    source: (emit) => {
      subscriptions++;
      listeners.add(emit);

      return () => {
        cleanups++;
        listeners.delete(emit);
      };
    },

    emit: (value) => {
      listeners.forEach((listener) => listener(value));
    },

    subscriptions: () => subscriptions,
    cleanups: () => cleanups,
  };
}

// Subscription

test("mergeSources does not subscribe immediately", () => {
  const first = makeSource();
  const second = makeSource();

  mergeSources(first.source, second.source);

  assert.equal(first.subscriptions(), 0);
  assert.equal(second.subscriptions(), 0);
});

test("merged source subscribes to every source", () => {
  const first = makeSource();
  const second = makeSource();

  const merged = mergeSources(first.source, second.source);
  const stop = merged(() => {});

  assert.equal(first.subscriptions(), 1);
  assert.equal(second.subscriptions(), 1);

  stop();
});

// Emission

test("merged source forwards synchronous emissions", () => {
  const results = [];

  const merged = mergeSources(
    fromArray([1, 2]),
    fromArray([3, 4]),
  );

  const stop = merged((value) => results.push(value));

  assert.deepEqual(results, [1, 2, 3, 4]);

  stop();
});

test("merged source forwards emissions from persistent sources", () => {
  const first = makeSource();
  const second = makeSource();
  const results = [];

  const stop = mergeSources(
    first.source,
    second.source,
  )((value) => results.push(value));

  first.emit(1);
  second.emit(2);
  first.emit(3);

  assert.deepEqual(results, [1, 2, 3]);

  stop();
});

test("merged source supports one-time and persistent sources", () => {
  const persistent = makeSource();
  const results = [];

  const stop = mergeSources(
    fromArray([1, 2]),
    persistent.source,
  )((value) => results.push(value));

  persistent.emit(3);
  persistent.emit(4);

  assert.deepEqual(results, [1, 2, 3, 4]);

  stop();
});

// Cleanup

test("merged cleanup invokes every source cleanup", () => {
  const first = makeSource();
  const second = makeSource();

  const stop = mergeSources(
    first.source,
    second.source,
  )(() => {});

  stop();

  assert.equal(first.cleanups(), 1);
  assert.equal(second.cleanups(), 1);
});

test("stopped merged sources no longer forward events", () => {
  const first = makeSource();
  const second = makeSource();
  const results = [];

  const stop = mergeSources(
    first.source,
    second.source,
  )((value) => results.push(value));

  first.emit(1);
  second.emit(2);

  stop();

  first.emit(3);
  second.emit(4);

  assert.deepEqual(results, [1, 2]);
});

test("merged source can be subscribed to again after cleanup", () => {
  const fixture = makeSource();
  const merged = mergeSources(fixture.source);
  const results = [];

  const first = merged((value) => results.push(value));

  fixture.emit(1);
  first();

  const second = merged((value) => results.push(value));

  fixture.emit(2);
  second();

  assert.deepEqual(results, [1, 2]);
  assert.equal(fixture.subscriptions(), 2);
  assert.equal(fixture.cleanups(), 2);
});

test("merged subscriptions maintain independent cleanup state", () => {
  const fixture = makeSource();
  const merged = mergeSources(fixture.source);

  const first = [];
  const second = [];

  const stopFirst = merged((value) => first.push(value));
  const stopSecond = merged((value) => second.push(value));

  fixture.emit(1);

  stopFirst();

  fixture.emit(2);

  assert.deepEqual(first, [1]);
  assert.deepEqual(second, [1, 2]);

  stopSecond();
});

// Composition

test("merged sources can be nested", () => {
  const results = [];

  const merged = mergeSources(
    mergeSources(
      fromArray([1]),
      fromArray([2]),
    ),
    fromArray([3]),
  );

  const stop = merged((value) => results.push(value));

  assert.deepEqual(results, [1, 2, 3]);

  stop();
});

test("mergeSources with no sources emits nothing", () => {
  const results = [];

  const stop = mergeSources()(
    (value) => results.push(value),
  );

  assert.deepEqual(results, []);
  assert.doesNotThrow(stop);
});

// Subscription failure

test("failed subscription cleans up previously started sources", () => {
  const first = makeSource();
  const second = makeSource();

  const broken = () => {
    throw new Error("Subscription failed");
  };

  const merged = mergeSources(
    first.source,
    second.source,
    broken,
  );

  assert.throws(
    () => merged(() => {}),
    /Subscription failed/,
  );

  assert.equal(first.cleanups(), 1);
  assert.equal(second.cleanups(), 1);
});

test("subscription failure prevents subsequent subscriptions", () => {
  const fixture = makeSource();

  const broken = () => {
    throw new Error("Subscription failed");
  };

  const merged = mergeSources(broken, fixture.source);

  assert.throws(() => merged(() => {}));

  assert.equal(fixture.subscriptions(), 0);
});

test("subscription failure preserves the original error", () => {
  const original = new Error("Original error");

  const merged = mergeSources(
    fromArray([]),
    () => {
      throw original;
    },
  );

  assert.throws(
    () => merged(() => {}),
    (error) => error === original,
  );
});
