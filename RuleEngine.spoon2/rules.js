"use strict";
// Types
Object.defineProperty(exports, "__esModule", { value: true });
exports.evaluate = evaluate;
exports.all = all;
exports.any = any;
exports.not = not;
// eval
function evaluate(value, rules) {
    return rules
        .find(rule => rule.predicate(value))
        ?.action(value);
}
// comp
function all(...predicates) {
    return value => predicates.every(p => p(value));
}
function any(...predicates) {
    return value => predicates.some(p => p(value));
}
function not(predicate) {
    return value => !predicate(value);
}
