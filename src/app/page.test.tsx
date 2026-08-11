import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Home Page Hero", () => {
  it("renders hero heading, Etherlink live badge, and Morpho protocol link", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Earn on Etherlink"
    );
    expect(screen.getByText(/Live on/i)).toBeInTheDocument();
    expect(screen.getByText("Etherlink")).toBeInTheDocument();
    expect(
      screen.getByText(/All markets are fully non-custodial/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Morpho protocol/i })).toHaveAttribute(
      "href",
      "https://morpho.org/"
    );
  });
});
