/**
 * The page of the free kick round the wall, against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): both drawings and every equation explained; the start's goal, the kick over the wall,
 * the one without spin and the one the other way round; no wall; a check case's "Set it up"; a kick flown in real
 * time; and the preview.
 *
 * All but the flown kick is read for a reader who asked for reduced motion, for whom the kick stands complete.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FreekickPage, FreekickPreview } from "./freekick-page";
import { useTried } from "./tried";

const K = E.freekick;
const S = K.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((all, [key, value]) => all.replace(`{{${key}}}`, value), text);
/** The play's line under the sliders, among the page's other live regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join("\n");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const kick = () => screen.findByRole("img", { name: K.view_kick });
const calm = (query: string) => ({
  matches: query === "(prefers-reduced-motion: reduce)",
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
});

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.stubGlobal("matchMedia", calm);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the free kick round the wall", () => {
  it("draws both views, every equation explained, the start's goal beside the wall", async () => {
    renderWithProviders(<FreekickPage />);
    const scene = await kick();
    expect(screen.getByRole("img", { name: K.view_drag })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.goal_beside, { gap: "30", t: "1.1" }));
    expect(status()).toContain(fill(S.bent_left, { m: "4.0" }));
    expect(scene.textContent).toContain("1.1 s");
  });

  it("goes over the wall, and wide without spin", async () => {
    renderWithProviders(<FreekickPage />);
    await kick();
    press(K.play.over);
    expect(sliderText(K.play.elevation)).toMatch(/^19/);
    expect(status()).toContain(fill(S.goal_over, { t: "1.1" }));
    press(K.play.round);
    press(K.play.no_spin);
    expect(sliderText(K.play.spin)).toMatch(/^0/);
    expect(status()).toContain(S.wide_right.split("{{m}}")[0]);
    expect(status()).toContain(S.still);
  });

  it("bends the other way with the spin turned round, and meets no wall where none stands", async () => {
    renderWithProviders(<FreekickPage />);
    await kick();
    setSlider(K.play.players, "0");
    expect(status()).toContain(fill(S.goal_free, { t: "1.1" }));
    setSlider(K.play.spin, "-8");
    setSlider(K.play.direction, "-16");
    expect(status()).toContain(fill(S.goal_free, { t: "1.1" }));
    expect(status()).toContain(fill(S.bent_right, { m: "4.0" }));
  });

  it("sets up a check case's kick", async () => {
    renderWithProviders(<FreekickPage />);
    await kick();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(K.play.spin)).toMatch(/^10\.2/));
    expect(status()).toContain(S.short.split("{{m}}")[0]);
  });

  it("flies on its own where motion is welcome", { timeout: 180_000 }, async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ ...calm(query), matches: false }));
    renderWithProviders(<FreekickPage />);
    const scene = await kick();
    await waitFor(() => expect(scene.textContent).toMatch(/0\.[3-9] s/), { timeout: 60_000 });
  });

  it("previews the kick, no controls", async () => {
    renderWithProviders(<FreekickPreview paused />);
    expect(await kick()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
