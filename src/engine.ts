import { start } from "./automation";
import { Automation } from "./types";

type Stop = () => void;

type RegisteredAutomation = {
  name: string;
  start: () => Stop;
};

function encapsulate<T, A>(automation: Automation<T, A>): RegisteredAutomation {
  return {
    name: automation.name,
    start: () => start(automation).stop,
  };
}

export function createEngine() {
  const registered = new Map<string, RegisteredAutomation>();
  const running = new Map<string, Stop>();
  function register<T, A>(automation: Automation<T, A>): void {
    if (registered.has(automation.name))
      throw new Error(`Automation with name ${automation.name} already exists`);
    registered.set(automation.name, encapsulate(automation));
  }
  function start(name: string): void {
    const automation = registered.get(name);
    if (!automation) throw new Error(`unknown automation: ${name}`);
    if (running.has(name)) return;
    running.set(name, automation.start());
  }
  function stop(name: string): void {
    const cleanup = running.get(name);
    if (!cleanup) return;
    cleanup();
    running.delete(name);
  }

  function startAll(): void {
    registered.forEach((_, name) => start(name));
  }

  function stopAll(): void {
    running.forEach((_, name) => stop(name));
  }

  function unregister(name: string): void {
    stop(name);
    registered.delete(name);
  }

  function list(): { name: string; running: boolean }[] {
    return Array.from(registered.keys(), (name) => ({
      name,
      running: running.has(name),
    }));
  }

  return { register, start, stop, stopAll, startAll, unregister, list };
}

export type Engine = ReturnType<typeof createEngine>;
