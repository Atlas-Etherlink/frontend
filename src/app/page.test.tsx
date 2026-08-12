import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import React from "react";
import Home from "./page";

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

describe("Home Page", () => {
  it("renders HeroSection with Earn on Etherlink text", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { name: /earn on etherlink/i })).toBeInTheDocument();
  });
});
