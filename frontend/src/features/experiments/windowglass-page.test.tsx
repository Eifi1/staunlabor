/**
 * The page of the old pane with the thick foot against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; 800 years in a room, less than an atom; the pane
 * cut thicker at one edge; heat until the foot shows and until the pane runs down; the check cases' "Set it up"; and
 * the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WindowglassPage, WindowglassPreview } from "./windowglass-page";

const X = E.windowglass;
const S = X.play.status;
/** The status with its no-break spaces as plain ones. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ")
    .replaceAll("\u00a0", " ");
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
const AFTER = X.play.after;

beforeEach(() => mockExperiments());

describe("the old pane with the thick foot", () => {
  it("draws the pane, the chart and the trick, every equation explained, 800 years less than an atom", async () => {
    renderWithProviders(<WindowglassPage />);
    const drawing = await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(filled(S.atom, { after: AFTER.cathedral, t: "20", gain: "0.41 pm" }));
    expect(drawing).toHaveTextContent("4.00 mm");
  });

  it("says that a pane cut thicker below was so from its first day", async () => {
    renderWithProviders(<WindowglassPage />);
    const drawing = await scene();
    pick(X.play.cuts.foot);
    expect(status()).toContain(S.cut_foot);
    expect(drawing).toHaveTextContent("5.00 mm");
    pick(X.play.cuts.head);
    expect(status()).toContain(S.cut_head);
  });

  it("is too short by far for a room even with the age of the universe", async () => {
    renderWithProviders(<WindowglassPage />);
    await scene();
    pick(X.play.spans.universe);
    expect(status()).toContain(filled(S.unseen, { after: AFTER.universe, t: "20", gain: "7.07 µm" }));
  });

  it("shows the foot in 800 years at 310 degrees, and lets the pane run down at 600", async () => {
    renderWithProviders(<WindowglassPage />);
    const drawing = await scene();
    const box = `${X.play.temperature} (°C)`;
    typeIn(box, "310");
    expect(status()).toContain(filled(S.seen, { after: AFTER.cathedral, t: "310", gain: "0.45 mm" }));
    typeIn(box, "600");
    expect(status()).toContain(filled(S.run_down, { after: AFTER.cathedral, t: "600" }));
    expect(drawing).toHaveTextContent(X.view.run_down);
  });

  it("sets up the hour at 600 degrees", async () => {
    renderWithProviders(<WindowglassPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(filled(S.unseen, { after: AFTER.hour, t: "600", gain: "11.40 µm" }));
  });

  it("previews the pane, no controls", async () => {
    renderWithProviders(<WindowglassPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
