"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.process = process;
exports.start = start;
const rules_1 = require("./rules");
async function process(automation, event) {
    if (automation.filter && !automation.filter(event))
        return undefined;
    const value = automation.transform
        ? await automation.transform(event)
        : event;
    return (0, rules_1.evaluate)(value, automation.rules);
}
function start(automation) {
    return automation.source((value) => {
        process(automation, value).catch((error) => {
            console.error(`[${automation.name}]`, error);
        });
    });
}
