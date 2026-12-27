"use strict";
const rules_1 = require("./rules");
const effects_1 = require("./effects");
const RuleEngine = {
    evaluate: rules_1.evaluate,
    all: rules_1.all,
    any: rules_1.any,
    not: rules_1.not,
    flatMap: effects_1.flatMap,
    then: effects_1.then,
    sequence: effects_1.sequence,
};
module.exports = RuleEngine;
