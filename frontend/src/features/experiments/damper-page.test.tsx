/**
 * The ball in the tower's page against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the bare tower at first; the
 * ball hung in it; put out of tune and tuned again; the worst wind; the check cases' "Set it up";
 * the run, which brings the bare sway down; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom every
 * change is shown settled.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DamperPage, DamperPreview } from "./damper-page";
import { useTried } from "./tried";

const D = E.damper;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: D.view_scene });
/** The play's status line among the page's (the notice that nobody has checked it is one too). */
const status = () => {
  const lines = screen.getAllByRole("status");
  return (
    lines.find((line) => line.textContent?.includes("cm") || line.textContent === D.play.status.endless) ?? lines[0]
  );
};
const says = (line: string) => waitFor(() => expect(status()).toHaveTextContent(line));

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the ball in the tower", () => {
  it("draws the tower, the last minute and the curves, every equation explained, the tower bare at first", async () => {
    renderWithProviders(<DamperPage />);
    await scene();
    for (const name of [D.view_trace, D.view_response, D.view_lag, D.view_points]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(D.play.status.bare, { bare: "50.0" }));
    expect(screen.queryByTestId("ball")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: D.play.tune })).toBeDisabled();
  });

  it("calms the tower with the ball, less so out of tune, and is tuned again at a press", async () => {
    renderWithProviders(<DamperPage />);
    await scene();
    click(D.play.hang);
    expect(screen.getByTestId("ball")).toBeInTheDocument();
    await says(fill(D.play.status.less, { house: "9.8", bare: "50.0" }));
    setSlider(D.play.rope, "20");
    await waitFor(() => expect(sliderText(D.play.rope)).toMatch(/^20\.00/));
    click(D.play.worst_wind);
    await waitFor(() => expect(status()).toHaveTextContent("41"));
    click(D.play.tune);
    await waitFor(() => expect(sliderText(D.play.rope)).toMatch(/^11\.26/));
    click(D.play.in_beat);
    // The best pistons are 6.1 %, not the start's 6: a shade more here, less in the worst wind.
    await says(fill(D.play.status.less, { house: "9.9", bare: "50.0" }));
    click(D.play.take_out);
    await says(fill(D.play.status.bare, { bare: "50.0" }));
  });

  it("says where the ball does harm, where it saves, and where nothing brakes", async () => {
    renderWithProviders(<DamperPage />);
    await scene();
    click(D.play.hang);
    setSlider(D.play.pistons, "0");
    await waitFor(() => expect(sliderText(D.play.pistons)).toMatch(/^0/));
    click(D.play.worst_wind);
    await waitFor(() => expect(status()).toHaveTextContent(D.play.status.no_help.split("{{house}}")[0]));
    setSlider(D.play.own, "0");
    click(D.play.in_beat);
    await waitFor(() => expect(status()).toHaveTextContent(D.play.status.saved.split("{{house}}")[0]));
    click(D.play.take_out);
    await says(D.play.status.endless);
  });

  it("sets up its check cases, the bare tower and the one that stands still", async () => {
    renderWithProviders(<DamperPage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons()[1]));
    await waitFor(() => expect(screen.getByTestId("ball")).toBeInTheDocument());
    act(() => fireEvent.click(buttons()[0]));
    await waitFor(() => expect(screen.queryByTestId("ball")).not.toBeInTheDocument());
    act(() => fireEvent.click(buttons()[4]));
    await waitFor(() => expect(status()).toHaveTextContent("0.0"));
  });

  it("swings on as it runs", async () => {
    reduceMotion(false);
    renderWithProviders(<DamperPage />);
    await scene();
    click(D.play.hang);
    const before = screen.getByTestId("ball").getAttribute("cx");
    await waitFor(() => expect(screen.getByTestId("ball").getAttribute("cx")).not.toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("previews the swaying tower, bare at first", async () => {
    renderWithProviders(<DamperPreview paused />);
    await scene();
    expect(screen.queryByTestId("ball")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
