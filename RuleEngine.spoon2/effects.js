"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flatMap = flatMap;
exports.then = then;
exports.sequence = sequence;
// Effect composition
function flatMap(effect, next) {
    return () => next(effect())();
}
// Action composition
function then(first, second) {
    return value => flatMap(first(value), second);
}
function sequence(...actions) {
    return value => actions.reduce((effect, action) => flatMap(effect, action), () => value);
}
