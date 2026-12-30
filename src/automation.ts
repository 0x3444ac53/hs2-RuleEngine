import { evaluate } from "./rules";
import { Automation} from "./types";

export async function process<T, A, E = T>(
  automation: Automation<T, A, E>,
  event: E,
): Promise<A | undefined> {
  if (automation.filter && !automation.filter(event)) return undefined;
  const value = automation.transform
    ? await automation.transform(event)
    : (event as unknown as T);

  return evaluate(value, automation.rules)
}

export function start<T, A, E = T>(
  automation: Automation<T, A, E>,
): (()=>void) | undefined {
  return automation.source((value) => {
    process(automation, value).catch((error) => {
      console.error(`[${automation.name}]`, error);
    });
  });
}
