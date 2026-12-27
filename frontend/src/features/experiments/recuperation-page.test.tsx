/**
 * The page of the braking that fills the battery against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's pass; a height that leaves the share
 * and a slope that does not; the battery full, slow to take in and on a slope too gentle; the check cases' "Set it up";
 * and the preview.
 *
 * Read for a reader who asked for reduced motion: the car stands, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RecuperationPage, RecuperationPreview } from "./recuperation-page";

const X = E.recuperation;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the braking that fills the battery", () => {
  it("draws the pass, the balance and the trick, every equation explained, 47 % back", async () => {
    renderWithProviders(<RecuperationPage />);
    await scene();
    for (const name of [X.view_balance, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(filled(S.normal, { up: "7.0", down: "3.3", pct: "47" }));
  });

  it("keeps the share on a pass twice as high, and gives less back on one half as steep", async () => {
    renderWithProviders(<RecuperationPage />);
    await scene();
    typeIn(`${X.play.height} (m)`, "2000");
    expect(status()).toContain(filled(S.normal, { up: "14.0", down: "6.6", pct: "47" }));
    typeIn(`${X.play.height} (m)`, "1000");
    typeIn(`${X.play.grade} (%)`, "4");
    expect(status()).toContain(filled(S.normal, { up: "8.2", down: "2.5", pct: "30" }));
  });

  it("gives nothing back with a full battery, and less with one that takes 15 kW", async () => {
    renderWithProviders(<RecuperationPage />);
    await scene();
    pick(X.play.battery_full);
    expect(status()).toContain(filled(S.full, { up: "7.0" }));
    typeIn(`${X.play.limit} (kW)`, "15");
    expect(status()).toContain(filled(S.normal, { up: "7.0", down: "3.1", pct: "45" }));
    expect(status()).toContain(filled(S.limited, { limit: "15.0" }));
    pick(X.play.battery_room);
    expect(status()).toContain(filled(S.normal, { up: "7.0", down: "3.3", pct: "47" }));
  });

  it("says that the motor pulls downhill where the slope is too gentle for the speed", async () => {
    renderWithProviders(<RecuperationPage />);
    await scene();
    typeIn(`${X.play.grade} (%)`, "2");
    typeIn(`${X.play.speed} (km/h)`, "100");
    expect(status()).toContain(filled(S.flat, { up: "13.8" }));
  });

  it("sets up the light car on the Kesselberg and the slope too gentle", async () => {
    renderWithProviders(<RecuperationPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(filled(S.normal, { up: "1.4", down: "0.4", pct: "29" }));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(filled(S.flat, { up: "13.8" }));
  });

  it("previews the drive, no controls", async () => {
    renderWithProviders(<RecuperationPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
