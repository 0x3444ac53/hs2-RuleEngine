const fs = require("node:fs");

fs.appendFileSync(
  "RuleEngine.spoon2/init.d.ts",
  `
declare global {
    interface HSSpoons {
        RuleEngine: HSSpoonOf<typeof import("./init")>;
    }

    namespace hs.spoons {
        const RuleEngine: HSSpoons["RuleEngine"];
    }
}
`
);
