/**
 * The hammer thrower's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained, open on the moment of letting go; the turns by hand and by Run; the centre of mass that
 * stays where it is at every speed and moves with the thrower's mass; the women's hammer and another number of turns; a check
 * case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HammerthrowPage, HammerthrowPreview } from "./hammerthrow-page";

const X = E.hammerthrow;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** The label writes a hard space before the unit; the query reads the page's text with plain ones. */
const behind = (cm: string) => screen.getByText(fill(X.scene.behind, { cm }).replaceAll("\u00a0", " "));
const END = fill(P.status.end, { speed: "28.0", pull: "3,348", weights: "3.1", far: "81.4" });
const START = fill(P.status.start, { speed: "14.0", pull: "837", weights: "0.8" });

beforeEach(() => {
  mockExperiments();
});

describe("the thrower as a counterweight", () => {
  it("opens on the moment of letting go, three drawings, every equation explained", async () => {
    renderWithProviders(<HammerthrowPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(END);
    expect(behind("11.2")).toBeInTheDocument();
    expect(screen.getByText(fill(X.trick.standing, { deg: "72" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.trick.turning, { deg: "6" }))).toBeInTheDocument();
  });

  it("turned back by hand, pulls less and leaves the centre of mass where it is", async () => {
    renderWithProviders(<HammerthrowPage />);
    await scene();
    setSlider(P.turned, 2);
    expect(status()).toContain(fill(P.status.turning, { turned: "2.0", speed: "22.1", pull: "2,093", weights: "1.9" }));
    expect(behind("11.2")).toBeInTheDocument();
    setSlider(P.turned, 0);
    expect(status()).toContain(START);
    expect(behind("11.2")).toBeInTheDocument();
  });

  it("puts a lighter thrower's centre of mass further back, and a slower ball's nowhere else", async () => {
    renderWithProviders(<HammerthrowPage />);
    await scene();
    setSlider(P.release, 20);
    expect(behind("11.2")).toBeInTheDocument();
    setSlider(P.mass, 60);
    expect(behind("20.6")).toBeInTheDocument();
  });

  it("takes the women's hammer and a fifth turn, still at the end", async () => {
    renderWithProviders(<HammerthrowPage />);
    await scene();
    pick(P.hammers.women);
    expect(behind("6.2")).toBeInTheDocument();
    pick("5");
    expect(sliderText(P.turned)).toMatch(/^5\b/);
    expect(status()).toContain(fill(P.status.end, { speed: "28.0", pull: "1,845", weights: "1.7", far: "81.4" }));
  });

  it("runs from the first turn to the release, and goes back to the start", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<HammerthrowPage />);
      await scene();
      press("Start");
      expect(status()).toContain(START);
      // Two seconds at a quarter of the pace.
      for (let k = 0; k < 700; k += 1) act(() => void vi.advanceTimersByTime(16));
      expect(status()).toContain(END);
      expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
      press(PLAY.restart);
      expect(status()).toContain(START);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets the women of the thesis up", async () => {
    renderWithProviders(<HammerthrowPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(screen.getByRole("radio", { name: P.hammers.women })).toBeChecked();
    expect(sliderText(P.release)).toMatch(/^24\.1/);
    expect(status()).toContain(fill(P.status.end, { speed: "24.1", pull: "1,367", weights: "1.4", far: "60.7" }));
  });

  it("previews the turns, no controls", async () => {
    renderWithProviders(<HammerthrowPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
