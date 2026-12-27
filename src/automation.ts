import { Automation, RunningAutomation } from "./types";

export async function process<T, A>(
  automation: Automation<T, A>,
  value: T,
): Promise<A | undefined> {
  const { filter = () => true, rules } = automation;
  if (!filter(value)) return undefined;
  return rules.find((rule) => rule.predicate(value))?.action(value);
}

export function start<T, A>(
  automation: Automation<T, A>,
): RunningAutomation<T, A> {
  const stop = automation.source((value) => {
    process(automation, value).catch((error) => {
      console.error(`[${automation.name}]`, error);
    });
  });
  return { ...automation, stop };
}
