import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Home Page", () => {
  it("renders main title and subtext", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /Non-custodial yield opportunities on Etherlink/i
    );
    expect(screen.getByText(/Compare net APY, risk tiers/i)).toBeInTheDocument();
  });
});
