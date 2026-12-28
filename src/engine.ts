import { start } from "./automation";
import { Automation } from "./types";

type Stop = () => void;

type RegisteredAutomation = {
  name: string;
  start: () => Stop | undefined;
};

function encapsulate<T, A, E = T>(automation: Automation<T, A, E>): RegisteredAutomation {
  return {
    name: automation.name,
    start: () => start(automation),
  };
}

export function createEngine() {
  const registered = new Map<string, RegisteredAutomation>();
  const running = new Map<string, Stop>();
  function register<T, A, E=T>(automation: Automation<T, A, E>): void {
    if (registered.has(automation.name))
      throw new Error(`Automation with name ${automation.name} already exists`);
    registered.set(automation.name, encapsulate(automation));
  }
  function start(name: string): void {
    const automation = registered.get(name);
    if (!automation) throw new Error(`unknown automation: ${name}`);
    if (running.has(name)) return;
    const stop = automation.start();
    if (stop) running.set(name, stop);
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
