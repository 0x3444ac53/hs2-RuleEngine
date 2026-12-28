"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.process = process;
exports.start = start;
async function process(automation, value) {
    const { filter = () => true, rules } = automation;
    if (!filter(value))
        return undefined;
    return rules.find((rule) => rule.predicate(value))?.action(value);
}
function start(automation) {
    const stop = automation.source((value) => {
        process(automation, value).catch((error) => {
            console.error(`[${automation.name}]`, error);
        });
    });
    return { ...automation, stop };
}
