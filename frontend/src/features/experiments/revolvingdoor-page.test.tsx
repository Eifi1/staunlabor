/**
 * The two doors' page against the engine's defaults (`src/test/experiments.ts`): the doors, the chart and the measured points, every equation
 * explained; every sentence of the status line at a setting that gives it; the opening that is shut below its lowest height; the air counted as
 * the clock runs; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RevolvingdoorPage, RevolvingdoorPreview } from "./revolvingdoor-page";

const X = E.revolvingdoor;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const doors = () => screen.findByRole("img", { name: X.view_doors });
/** The two figures of cold air under the doors: the swing door's and the revolving one's. */
const volumes = async () =>
  [...(await doors()).querySelectorAll("text")].map((text) => plain(text.textContent)).filter((s) => s.endsWith(" m³"));
const restart = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  for (let i = 0; i < length * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the revolving door keeps the heat", () => {
  it("draws the doors, the chart and the measured points, every equation explained", async () => {
    renderWithProviders(<RevolvingdoorPage />);
    expect(await doors()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByLabelText(X.view_measured)).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.saves, { people: "5", swing: "26.8", revolving: "4.4", difference: "22.4" });
  });

  it("counts the cold air up to one person's whole passage", async () => {
    renderWithProviders(<RevolvingdoorPage />);
    await doors();
    restart();
    // The passage takes 9.4 s and the doors rest for two: ten and a half seconds in, whatever frames the start loses.
    passSeconds(10.5);
    expect(await volumes()).toEqual(["12.4 m³", "2.0 m³"]);
  }, 180_000);

  it("saves little in a tight house, and nothing where the leaf shuts at once", async () => {
    renderWithProviders(<RevolvingdoorPage />);
    await doors();
    setSlider(X.play.shaft_m, "0");
    await says(S.saves, { people: "5", swing: "6.1", revolving: "4.4", difference: "1.7" });
    setSlider(X.play.hold_s, "0");
    await says(S.alike, { people: "5", swing: "4.3", revolving: "4.4" });
    setSlider(X.play.rpm, "2");
    await says(S.costs, { people: "5", swing: "4.3", revolving: "5.6", difference: "1.3" });
  });

  it("lets those wait who do not fit in", async () => {
    renderWithProviders(<RevolvingdoorPage />);
    await doors();
    setSlider(X.play.rpm, "2");
    setSlider(X.play.people_min, "9");
    await says(S.queue, { people: "9", capacity: "8" });
  });

  it("has no opening below three metres", async () => {
    renderWithProviders(<RevolvingdoorPage />);
    await doors();
    setSlider(X.play.shaft_m, "2");
    await waitFor(() => expect(sliderText(X.play.shaft_m)).toMatch(/^3\b/));
    setSlider(X.play.shaft_m, "1");
    await waitFor(() => expect(sliderText(X.play.shaft_m)).toMatch(/^0\b/));
  });

  it("sets up Schutrum's door", async () => {
    renderWithProviders(<RevolvingdoorPage />);
    await doors();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(X.play.people_min)).toMatch(/^20\b/));
    expect(sliderText(X.play.shaft_m)).toMatch(/^0\b/);
  });

  it("previews the doors, no controls", async () => {
    renderWithProviders(<RevolvingdoorPreview paused />);
    expect(await doors()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
