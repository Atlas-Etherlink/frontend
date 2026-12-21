import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BETA_NOTICE_STORAGE_KEY, BetaNoticeModal } from "./BetaNoticeModal";

describe("BetaNoticeModal", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows on first visit when not yet acknowledged", () => {
    render(<BetaNoticeModal />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Atlas is in Beta" })).toBeInTheDocument();
    expect(screen.getByText(/not responsible for any losses/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read documentation" })).toHaveAttribute("href", "/docs");
  });

  it("persists acceptance and closes when user clicks continue", () => {
    render(<BetaNoticeModal />);
    fireEvent.click(screen.getByRole("button", { name: "I understand, continue" }));
    expect(window.localStorage.getItem(BETA_NOTICE_STORAGE_KEY)).toBe("1");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not render on subsequent visits after acceptance", () => {
    window.localStorage.setItem(BETA_NOTICE_STORAGE_KEY, "1");
    render(<BetaNoticeModal />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
