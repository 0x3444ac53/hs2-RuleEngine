"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fromSubscription = fromSubscription;
exports.fromIterable = fromIterable;
exports.mergeSources = mergeSources;
function fromSubscription(factory, transform) {
    return (emit) => {
        const subscription = factory();
        subscription.setCallback((...args) => {
            for (const event of transform(...args)) {
                emit(event);
            }
        });
        subscription.start();
        return () => {
            subscription.stop();
        };
    };
}
function fromIterable(factory, transform) {
    return (emit) => {
        for (const item of factory()) {
            emit(transform ? transform(item) : item);
        }
        return undefined;
    };
}
function mergeSources(...sources) {
    return (emit) => {
        const cleanups = [];
        try {
            for (const source of sources) {
                const cleanup = source(emit);
                if (cleanup)
                    cleanups.push(cleanup);
            }
        }
        catch (error) {
            cleanups.forEach((cleanup) => cleanup());
            throw error;
        }
        return cleanups.length === 0
            ? undefined
            : () => cleanups.forEach((cleanup) => cleanup());
    };
}
