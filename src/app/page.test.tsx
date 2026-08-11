import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Home Page Foundation", () => {
  it("renders main title and foundation status message", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Atlas");
    expect(screen.getByText("Foundation ready.")).toBeInTheDocument();
    expect(
      screen.getByText(/No wallet connection or protocol transaction is active yet/i)
    ).toBeInTheDocument();
  });
});
