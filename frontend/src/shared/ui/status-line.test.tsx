import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusLine } from "./status-line";

const F = "\u2007";
/** The line as it is drawn: its text with the drawn filling in place. */
const said = () => {
  const line = screen.getByRole("status").cloneNode(true) as HTMLElement;
  line.querySelectorAll<HTMLElement>("[data-padding]").forEach((gap) => gap.replaceWith(gap.dataset.padding ?? ""));
  return line.textContent;
};

describe("the status line", () => {
  it("keeps each number as wide as the widest it has had, so the line breaks where it did", () => {
    const { rerender } = render(<StatusLine>{"After 9.5 s: 120 m"}</StatusLine>);
    expect(said()).toBe("After 9.5 s: 120 m");
    rerender(<StatusLine>{"After 10.5 s: 80 m"}</StatusLine>);
    expect(said()).toBe(`After 10.5 s: ${F}80 m`);
    rerender(<StatusLine>{"After 0.5 s: −80 m"}</StatusLine>);
    expect(said()).toBe(`After ${F}0.5 s: −80 m`);
    // Drawn only: what is read out and copied is the sentence itself.
    expect(screen.getByRole("status").textContent).toBe("After 0.5 s: −80 m");
  });

  it("starts another sentence afresh and joins one given in parts", () => {
    const { rerender } = render(<StatusLine>{"Falling: 1'200 m"}</StatusLine>);
    rerender(<StatusLine>{["Landed after 3 s.", " ", false, "Again?"]}</StatusLine>);
    expect(said()).toBe("Landed after 3 s. Again?");
  });

  it("is wide enough from the start where the page knows the widest", () => {
    render(<StatusLine widest={["Picket 1'177"]}>{"Picket 9"}</StatusLine>);
    expect(said()).toBe(`Picket ${F}\u202f${F}${F}9`);
  });
});
