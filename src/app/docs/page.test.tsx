import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { DOC_SECTIONS } from "@/features/docs/docs-content";
import DocsPage from "./page";

describe("DocsPage", () => {
  it("renders every documentation section and heading", () => {
    render(<DocsPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Documentation" })).toBeInTheDocument();
    for (const section of DOC_SECTIONS) {
      expect(screen.getByRole("heading", { level: 2, name: section.title })).toBeInTheDocument();
      for (const item of section.items) {
        expect(screen.getByRole("heading", { level: 3, name: item.heading })).toBeInTheDocument();
      }
    }
    expect(screen.getByText(/not responsible for any losses/i)).toBeInTheDocument();
  });
});
