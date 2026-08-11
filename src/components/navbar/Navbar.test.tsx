import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Navbar } from "./Navbar";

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
