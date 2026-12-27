import { evaluate, all, any, not } from "./rules";
import { flatMap, then, sequence } from "./effects";
declare const _default: {
    evaluate: typeof evaluate;
    all: typeof all;
    any: typeof any;
    not: typeof not;
    flatMap: typeof flatMap;
    then: typeof then;
    sequence: typeof sequence;
};
export = _default;

declare global {
    interface HSSpoons {
        RuleEngine: HSSpoonOf<typeof RuleEngine>;
    }

    namespace hs.spoons {
        const RuleEngine: HSSpoons["RuleEngine"];
    }
}
