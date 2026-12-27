/**
 * The green flash's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; the red still up at first; the green left for a second and a half in a strip at the limit of the
 * eye, tall enough close to the water, thinner without the mirage; the haze's caveat; the sun aslant at 65°; the check
 * cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom Run goes straight to the green, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GreenflashPage, GreenflashPreview } from "./greenflash-page";

const X = E.greenflash;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const green = (seconds: string, strip: string, size: "thin" | "limit" | "tall") =>
  `${fill(P.status.green, { seconds })} ${fill(P.status[size], { strip })}`;
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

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

describe("the green flash", () => {
  it("draws the last of the sun with its red light still up, every equation explained", async () => {
    renderWithProviders(<GreenflashPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_images })).toBeInTheDocument();
    // Three in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(P.status.red, { seconds: "11.7" }));
  });

  it("leaves a green strip at the limit of the eye, and the green gone after a second and a half", async () => {
    renderWithProviders(<GreenflashPage />);
    await scene();
    press(PLAY.start);
    await says(green("0.6", "0.90", "limit"));
    setSlider(P.edge, "-0.35");
    await says(fill(P.status.gone, { seconds: "1.5" }));
  });

  it("stands still while a place is typed, or the next frame would overwrite it", async () => {
    // This reader has not asked for reduced motion, so the sun really runs.
    const asked = window.matchMedia;
    vi.stubGlobal("matchMedia", (query: string) => ({ ...asked(query), matches: false }));
    renderWithProviders(<GreenflashPage />);
    await scene();
    press(PLAY.start);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    act(() => screen.getByRole("slider", { name: P.edge }).focus());
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("makes the strip a quarter as tall without the mirage, and tall enough right by the water", async () => {
    renderWithProviders(<GreenflashPage />);
    await scene();
    press(P.to_green);
    setSlider(P.warm, "0");
    await says(green("0.6", "0.22", "thin"));
    setSlider(P.warm, "1");
    setSlider(P.eye, "2");
    await says(green("0.6", "1.32", "tall"));
  });

  it("says that in haze the red sky covers the green", async () => {
    renderWithProviders(<GreenflashPage />);
    await scene();
    press(P.to_green);
    setSlider(P.haze, "0.05");
    await says(`${green("0.6", "0.90", "limit")} ${P.status.hazy}`);
  });

  it("lets the sun sink far more slowly at 65° in midsummer", async () => {
    renderWithProviders(<GreenflashPage />);
    await scene();
    setSlider(P.latitude, "65");
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.solstice })));
    await says(fill(P.status.red, { seconds: "81.7" }));
  });

  it("sets up Young's sunset at the equator, held at the green", async () => {
    renderWithProviders(<GreenflashPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.latitude)).toMatch(/^0\b/));
    await says(green("0.4", "1.32", "tall"));
  });

  it("previews the sunset, no controls", async () => {
    renderWithProviders(<GreenflashPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
