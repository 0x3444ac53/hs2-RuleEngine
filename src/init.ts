import { evaluate, all, any, not } from "./rules";
import { flatMap, then, sequence } from "./effects";

const RuleEngine = {
    evaluate,
    all,
    any,
    not,
    flatMap,
    then,
    sequence,
};

export = RuleEngine;
