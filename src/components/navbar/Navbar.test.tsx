import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import React from "react";
import { Navbar } from "./Navbar";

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

describe("Navbar Component", () => {
  it("renders logo, navigation links, and Log In button", () => {
    render(<Navbar />);

    // Logo
    expect(screen.getByLabelText("Atlas Homepage")).toBeInTheDocument();
    expect(screen.getByText("Atlas")).toBeInTheDocument();

    // Navigation links
    expect(screen.getByText("Markets")).toBeInTheDocument();
    expect(screen.getByText("Portfolio")).toBeInTheDocument();

    // Log In button
    expect(screen.getByRole("button", { name: /log in/i })).toBeInTheDocument();
  });
});
