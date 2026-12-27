/**
 * The page of better, and yet worse against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the stones reversed, the same mix that puts it right, the mixes swapped; no side
 * ahead, and both level; the real examples named; a check case's "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SimpsonPage, SimpsonPreview } from "./simpson-page";

const X = E.simpson;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const drawing = () => screen.findByRole("img", { name: X.view_mix });
/** The page's own line: the kit has status regions of its own. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"));
/** Types a value into a slider's number field, whose name carries its unit. */
const type = (name: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${name} (%)` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
const says = (verdict: keyof typeof X.status, winner: string, a: string, b: string) =>
  fill(X.status[verdict], { winner, other: winner === "A" ? "B" : "A", a, b });

beforeEach(() => {
  mockExperiments();
});

describe("better, and yet worse", () => {
  it("draws both sides, their lines and the departments, every equation explained, and starts with the stones", async () => {
    renderWithProviders(<SimpsonPage />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_lines })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_departments })).toBeInTheDocument();
    // One in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toHaveTextContent(says("reversed", "A", "78.0 %", "82.6 %"));
    expect(screen.getByText(fill(X.examples.stones.who))).toBeInTheDocument();
  });

  it("shows in the table who is ahead with each kind and altogether", async () => {
    renderWithProviders(<SimpsonPage />);
    await drawing();
    const rows = within(screen.getByRole("table", { name: X.table.caption })).getAllByRole("row");
    expect(rows.slice(1).map((row) => within(row).getAllByRole("cell").at(-1)?.textContent)).toEqual(["A", "A", "B"]);
  });

  it("puts it right with the same mix, and further with the mixes swapped", async () => {
    renderWithProviders(<SimpsonPage />);
    await drawing();
    press(P.swap);
    expect(status()).toHaveTextContent(says("agree", "A", "88.5 %", "73.2 %"));
    press(P.swap);
    press(P.same_mix);
    expect(status()).toHaveTextContent(says("agree", "A", "78.0 %", "73.2 %"));
    expect(screen.getByText(X.examples.own.who)).toBeInTheDocument();
  });

  it("says so when no side is ahead with both kinds, and when both are level", async () => {
    renderWithProviders(<SimpsonPage />);
    await drawing();
    type(P.hard_a, "60");
    expect(status()).toHaveTextContent(says("split", "A", "68.2 %", "82.6 %"));
    const level = { easy_a: "80", hard_a: "40", share_a: "50", easy_b: "70", hard_b: "30", share_b: "25" };
    for (const [name, value] of Object.entries(level)) type(P[name as keyof typeof level], value);
    expect(status()).toHaveTextContent(says("level", "A", "60.0 %", "60.0 %"));
  });

  it("sets the real examples and a check case up", async () => {
    renderWithProviders(<SimpsonPage />);
    await drawing();
    press(X.examples.berkeley.name);
    expect(status()).toHaveTextContent(says("reversed", "A", "30.4 %", "44.5 %"));
    expect(screen.getByText(fill(X.examples.berkeley.who))).toBeInTheDocument();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toHaveTextContent(says("reversed", "A", "27.0 %", "31.0 %"));
    expect(screen.getByText(fill(X.examples.baseball.who))).toBeInTheDocument();
  });

  it("previews both sides, no controls", async () => {
    renderWithProviders(<SimpsonPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
