"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mergeSources = mergeSources;
function mergeSources(...sources) {
    return (emit) => {
        const cleanups = [];
        try {
            for (const source of sources) {
                cleanups.push(source(emit));
            }
        }
        catch (error) {
            cleanups.forEach((cleanup) => cleanup());
            throw error;
        }
        return () => cleanups.forEach((cleanup) => cleanup());
    };
}
