/**
 * The hair-raising ball, the page against the engine's defaults (`src/test/experiments.ts`): the machine, the climb and the trick, every
 * equation explained; fully charged the hair stands, in damp air it lies, in dry air a spark waits; a denser head of hair; a check case by
 * "Set it up"; the clock that runs; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HairraiserPage, HairraiserPreview } from "./hairraiser-page";

const X = E.hairraiser;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const machine = () => screen.findByRole("img", { name: X.view_machine });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (status: string, kv: string, end: string, hair: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(
    plain(`${status.replace("{{kv}}", kv).replace("{{end}}", end)} ${hair}`),
  );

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

describe("the hair-raising ball", () => {
  it("draws the machine, the climb and the trick, every equation explained, the ball empty at first", async () => {
    renderWithProviders(<HairraiserPage />);
    expect(plain((await machine()).textContent)).toContain("0 kV");
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_inside })).toBeInTheDocument();
    // Six in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    says(P.status.empty, "", "", P.hair.down);
  });

  it("raises the hair at a hundred thousand volts, not in damp air, and waits for a spark in dry air", async () => {
    renderWithProviders(<HairraiserPage />);
    await machine();
    press(P.full);
    says(P.status.steady, "100", "100", P.hair.up);
    press(P.airs.damp);
    says(P.status.steady, "25", "25", P.hair.down);
    press(P.airs.dry);
    says(P.status.spark, "450", "450", P.hair.up);
    press(P.airs.start);
    says(P.status.steady, "100", "100", P.hair.up);
  });

  it("leaves hair as dense as on a head lying at a hundred thousand volts", async () => {
    renderWithProviders(<HairraiserPage />);
    await machine();
    press(P.full);
    setSlider(P.hairs_cm2, 200);
    says(P.status.steady, "100", "100", P.hair.down);
  });

  it("sets up the dry day of the teaching machine, and the ball after one time constant", async () => {
    renderWithProviders(<HairraiserPage />);
    await machine();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.leak_gohm)).toMatch(/^30\b/);
    says(P.status.steady, "150", "150", P.hair.up);
    act(() => fireEvent.click(buttons[4]));
    says(P.status.climb, "63", "100", P.hair.up);
  });

  it("charges the ball once it is started", { timeout: 180_000 }, async () => {
    renderWithProviders(<HairraiserPage />);
    const still = await machine();
    press("Start");
    await waitFor(() => expect(plain(still.textContent)).not.toMatch(/^0 kV/), { timeout: 60_000 });
  });

  it("previews the machine, no controls", async () => {
    renderWithProviders(<HairraiserPreview paused />);
    expect(await machine()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
