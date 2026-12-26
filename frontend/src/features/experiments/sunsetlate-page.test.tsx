/**
 * The page of the Sun that has already set, against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; both Suns up at first; the image on the sea while the Sun itself has gone; the image gone
 * too; the days near the polar circle on which only the air makes a night bright or a noon light; the check cases' "Set it up";
 * the preview.
 *
 * Read for a reader who asked for reduced motion, for whom Run goes straight to the touch, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SunsetlatePage, SunsetlatePreview } from "./sunsetlate-page";

const X = E.sunsetlate;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const at = (line: string, degrees: number) => fill(line, { at: formatNumber(degrees, 1, "en") });
const after = (line: string, minutes: string, seconds: string) =>
  fill(line, { time: fill(P.minutes, { minutes, seconds }) });
const TOUCH = `${S.touch} ${fill(S.since, { time: fill(P.seconds, { seconds: "15" }) })}`;
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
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

describe("the Sun that has already set", () => {
  it("draws the Sun and its image, both up at first, every equation explained", async () => {
    renderWithProviders(<SunsetlatePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_ray })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    await says(S.up);
  });

  it("has the Sun gone for 15 seconds as its image touches the sea", async () => {
    renderWithProviders(<SunsetlatePage />);
    await scene();
    press(PLAY.start);
    await says(TOUCH);
    setSlider(P.height, "0");
    await says(S.dips);
    press(P.to_touch);
    await says(TOUCH);
  });

  it("lets the image go 3 min 22 s after the Sun at 47°", async () => {
    renderWithProviders(<SunsetlatePage />);
    await scene();
    setSlider(P.height, "-55");
    await says(`${S.gone} ${after(S.late, "3", "22")}`);
  });

  it("shows the Sun all night at 66° in midsummer, though it has truly set", async () => {
    renderWithProviders(<SunsetlatePage />);
    await scene();
    choose(P.summer);
    setSlider(P.latitude, "66");
    setSlider(P.height, "-60");
    await says(`${S.under} ${after(S.since, "38", "0")} ${at(S.lowest, -0.6)} ${S.air_night}`);
  });

  it("shows the Sun at noon at 67° in midwinter, though it does not truly rise, and never at 70°", async () => {
    renderWithProviders(<SunsetlatePage />);
    await scene();
    choose(P.winter);
    setSlider(P.latitude, "67");
    await says(`${S.under} ${S.air_day} ${at(S.highest, -0.4)}`);
    setSlider(P.latitude, "70");
    await says(at(S.night, -3.4));
    // The Sun is below the frame there: the drawing says how far instead of standing empty.
    expect(await scene()).toHaveTextContent("−3.4°");
    expect(screen.getByRole("button", { name: P.to_touch })).toBeDisabled();
  });

  it("sets up the sunset at the equator, the image touching the sea", async () => {
    renderWithProviders(<SunsetlatePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.latitude)).toMatch(/^0\b/));
    await says(`${S.touch} ${fill(S.since, { time: fill(P.seconds, { seconds: "10" }) })}`);
  });

  it("previews the sunset, no controls", async () => {
    renderWithProviders(<SunsetlatePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
