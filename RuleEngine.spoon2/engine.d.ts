import { Automation } from "./types";
export declare function createEngine(): {
    register: <T, A, E = T>(automation: Automation<T, A, E>) => void;
    start: (name: string) => void;
    stop: (name: string) => void;
    stopAll: () => void;
    startAll: () => void;
    unregister: (name: string) => void;
    list: () => {
        name: string;
        running: boolean;
    }[];
};
export type Engine = ReturnType<typeof createEngine>;
