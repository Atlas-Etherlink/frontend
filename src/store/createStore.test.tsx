import { act, cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { summarizeStatus } from "@/lib/system-status/checks";
import { createStore, useStore } from "./createStore";

afterEach(() => cleanup());

describe("createStore", () => {
  it("notifies subscribers only when a value actually changes", () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.setState({ count: 0 });
    expect(listener).not.toHaveBeenCalled();

    store.setState((s) => ({ count: s.count + 1 }));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getState().count).toBe(1);

    unsubscribe();
    store.setState({ count: 2 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("always serves the initial state to the server render", () => {
    const store = createStore({ count: 0 });
    store.setState({ count: 5 });
    expect(store.getServerState().count).toBe(0);
  });

  it("re-renders a component subscribed through useStore", () => {
    const store = createStore({ count: 0 });
    function Count() {
      return <p>count: {useStore(store, (s) => s.count)}</p>;
    }
    render(<Count />);
    expect(screen.getByText("count: 0")).toBeTruthy();
    act(() => store.setState({ count: 3 }));
    expect(screen.getByText("count: 3")).toBeTruthy();
  });
});

describe("summarizeStatus", () => {
  it("rolls applicable checks up to one label and ignores n/a", () => {
    expect(summarizeStatus({ chain: "good", api: "good" })).toEqual({ label: "Stable", tone: "good" });
    expect(summarizeStatus({ chain: "good", api: "na" })).toEqual({ label: "Stable", tone: "good" });
    expect(summarizeStatus({ chain: "good", api: "delayed" }).tone).toBe("partial");
    expect(summarizeStatus({ chain: "delayed", api: "delayed" }).tone).toBe("down");
    expect(summarizeStatus({ chain: "delayed", api: "na" }).tone).toBe("down");
    expect(summarizeStatus({ chain: "checking", api: "checking" }).tone).toBe("checking");
  });
});
