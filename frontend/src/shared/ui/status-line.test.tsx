import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { roomIn, StatusLine } from "./status-line";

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
    expect(said()).toBe(`Picket ${F}${F}${F}\u202f9`);
  });

  it("finds a named value's number wherever a language puts it, beside words and other sentences", () => {
    const de = roomIn("Es regnet. Nach 3 s: Boot A, 12.5 m weit.", [
      ["Nach {{time}} s: {{boat}}, {{way}} m weit.", { time: "00", way: "000.0" }],
    ]);
    expect([...de]).toEqual([
      [16, "00"],
      [29, "000.0"],
    ]);
    expect([...roomIn("12.5 m after 3 s", [["{{way}} m after {{time}} s", { time: "00" }]])]).toEqual([[13, "00"]]);
    expect([...roomIn("Pull: 5", [["Pull: {{n}}", { n: "000" }]])]).toEqual([[6, "000"]]);
    expect(roomIn("Another sentence, 5.", [["Pull: {{n}}", { n: "000" }]]).size).toBe(0);
  });
});
