import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, rule } from "../src/rules";

test("executes the action when the predicate matches", async () => {
  const double = rule(
    (n: number) => n > 0,
    (n) => n * 2,
  );

  assert.deepEqual(await double(5), {
    matched: true,
    value: 10,
  });
});

test("does not execute the action when the predicate fails", async () => {
  const sqrt = rule(
    (n: number) => n > 0,
    (n) => Math.sqrt(n),
  );
  assert.deepEqual(await sqrt(-5), {
    matched: false,
  });
});

test("narrows the action input using a type guard", async () => {
  const length = rule(
    (value: string | number): value is string => typeof value === "string",
    (value) => value.length,
  );

  assert.deepEqual(await length("hello"), {
    matched: true,
    value: 5,
  });

  assert.deepEqual(await length(42), {
    matched: false,
  });
});

test("defers execution until the rule is invoked", async () => {
  let predicateCalls = 0;
  let actionCalls = 0;

  const identity = rule(
    (val: boolean) => {
      predicateCalls++;
      return val;
    },
    () => actionCalls++,
  );
  assert.deepEqual(actionCalls, 0);
  assert.deepEqual(predicateCalls, 0);
  await identity(true);
  assert.deepEqual(actionCalls, 1);
  assert.deepEqual(predicateCalls, 1);
});

test("awaits asynchronous actions", async () => {
  const double = rule(
    (n: number) => n > 0,
    async (n) => n * 2,
  );

  const result = await double(3);
  assert.deepEqual(result, { matched: true, value: 6 });
});

test("distinguishes a void action from an unmatched rule", async () => {
  const noop = rule(
    (value: boolean) => value,
    () => { },
  );
  const matchedResult = await noop(true);
  const unmatchedResult = await noop(false);
  assert.deepEqual(matchedResult, { matched: true, value: undefined });
  assert.deepEqual(unmatchedResult, { matched: false });
});

test("propagates errors thrown by actions", async () => {
  const failing = rule(
    (_: number) => true,
    () => {
      throw new Error("Action Failed");
    },
  );
  assert.rejects(failing(1), { message: "Action Failed" });
});

test("returns the value of the first matching rule", async () => {
  const rules = [
    rule(
      (n: number) => n < 0,
      (n) => n * 2,
    ),
    rule(
      (n: number) => n > 0,
      (n) => n * 3,
    ),
    rule(
      (n: number) => n > 0,
      (n) => n * 4,
    ),
  ];
  assert.deepEqual(await evaluate(5, rules), 15);
});

test("stops evaluating rules after the first match", async () => {
  let predicateCalls = 0;
  let actionCalls = 0;

  const rules = [
    rule(
      (n: number) => n > 0,
      (n) => n * 2,
    ),
    rule(
      (n: number) => {
        predicateCalls++;
        return n > 0;
      },
      (n: number) => {
        actionCalls++;
        return n * 3;
      },
    ),
  ];

  const res = await evaluate(5, rules);
  assert.deepEqual(10, res);
  assert.deepEqual(predicateCalls, 0);
  assert.deepEqual(actionCalls, 0);
});

test("stops evaluating after a matched void action", async () => {
  let actionCalls = 0;

  const rules = [
    rule(
      (n: number) => n > 0,
      () => { },
    ),
    rule(
      (n: number) => n > 0,
      () => {
        actionCalls++;
      },
    ),
  ];
  const res = await evaluate(5, rules);
  assert.equal(res, undefined);
  assert.equal(actionCalls, 0);
});

test("returns undefined when no rules match", async () => {
  const rules = [
    rule((n: number) => n < 0, n => n * 2),
    rule((n: number) => n > 10, n => n * 3),
  ];

  assert.equal(await evaluate(5, rules), undefined)

});
