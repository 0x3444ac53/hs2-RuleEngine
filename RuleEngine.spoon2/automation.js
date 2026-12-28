"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.process = process;
exports.start = start;
async function process(automation, event) {
    if (automation.filter && !automation.filter(event))
        return undefined;
    const value = automation.transform
        ? await automation.transform(event)
        : event;
    for (const rule of automation.rules) {
        if (rule.predicate(value)) {
            return await rule.action(value);
        }
    }
    return undefined;
}
function start(automation) {
    return automation.source((value) => {
        process(automation, value).catch((error) => {
            console.error(`[${automation.name}]`, error);
        });
    });
}
