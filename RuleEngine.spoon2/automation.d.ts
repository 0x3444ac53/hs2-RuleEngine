import { Automation } from "./types";
export declare function process<T, A, E = T>(automation: Automation<T, A, E>, event: E): Promise<A | undefined>;
export declare function start<T, A, E = T>(automation: Automation<T, A, E>): (() => void) | undefined;
