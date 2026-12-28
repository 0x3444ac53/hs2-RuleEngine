"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.all = all;
exports.any = any;
exports.not = not;
function all(...predicates) {
    return (value) => predicates.every(pred => pred(value));
}
function any(...predicates) {
    return (value) => predicates.some(pred => pred(value));
}
function not(predicate) {
    return (value) => !predicate(value);
}
