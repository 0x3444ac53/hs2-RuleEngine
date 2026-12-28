const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  all,
  any,
  not,
} = require("../RuleEngine.spoon2/predicates.js");

const positive = (value) => value > 0;
const even = (value) => value % 2 === 0;

// all

test("all accepts values satisfying every predicate", () => {
  assert.equal(all(positive, even)(4), true);
});

test("all rejects values failing any predicate", () => {
  assert.equal(all(positive, even)(3), false);
  assert.equal(all(positive, even)(-2), false);
});

test("all with no predicates accepts every value", () => {
  assert.equal(all()(42), true);
});

test("all short-circuits after a false predicate", () => {
  const predicate = all(
    () => false,
    () => {
      throw new Error("Should not be evaluated");
    },
  );

  assert.equal(predicate(42), false);
});

// any

test("any accepts values satisfying at least one predicate", () => {
  assert.equal(any(positive, even)(3), true);
  assert.equal(any(positive, even)(-2), true);
});

test("any rejects values failing every predicate", () => {
  assert.equal(any(positive, even)(-3), false);
});

test("any with no predicates rejects every value", () => {
  assert.equal(any()(42), false);
});

test("any short-circuits after a true predicate", () => {
  const predicate = any(
    () => true,
    () => {
      throw new Error("Should not be evaluated");
    },
  );

  assert.equal(predicate(42), true);
});

// not

test("not negates a true predicate", () => {
  assert.equal(not(positive)(4), false);
});

test("not negates a false predicate", () => {
  assert.equal(not(positive)(-4), true);
});

test("double negation preserves predicate behaviour", () => {
  const predicate = not(not(positive));

  assert.equal(predicate(4), true);
  assert.equal(predicate(-4), false);
});

// Composition

test("predicate combinators can be nested", () => {
  const predicate = all(
    positive,
    any(even, (value) => value === 5),
    not((value) => value === 10),
  );

  assert.equal(predicate(4), true);
  assert.equal(predicate(5), true);
  assert.equal(predicate(3), false);
  assert.equal(predicate(10), false);
  assert.equal(predicate(-2), false);
});
