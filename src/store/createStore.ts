"use client";

import { useSyncExternalStore } from "react";

export interface Store<T> {
  getState: () => T;
  setState: (update: Partial<T> | ((state: T) => Partial<T>)) => void;
  subscribe: (listener: () => void) => () => void;
  /** State used during server rendering and hydration. Always the initial state. */
  getServerState: () => T;
}

/**
 * Minimal global store (no dependency). State is replaced immutably, so React sees a new
 * reference only when something changed. One store per concern, one file per store in `src/store/`.
 */
export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    setState: (update) => {
      const patch = typeof update === "function" ? update(state) : update;
      const changed = (Object.keys(patch) as Array<keyof T>).some((key) => !Object.is(state[key], patch[key]));
      if (!changed) return;
      state = { ...state, ...patch };
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getServerState: () => initial,
  };
}

/**
 * Subscribe a component to one slice of a store. The selector must return a primitive or a
 * reference that stays the same between calls (a value held in state). A selector that builds a
 * new object on every call re-renders forever.
 */
export function useStore<T extends object, S>(store: Store<T>, selector: (state: T) => S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(store.getServerState()),
  );
}
