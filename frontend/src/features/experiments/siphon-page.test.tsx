/**
 * The siphon's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the views and every equation explained; the
 * empty hose that does nothing and the full one that runs; the crest too high,
 * the outlet too high; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SiphonPage, SiphonPreview } from "./siphon-page";
import { useTried } from "./tried";

const P = E.siphon;
const S = P.play.status;
/** A status line with its figures left open. */
const like = (line: string) =>
  new RegExp(
    `^${line
      .split(/\{\{\w+\}\}/)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("[\\d.]+")}$`,
  );
const said = (line: string) => screen.getAllByRole("status").some((e) => like(line).test(e.textContent ?? ""));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
/** Types the crest's height into its number box: its track is logarithmic, and its own input holds a position. */
const crestTo = (metres: string) => {
  const box = screen.getByRole("textbox", { name: `${P.play.crest} (m)` });
  fireEvent.change(box, { target: { value: metres } });
  fireEvent.blur(box);
};
const LONG = { timeout: 60_000 };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("uphill first, then down", () => {
  it("draws the views, every equation explained, and an empty hose in which nothing flows", async () => {
    renderWithProviders(<SiphonPage />);
    await scene();
    for (const name of [P.view_chart, P.view_wall, P.view_cup]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(said(S.empty)).toBe(true);
    expect(screen.getByText(P.chart.empty)).toBeInTheDocument();
    expect(sliderText(P.play.crest)).toMatch(/^0\.50/);
  });

  it("runs once it is filled", async () => {
    renderWithProviders(<SiphonPage />);
    await scene();
    press(P.play.fill);
    await waitFor(() => expect(said(S.runs)).toBe(true));
    expect(screen.getByRole("button", { name: P.play.fill })).toBeDisabled();
    expect(screen.queryByText(P.chart.empty)).not.toBeInTheDocument();
  });

  it("runs until the hose draws air", async () => {
    renderWithProviders(<SiphonPage />);
    await scene();
    // The lowest crest and the deepest outlet empty the tank the soonest.
    crestTo("0.2");
    setSlider(P.play.fall, 2);
    press(P.play.fill);
    await waitFor(() => expect(said(S.dry)).toBe(true), LONG);
  }, 180_000);

  it("parts over a crest of 12 m, and joins again below the limit", async () => {
    renderWithProviders(<SiphonPage />);
    await scene();
    press(P.play.fill);
    crestTo("12");
    await waitFor(() => expect(said(S.parts)).toBe(true));
    crestTo("5");
    await waitFor(() => expect(said(S.runs)).toBe(true));
  });

  it("runs back into the tank with its outlet over the water, and has to be filled again", async () => {
    renderWithProviders(<SiphonPage />);
    await scene();
    press(P.play.fill);
    setSlider(P.play.fall, -0.1);
    await waitFor(() => expect(said(S.back)).toBe(true));
    setSlider(P.play.fall, 0.4);
    // Lowered again it stays empty, and no longer says that its outlet is over the water.
    await waitFor(() => expect(said(S.empty)).toBe(true));
    expect(said(S.back)).toBe(false);
    expect(sliderText(P.play.fall)).toMatch(/^0\.40/);
    press(P.play.fill);
    await waitFor(() => expect(said(S.runs)).toBe(true));
  });

  it("sets up the chamber's waterfall and its parted column", async () => {
    renderWithProviders(<SiphonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(said(S.boils)).toBe(true));
    expect(sliderText(P.play.crest)).toMatch(/^1\.52/);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(said(S.parts)).toBe(true));
  });

  it("previews the tank running empty, no controls", async () => {
    renderWithProviders(<SiphonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
