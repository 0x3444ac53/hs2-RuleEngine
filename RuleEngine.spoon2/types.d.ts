export type Predicate<T> = (value: T) => boolean;
export type Action<T, A> = (value: T) => A | Promise<A>;
export type Rule<T, A> = {
    predicate: Predicate<T>;
    action: Action<T, A>;
};
export type EventSource<T> = (emit: (value: T) => void) => () => void;
export type Automation<T, A> = {
    name: string;
    source: EventSource<T>;
    filter: Predicate<T>;
    rules: readonly Rule<T, A>[];
};
export type RunningAutomation<T, A> = Automation<T, A> & {
    stop: () => void;
};
