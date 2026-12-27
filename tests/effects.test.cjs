const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    flatMap,
    then,
    sequence
} = require("../RuleEngine.spoon2/init.js");

const double = n => () => n * 2;
const increment = n => () => n + 1;
const incrementAsync = n => async () => n + 1;

// flatMap

test("flatMap composes synchronous effects", async () => {
    const effect = flatMap(() => 4, double);

    assert.equal(await effect(), 8);
});

test("flatMap composes asynchronous effects", async () => {
    const effect = flatMap(
        async () => 4,
        incrementAsync
    );

    assert.equal(await effect(), 5);
});

test("flatMap always returns a Promise when executed", async () => {
    const effect = flatMap(() => 4, double);
    const result = effect();

    assert.ok(result instanceof Promise);
    assert.equal(await result, 8);
});

// then

test("then composes synchronous actions", async () => {
    const action = then(double, increment);

    assert.equal(await action(4)(), 9);
});

test("then composes asynchronous actions", async () => {
    const action = then(incrementAsync, incrementAsync);

    assert.equal(await action(4)(), 6);
});

test("then supports heterogeneous types", async () => {
    const action = then(
        n => () => n.toString(),
        s => async () => s.length
    );

    assert.equal(await action(1234)(), 4);
});

// sequence

test("sequence composes synchronous actions", async () => {
    const action = sequence(double, increment, double);

    assert.equal(await action(4)(), 18);
});

test("sequence composes asynchronous actions", async () => {
    const action = sequence(
        incrementAsync,
        incrementAsync,
        incrementAsync
    );

    assert.equal(await action(4)(), 7);
});

test("sequence mixes synchronous and asynchronous actions", async () => {
    const action = sequence(
        double,
        incrementAsync,
        double
    );

    assert.equal(await action(4)(), 18);
});

test("empty sequence preserves its input", async () => {
    assert.equal(await sequence()(4)(), 4);
});

test("sequence executes actions in order", async () => {
    const order = [];

    const record = name => n => async () => {
        order.push(name);
        return n;
    };

    const action = sequence(
        record("first"),
        record("second"),
        record("third")
    );

    await action(4)();

    assert.deepEqual(order, [
        "first",
        "second",
        "third"
    ]);
});

// Deferred execution

test("flatMap defers execution", async () => {
    let executed = false;

    const effect = flatMap(
        () => {
            executed = true;
            return 4;
        },
        double
    );

    assert.equal(executed, false);
    assert.equal(await effect(), 8);
    assert.equal(executed, true);
});

test("then defers effect execution", async () => {
    let executed = false;

    const action = then(
        n => () => {
            executed = true;
            return n;
        },
        double
    );

    const effect = action(4);

    assert.equal(executed, false);
    assert.equal(await effect(), 8);
    assert.equal(executed, true);
});

test("sequence defers effect execution", async () => {
    let executed = false;

    const action = sequence(
        n => async () => {
            executed = true;
            return n;
        }
    );

    const effect = action(4);

    assert.equal(executed, false);
    assert.equal(await effect(), 4);
    assert.equal(executed, true);
});

// Failure propagation

test("sequence stops on asynchronous failure", async () => {
    let executed = false;

    const action = sequence(
        () => async () => {
            throw new Error("Failed");
        },
        n => () => {
            executed = true;
            return n;
        }
    );

    await assert.rejects(action(4), /Failed/);
    assert.equal(executed, false);
});

test("sequence stops on synchronous failure", async () => {
    let executed = false;

    const action = sequence(
        () => () => {
            throw new Error("Failed");
        },
        n => () => {
            executed = true;
            return n;
        }
    );

    await assert.rejects(action(4), /Failed/);
    assert.equal(executed, false);
});
