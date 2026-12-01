import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { FAQ_SECTIONS } from "@/features/faq/faq-content";
import FaqPage from "./page";

describe("FAQ page", () => {
  afterEach(cleanup);

  it("renders every section and question", () => {
    render(<FaqPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Frequently asked questions" })).toBeTruthy();
    for (const section of FAQ_SECTIONS) {
      expect(screen.getByRole("heading", { level: 2, name: section.title })).toBeTruthy();
      for (const item of section.items) {
        expect(screen.getByText(item.question)).toBeTruthy();
      }
    }
  });

  it("gives every question a unique anchor id", () => {
    const ids = FAQ_SECTIONS.flatMap((s) => s.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("opens an answer when its question is clicked", () => {
    const { container } = render(<FaqPage />);
    const details = container.querySelector<HTMLDetailsElement>("details#custody")!;
    expect(details.open).toBe(false);
    fireEvent.click(screen.getByText("Does Atlas hold my funds?"));
    expect(details.open).toBe(true);
  });

  it("does not claim deposits are live", () => {
    render(<FaqPage />);
    expect(screen.getByText(/Not yet\. Atlas currently lists vaults for review and comparison only/)).toBeTruthy();
  });
});
