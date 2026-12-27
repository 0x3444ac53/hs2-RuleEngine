const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    evaluate,
    all,
    any,
    not
} = require("../RuleEngine.spoon2/init.js");

const positive = n => n > 0;
const even = n => n % 2 === 0;

test("evaluate returns the first matching action", () => {
    const rules = [
        { predicate: positive, action: () => "positive" },
        { predicate: even, action: () => "even" }
    ];

    assert.equal(evaluate(4, rules), "positive");
});

test("evaluate returns undefined when no rule matches", () => {
    assert.equal(evaluate(4, []), undefined);
});

test("all requires every predicate to match", () => {
    const predicate = all(positive, even);

    assert.equal(predicate(4), true);
    assert.equal(predicate(3), false);
    assert.equal(predicate(-4), false);
});

test("any requires at least one predicate to match", () => {
    const predicate = any(positive, even);

    assert.equal(predicate(3), true);
    assert.equal(predicate(-4), true);
    assert.equal(predicate(-3), false);
});

test("not negates a predicate", () => {
    assert.equal(not(even)(3), true);
    assert.equal(not(even)(4), false);
});

test("empty predicate compositions", () => {
    assert.equal(all()(4), true);
    assert.equal(any()(4), false);
});

test("evaluate does not execute deferred effects", () => {
    let executed = false;

    const effect = evaluate(4, [
        {
            predicate: positive,
            action: n => () => {
                executed = true;
                return n;
            }
        }
    ]);

    assert.equal(executed, false);
    assert.equal(effect(), 4);
    assert.equal(executed, true);
});
