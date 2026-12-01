import { fireEvent, render, screen } from "@testing-library/react";
import React, { useState } from "react";
import { describe, expect, it } from "vitest";
import { Select } from "./Select";

const OPTIONS = [
  { value: "", label: "All risk tiers" },
  { value: "standard", label: "Standard" },
  { value: "elevated", label: "Elevated" },
  { value: "high", label: "High" },
] as const;

function Harness() {
  const [value, setValue] = useState<string>("");
  return (
    <>
      <Select label="Filter by risk tier" value={value} options={OPTIONS} onChange={setValue} />
      <p data-testid="value">{value || "none"}</p>
    </>
  );
}

const activeOption = (combo: HTMLElement) => document.getElementById(combo.getAttribute("aria-activedescendant")!);

describe("Select", () => {
  it("is a select-only combobox that opens, highlights, and selects with the keyboard", () => {
    render(<Harness />);
    const combo = screen.getByRole("combobox", { name: "Filter by risk tier" });
    expect(combo).toHaveAttribute("aria-expanded", "false");

    fireEvent.keyDown(combo, { key: "ArrowDown" });
    expect(combo).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox", { name: "Filter by risk tier" })).toBeVisible();

    fireEvent.keyDown(combo, { key: "ArrowDown" });
    fireEvent.keyDown(combo, { key: "ArrowDown" });
    expect(activeOption(combo)).toHaveTextContent("Elevated");

    fireEvent.keyDown(combo, { key: "Enter" });
    expect(screen.getByTestId("value")).toHaveTextContent("elevated");
    expect(combo).toHaveAttribute("aria-expanded", "false");
    expect(combo).toHaveTextContent("Elevated");
  });

  it("supports Home, type-ahead, Escape, and mouse selection", () => {
    render(<Harness />);
    const combo = screen.getByRole("combobox");

    fireEvent.keyDown(combo, { key: "h" });
    expect(combo).toHaveAttribute("aria-expanded", "true");
    expect(activeOption(combo)).toHaveTextContent("High");

    fireEvent.keyDown(combo, { key: "Home" });
    expect(activeOption(combo)).toHaveTextContent("All risk tiers");

    fireEvent.keyDown(combo, { key: "Escape" });
    expect(combo).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("value")).toHaveTextContent("none");

    fireEvent.click(combo);
    fireEvent.click(screen.getByRole("option", { name: "Standard" }));
    expect(screen.getByTestId("value")).toHaveTextContent("standard");
    expect(screen.getByRole("option", { name: "Standard", hidden: true })).toHaveAttribute("aria-selected", "true");
  });
});
