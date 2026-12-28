
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  fromIterable,
  fromSubscription,
  mergeSources,
} = require("../dist/sources.js");

// Fixtures

function fromArray(values) {
  return fromIterable(() => values);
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

function makeSubscription() {
  let callback;
  let starts = 0;
  let stops = 0;
  let running = false;

  return {
    setCallback(fn) {
      callback = fn;
      return this;
    },

    start() {
      starts++;
      running = true;
    },

    stop() {
      stops++;
      running = false;
    },

    emit(...args) {
      if (running) callback?.(...args);
    },

    starts: () => starts,
    stops: () => stops,
  };
}

// fromIterable

test("fromIterable does not invoke its factory immediately", () => {
  let calls = 0;

  fromIterable(() => {
    calls++;
    return [1, 2, 3];
  });

  assert.equal(calls, 0);
});

test("fromIterable emits every value synchronously in order", () => {
  const results = [];
  const source = fromArray([1, 2, 3]);

  source((value) => results.push(value));

  assert.deepEqual(results, [1, 2, 3]);
});

test("fromIterable returns undefined after exhaustion", () => {
  const source = fromArray([1, 2, 3]);

  const stop = source(() => {});

  assert.equal(stop, undefined);
});

test("fromIterable supports empty iterables", () => {
  const results = [];

  const stop = fromArray([])(
    (value) => results.push(value),
  );

  assert.deepEqual(results, []);
  assert.equal(stop, undefined);
});

test("fromIterable supports generators", () => {
  const source = fromIterable(function* () {
    yield 1;
    yield 2;
    yield 3;
  });

  const results = [];
  const stop = source((value) => results.push(value));

  assert.deepEqual(results, [1, 2, 3]);
  assert.equal(stop, undefined);
});

test("fromIterable invokes its factory on every start", () => {
  let calls = 0;

  const source = fromIterable(() => [++calls]);
  const results = [];

  source((value) => results.push(value));
  source((value) => results.push(value));

  assert.equal(calls, 2);
  assert.deepEqual(results, [1, 2]);
});

// fromSubscription

test("fromSubscription does not invoke its factory immediately", () => {
  let calls = 0;

  fromSubscription(
    (callback) => {
      calls++;
      return makeSubscription().setCallback(callback);
    },
    (value) => [value],
  );

  assert.equal(calls, 0);
});

test("fromSubscription starts its subscription", () => {
  const fixture = makeSubscription();

  const source = fromSubscription(
    (callback) => fixture.setCallback(callback),
    (value) => [value],
  );

  const stop = source(() => {});

  assert.equal(fixture.starts(), 1);
  assert.equal(typeof stop, "function");

  stop();
});

test("fromSubscription forwards transformed events", () => {
  const fixture = makeSubscription();
  const results = [];

  const source = fromSubscription(
    (callback) => fixture.setCallback(callback),
    (value) => [value * 2],
  );

  const stop = source((value) => results.push(value));

  fixture.emit(2);
  fixture.emit(3);

  assert.deepEqual(results, [4, 6]);

  stop();
});

test("fromSubscription supports multiple events per callback", () => {
  const fixture = makeSubscription();
  const results = [];

  const source = fromSubscription(
    (callback) => fixture.setCallback(callback),
    (...values) => values,
  );

  const stop = source((value) => results.push(value));

  fixture.emit(1, 2, 3);
  fixture.emit(4, 5);

  assert.deepEqual(results, [1, 2, 3, 4, 5]);

  stop();
});

test("fromSubscription cleanup stops the subscription", () => {
  const fixture = makeSubscription();
  const results = [];

  const source = fromSubscription(
    (callback) => fixture.setCallback(callback),
    (value) => [value],
  );

  const stop = source((value) => results.push(value));

  fixture.emit(1);
  stop();
  fixture.emit(2);

  assert.equal(fixture.stops(), 1);
  assert.deepEqual(results, [1]);
});

test("fromSubscription creates a fresh subscription on every start", () => {
  const subscriptions = [];

  const source = fromSubscription(
    (callback) => {
      const fixture = makeSubscription().setCallback(callback);
      subscriptions.push(fixture);
      return fixture;
    },
    (value) => [value],
  );

  const first = source(() => {});
  const second = source(() => {});

  assert.equal(subscriptions.length, 2);

  first();

  assert.equal(subscriptions[0].stops(), 1);
  assert.equal(subscriptions[1].stops(), 0);

  second();

  assert.equal(subscriptions[1].stops(), 1);
});

test("fromSubscription supports callback property assignment", () => {
  const results = [];
  let running = false;
  const resource = {
    onChange: undefined,
    start() { running = true; },
    stop() { running = false; },
    emit(value) {
      if (running) this.onChange?.(value);
    },
  };

  const source = fromSubscription(
    (callback) => {
      resource.onChange = callback;
      return resource;
    },
    (value) => [value * 2],
  );

  const stop = source((value) => results.push(value));
  resource.emit(3);
  stop();
  resource.emit(4);

  assert.deepEqual(results, [6]);
  assert.equal(running, false);
});

test("fromSubscription supports callbacks supplied during construction", () => {
  const results = [];
  let resource;

  function createResource(callback) {
    let running = false;
    return {
      start() { running = true; },
      stop() { running = false; },
      emit(...args) {
        if (running) callback(...args);
      },
    };
  }

  const source = fromSubscription(
    (callback) => {
      resource = createResource(callback);
      return resource;
    },
    (path, flags) => [{ path, flags }],
  );

  const stop = source((value) => results.push(value));
  resource.emit("a", ["itemCreated"]);
  stop();
  resource.emit("b", ["itemRenamed"]);

  assert.deepEqual(results, [
    { path: "a", flags: ["itemCreated"] },
  ]);
});

// mergeSources: Subscription

test("mergeSources does not subscribe immediately", () => {
  const first = makeSource();
  const second = makeSource();

  mergeSources(first.source, second.source);

  assert.equal(first.subscriptions(), 0);
  assert.equal(second.subscriptions(), 0);
});

test("mergeSources combines adapted finite and persistent events", () => {
  const results = [];
  const persistent = makeSource();

  const finite = fromIterable(
    () => ["a", "b"],
    path => ({
      path,
      flags: ["itemCreated"],
    }),
  );

  const source = mergeSources(
    finite,
    persistent.source,
  );

  const stop = source(value => results.push(value));

  persistent.emit({
    path: "c",
    flags: ["itemRenamed"],
  });

  assert.deepEqual(results, [
    { path: "a", flags: ["itemCreated"] },
    { path: "b", flags: ["itemCreated"] },
    { path: "c", flags: ["itemRenamed"] },
  ]);

  assert.equal(typeof stop, "function");

  stop();

  assert.equal(persistent.cleanups(), 1);
});

test("merged source subscribes to every source", () => {
  const first = makeSource();
  const second = makeSource();

  const merged = mergeSources(first.source, second.source);
  const stop = merged(() => {});

  assert.equal(first.subscriptions(), 1);
  assert.equal(second.subscriptions(), 1);
  assert.equal(typeof stop, "function");

  stop();
});

// mergeSources: Emission

test("merged source forwards synchronous emissions", () => {
  const results = [];

  const merged = mergeSources(
    fromArray([1, 2]),
    fromArray([3, 4]),
  );

  const stop = merged((value) => results.push(value));

  assert.deepEqual(results, [1, 2, 3, 4]);
  assert.equal(stop, undefined);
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
  assert.equal(typeof stop, "function");

  stop();
});

test("merged source supports finite and persistent sources", () => {
  const persistent = makeSource();
  const results = [];

  const stop = mergeSources(
    fromArray([1, 2]),
    persistent.source,
  )((value) => results.push(value));

  persistent.emit(3);
  persistent.emit(4);

  assert.deepEqual(results, [1, 2, 3, 4]);
  assert.equal(typeof stop, "function");

  stop();

  assert.equal(persistent.cleanups(), 1);
});

// mergeSources: Cleanup

test("merged cleanup invokes every persistent source cleanup", () => {
  const first = makeSource();
  const second = makeSource();

  const stop = mergeSources(
    first.source,
    fromArray([1, 2]),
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

// mergeSources: Composition

test("finite merged sources can be nested", () => {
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
  assert.equal(stop, undefined);
});

test("persistent merged sources can be nested", () => {
  const first = makeSource();
  const second = makeSource();
  const results = [];

  const merged = mergeSources(
    mergeSources(
      fromArray([1]),
      first.source,
    ),
    second.source,
  );

  const stop = merged((value) => results.push(value));

  first.emit(2);
  second.emit(3);

  assert.deepEqual(results, [1, 2, 3]);
  assert.equal(typeof stop, "function");

  stop();

  assert.equal(first.cleanups(), 1);
  assert.equal(second.cleanups(), 1);
});

test("finite merged sources can be started repeatedly", () => {
  const merged = mergeSources(
    fromArray([1, 2]),
    fromArray([3, 4]),
  );

  const results = [];

  const first = merged((value) => results.push(value));
  const second = merged((value) => results.push(value));

  assert.deepEqual(results, [1, 2, 3, 4, 1, 2, 3, 4]);
  assert.equal(first, undefined);
  assert.equal(second, undefined);
});

test("mergeSources with no sources emits nothing and returns undefined", () => {
  const results = [];

  const stop = mergeSources()(
    (value) => results.push(value),
  );

  assert.deepEqual(results, []);
  assert.equal(stop, undefined);
});

// mergeSources: Subscription failure

test("failed subscription cleans up previously started sources", () => {
  const first = makeSource();
  const second = makeSource();

  const broken = () => {
    throw new Error("Subscription failed");
  };

  const merged = mergeSources(
    first.source,
    fromArray([1, 2]),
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

test("fromIterable transforms each emitted value", () => {
  const results = [];

  const source = fromIterable(
    () => [1, 2, 3],
    value => value * 2,
  );

  source(value => results.push(value));

  assert.deepEqual(results, [2, 4, 6]);
});

test("fromIterable supports transformations that change the event type", () => {
  const results = [];

  const source = fromIterable(
    () => ["a", "b"],
    path => ({
      path,
      flags: ["itemCreated"],
    }),
  );

  source(value => results.push(value));

  assert.deepEqual(results, [
    { path: "a", flags: ["itemCreated"] },
    { path: "b", flags: ["itemCreated"] },
  ]);
});

test("fromIterable does not transform values until started", () => {
  let transformations = 0;

  const source = fromIterable(
    () => [1, 2, 3],
    value => {
      transformations++;
      return value;
    },
  );

  assert.equal(transformations, 0);

  source(() => {});

  assert.equal(transformations, 3);

  source(() => {});

  assert.equal(transformations, 6);
});

test("fromIterable remains finite when a transform is supplied", () => {
  const source = fromIterable(
    () => [1, 2, 3],
    value => value * 2,
  );

  assert.equal(source(() => {}), undefined);
});

test("fromIterable propagates transformation errors", () => {
  const source = fromIterable(
    () => [1, 2, 3],
    () => {
      throw new Error("Transform failed");
    },
  );

  assert.throws(
    () => source(() => {}),
    /Transform failed/,
  );
});
