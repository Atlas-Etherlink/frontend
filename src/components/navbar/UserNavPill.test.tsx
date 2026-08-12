import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import React from "react";
import { UserNavPill } from "./UserNavPill";

vi.mock("@privy-io/react-auth", () => ({
  usePrivy: () => ({
    ready: true,
    authenticated: false,
    user: null,
    login: vi.fn(),
    logout: vi.fn(),
  }),
  PrivyProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("UserNavPill", () => {
  beforeEach(() => {
    cleanup();
  });

  it("renders shortened address and icon buttons", () => {
    render(<UserNavPill address="0x75B1693892044810804d" />);
    expect(screen.getByText("0x75B1...804d")).toBeInTheDocument();
    expect(screen.getByTitle("My Account")).toBeInTheDocument();
    expect(screen.getByTitle("Notifications")).toBeInTheDocument();
    expect(screen.getByTitle("Rewards")).toBeInTheDocument();
  });

  it("opens My Account modal when clicking account button", () => {
    render(<UserNavPill address="0x75B1693892044810804d" />);
    fireEvent.click(screen.getByTitle("My Account"));
    expect(screen.getByText("Portfolio value")).toBeInTheDocument();
  });

  it("opens Rewards popover when clicking rewards button", () => {
    render(<UserNavPill address="0x75B1693892044810804d" />);
    fireEvent.click(screen.getByTitle("Rewards"));
    expect(screen.getByText("No claimable rewards")).toBeInTheDocument();
  });
});
