"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createEngine = createEngine;
const automation_1 = require("./automation");
function encapsulate(automation) {
    return {
        name: automation.name,
        start: () => (0, automation_1.start)(automation),
    };
}
function createEngine() {
    const registered = new Map();
    const running = new Map();
    function register(automation) {
        if (registered.has(automation.name))
            throw new Error(`Automation with name ${automation.name} already exists`);
        registered.set(automation.name, encapsulate(automation));
    }
    function start(name) {
        const automation = registered.get(name);
        if (!automation)
            throw new Error(`unknown automation: ${name}`);
        if (running.has(name))
            return;
        const stop = automation.start();
        if (stop)
            running.set(name, stop);
    }
    function stop(name) {
        const cleanup = running.get(name);
        if (!cleanup)
            return;
        cleanup();
        running.delete(name);
    }
    function startAll() {
        registered.forEach((_, name) => start(name));
    }
    function stopAll() {
        running.forEach((_, name) => stop(name));
    }
    function unregister(name) {
        stop(name);
        registered.delete(name);
    }
    function list() {
        return Array.from(registered.keys(), (name) => ({
            name,
            running: running.has(name),
        }));
    }
    return { register, start, stop, stopAll, startAll, unregister, list };
}
