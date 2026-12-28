/**
 * The page on the sea's salt against the engine's defaults (`src/test/experiments.ts`): the sea, the chart and the bars, every equation
 * explained; the run to its end; the times set by hand; the sea that loses nothing, up to brine; today's sea with less, more and no salt from
 * the rivers; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SeasaltPage, SeasaltPreview } from "./seasalt-page";

const X = E.seasalt;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}, clock?: string) => {
  const joly = clock === undefined ? "" : ` ${fill(S.clock, { clock })}`;
  return waitFor(() => expect(lines()).toContain(plain(fill(line, values) + joly)));
};
const sea = () => screen.findByRole("img", { name: X.view_sea });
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

describe("where the sea's salt comes from", () => {
  it("draws the sea, the chart and the bars, every equation explained, and waits with a fresh sea", async () => {
    renderWithProviders(<SeasaltPage />);
    expect(await sea()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_stay })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.fresh);
  });

  it("runs to its end, where the sea hardly changes and Joly's rule has stopped at 71 million years", async () => {
    renderWithProviders(<SeasaltPage />);
    await sea();
    restart();
    // However many frames the run loses at its start, after twenty-nine seconds it has ended.
    passSeconds(29);
    await says(S.level, { age: "500", salt: "34.8" }, "71");
  }, 180_000);

  it("fills ever more slowly", async () => {
    renderWithProviders(<SeasaltPage />);
    await sea();
    setSlider(X.play.age, "10");
    await says(S.rises, { age: "10", salt: "6.3" }, "9.3");
    setSlider(X.play.age, "100");
    await says(S.rises, { age: "100", salt: "24.7" }, "53");
  });

  it("keeps all its salt when told to, where Joly's rule is right, until no more dissolves", async () => {
    renderWithProviders(<SeasaltPage />);
    await sea();
    pick(X.play.losses.none);
    setSlider(X.play.age, "72");
    await says(S.kept, { age: "72", salt: "178.8" }, "72");
    setSlider(X.play.age, "200");
    await says(S.brine, { age: "200", salt: "497", most: "360" }, "200");
  });

  it("lets today's sea follow the rivers", async () => {
    renderWithProviders(<SeasaltPage />);
    await sea();
    pick(X.play.starts.today);
    await says(S.today, { salt: "35.0" });
    setSlider(X.play.age, "100");
    await says(S.level, { age: "100", salt: "35.0" });
    setSlider(X.play.rivers, "0");
    await says(S.falls, { age: "100", salt: "10.3" });
    pick(X.play.losses.none);
    await says(S.still, { age: "100", salt: "35.0" });
    pick(X.play.starts.fresh);
    await says(S.dry);
  });

  it("calls the sea settled only when its salt is near its end, not when the lime is", async () => {
    renderWithProviders(<SeasaltPage />);
    await sea();
    pick(X.play.starts.today);
    setSlider(X.play.rivers, "1.1");
    setSlider(X.play.age, "100");
    await says(S.rises, { age: "100", salt: "37.5" });
    setSlider(X.play.age, "300");
    await says(S.level, { age: "300", salt: "38.4" });
    setSlider(X.play.rivers, "0.9");
    await says(S.level, { age: "300", salt: "31.6" });
    setSlider(X.play.age, "100");
    await says(S.falls, { age: "100", salt: "32.5" });
  });

  it("sets up the old sea that shows only seventy million years", async () => {
    renderWithProviders(<SeasaltPage />);
    await sea();
    await setUp(4);
    await says(S.rises, { age: "300", salt: "33.7" }, "70");
    expect(sliderText(X.play.age)).toMatch(/^300/);
  });

  it("stops for a number typed while it runs, and leaves it as it is typed", async () => {
    renderWithProviders(<SeasaltPage />);
    await sea();
    restart();
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: new RegExp(`^${X.play.age}`) });
    act(() => field.focus());
    act(() => fireEvent.change(field, { target: { value: "9" } }));
    passSeconds(1);
    expect(field).toHaveValue("9");
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews the sea, no controls", async () => {
    renderWithProviders(<SeasaltPreview paused />);
    expect(await sea()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
