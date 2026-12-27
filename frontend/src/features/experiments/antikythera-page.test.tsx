/**
 * The page of the gears that know eclipses against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; 19 years on, two hours ahead; a Saros on, the eclipse
 * dial at its start; a tooth more, days ahead, and at last lost; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the crank stands until Start, so no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AntikytheraPage, AntikytheraPreview } from "./antikythera-page";

const X = E.antikythera;
const P = X.play;
const S = P.status;
/** The words with their values, the no-break spaces as plain ones. */
const fill = (words: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words)
    .replaceAll("\u00a0", " ");
/** The page's own line: the one that tells the time cranked, or that all starts together. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((line) => (line.textContent ?? "").replaceAll("\u00a0", " "))
    .find((text) => text.startsWith("Years:") || text.startsWith("Sun and Moon"));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const dial = () => screen.findByRole("img", { name: X.view_dial });

beforeEach(() => {
  mockExperiments();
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

describe("the gears that know eclipses", () => {
  it("draws the dials, the wheels, the uneven Moon and the slot, every equation explained", async () => {
    renderWithProviders(<AntikytheraPage />);
    await dial();
    for (const name of [X.view_train, X.view_saros, X.view_wobble, X.view_slot]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    const start = { years: "0", days: "10", rounds: "0.4", months: "0.3" };
    expect(status()).toBe(`${fill(S.so_far, start)} ${fill(S.right)}`);
  });

  it("is two hours ahead after 19 years", async () => {
    renderWithProviders(<AntikytheraPage />);
    await dial();
    type(P.days, "0");
    press(P.metonic);
    const cycle = { years: "19", days: "0", rounds: "254.0", months: "235.0" };
    expect(status()).toBe(`${fill(S.so_far, cycle)} ${fill(S.hours_ahead, { hours: "2.1" })}`);
  });

  it("brings the eclipse dial back to its start after a Saros", async () => {
    renderWithProviders(<AntikytheraPage />);
    await dial();
    type(P.days, "0");
    expect(status()).toBe(fill(S.start));
    press(P.saros);
    expect(status()).toContain("Years: 18, days: 11.");
    expect(status()).toContain(fill(S.anew));
    expect(screen.getByText(fill(X.saros.of, { month: "1", all: "223" }))).toBeInTheDocument();
  });

  it("says so too when a Saros is added to the page's own start, ten days in", async () => {
    renderWithProviders(<AntikytheraPage />);
    await dial();
    expect(status()).not.toContain(fill(S.anew));
    press(P.saros);
    expect(status()).toContain("Years: 18, days: 21.");
    expect(status()).toContain(fill(S.anew));
  });

  it("runs days ahead with a tooth more, behind with one fewer, and is lost in time", async () => {
    renderWithProviders(<AntikytheraPage />);
    await dial();
    type(P.days, "0");
    type(P.years, "1");
    type(P.teeth, "128");
    expect(status()).toContain(fill(S.days_ahead, { days: "3.1" }));
    type(P.teeth, "126");
    expect(status()).toContain(fill(S.days_behind, { days: "3.1" }));
    type(P.years, "10");
    expect(status()).toContain(fill(S.lost));
  });

  it("goes no further than 500 years", async () => {
    renderWithProviders(<AntikytheraPage />);
    await dial();
    type(P.years, "490");
    expect(screen.getByRole("button", { name: P.metonic })).toBeDisabled();
    expect(screen.getByRole("button", { name: P.saros })).toBeDisabled();
  });

  it("sets a check case up: 19 years on", async () => {
    renderWithProviders(<AntikytheraPage />);
    await dial();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain("Years: 19, days: 0.");
  });

  it("previews the front dial, no controls", async () => {
    renderWithProviders(<AntikytheraPreview paused />);
    expect(await dial()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
