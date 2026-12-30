"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rule = rule;
exports.evaluate = evaluate;
function rule(predicate, action) {
    return async (value) => predicate(value)
        ? { matched: true, value: await action(value) }
        : { matched: false };
}
async function evaluate(value, rules) {
    for (const candidate of rules) {
        const result = await candidate(value);
        if (result.matched)
            return result.value;
    }
    return undefined;
}
