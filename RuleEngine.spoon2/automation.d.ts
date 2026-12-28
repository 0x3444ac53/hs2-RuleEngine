import { Automation, RunningAutomation } from "./types";
export declare function process<T, A>(automation: Automation<T, A>, value: T): Promise<A | undefined>;
export declare function start<T, A>(automation: Automation<T, A>): RunningAutomation<T, A>;
