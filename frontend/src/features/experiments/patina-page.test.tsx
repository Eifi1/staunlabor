/**
 * The green copper roof's page against the engine's defaults (`src/test/experiments.ts`): the roof, the chart and the trick's bars, every
 * equation explained; the run to its end; the ages set by hand; the country where it never turns green; a historic roof's ratio; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PatinaPage, PatinaPreview } from "./patina-page";

const X = E.patina;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const roof = () => screen.findByRole("img", { name: X.view_roof });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const restart = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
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

describe("the green copper roof", () => {
  it("draws the roof, the chart and the bars, every equation explained, and waits with a new sheet", async () => {
    renderWithProviders(<PatinaPage />);
    expect(await roof()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_slower })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.fresh);
  });

  it("ages to its end, green and no longer growing", async () => {
    renderWithProviders(<PatinaPage />);
    await roof();
    restart();
    // However many frames the run loses at its start, after twenty-four seconds it has ended.
    passSeconds(24);
    await says(S.steady_green, { years: "300" });
  }, 180_000);

  it("is brown at twenty years and green at thirty-four in the town", async () => {
    renderWithProviders(<PatinaPage />);
    await roof();
    setSlider(X.play.years, "20");
    await says(S.brown, { years: "20", layer: "9.1", cover: "12", green: "34" });
    setSlider(X.play.years, "34");
    await says(S.green, { years: "34", coming: "0.29", washed: "0.15" });
  });

  it("stops short of green in the country, before and after its layer is done", async () => {
    renderWithProviders(<PatinaPage />);
    await roof();
    pick(X.play.places.country);
    setSlider(X.play.years, "10");
    await says(S.brown_never, { years: "10", layer: "1.6", cover: "12" });
    setSlider(X.play.years, "100");
    await says(S.steady_bare, { years: "100", layer: "1.7", cover: "12" });
  });

  it("gives no age beyond the three hundred years of its clock", async () => {
    renderWithProviders(<PatinaPage />);
    await roof();
    const beyond = plain(fill(X.play.beyond, { years: "300" }));
    expect(screen.queryByText(beyond)).not.toBeInTheDocument();
    pick(X.play.places.industry);
    expect(await screen.findByText(beyond)).toBeInTheDocument();
  });

  it("sets up a historic roof's ratio, green after twenty years", async () => {
    renderWithProviders(<PatinaPage />);
    await roof();
    await setUp(4);
    await says(S.green, { years: "20", coming: "0.34", washed: "0.15" });
    expect(sliderText(X.play.ratio)).toMatch(/^10\.6/);
  });

  it("stops for a number typed while it runs, and leaves it as it is typed", async () => {
    renderWithProviders(<PatinaPage />);
    await roof();
    restart();
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: new RegExp(`^${X.play.years}`) });
    act(() => field.focus());
    act(() => fireEvent.change(field, { target: { value: "9" } }));
    passSeconds(1);
    expect(field).toHaveValue("9");
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews the roof, no controls", async () => {
    renderWithProviders(<PatinaPreview paused />);
    expect(await roof()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
