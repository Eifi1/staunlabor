/**
 * Two mirrors in empty space, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * mirrors, the force's chart and the trick's, every equation explained; every line of the status with a setting that gives it; the
 * halving down to its end; the metals; "Set it up"; the run held for reduced motion; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EmptyforcePage, EmptyforcePreview } from "./emptyforce-page";

const X = E.emptyforce;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types a value into a slider's field: on a logarithmic track the slider's own place is no thickness. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the two mirrors in empty space", () => {
  it("draws the mirrors, the force and the trick, every equation explained", async () => {
    renderWithProviders(<EmptyforcePage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.falls, { gap: "1 µm", pressure: "1.30 mPa", times: "1,760" });
  });

  it("presses sixteen times as hard at half the gap, down to the closest", async () => {
    renderWithProviders(<EmptyforcePage />);
    await scene();
    press(P.halve);
    says(P.status.falls, { gap: "500 nm", pressure: "20.8 mPa", times: "110" });
    for (let i = 0; i < 5; i++) press(P.halve);
    says(P.status.holds, { gap: "15.63 nm", pressure: "21.8 kPa", times: "9,550" });
    expect(screen.getByRole("button", { name: P.halve })).toBeDisabled();
  });

  it("finds the gap at which the lower mirror just hangs", async () => {
    renderWithProviders(<EmptyforcePage />);
    await scene();
    press(P.balance);
    says(P.status.just, { gap: "154.5 nm", pressure: "2.28 Pa" });
    pick(X.mirrors.gold);
    says(P.status.falls, { gap: "154.5 nm", pressure: "1.27 Pa", times: "1.8" });
    press(P.balance);
    says(P.status.just, { gap: "130.8 nm", pressure: "2.28 Pa" });
    type(P.thickness, "µm", "1");
    says(P.status.holds, { gap: "130.8 nm", pressure: "2.28 Pa", times: "100" });
  });

  it("sets up the gold mirrors at 500 nm from their check case", async () => {
    renderWithProviders(<EmptyforcePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("radio", { name: X.mirrors.gold })).toBeChecked();
    says(P.status.falls, { gap: "500 nm", pressure: "16.8 mPa", times: "136" });
  });

  it("previews the hanging mirror, no controls", async () => {
    renderWithProviders(<EmptyforcePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
