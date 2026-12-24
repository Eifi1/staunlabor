/**
 * The hammer's page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the views, every equation explained; the five verdicts; the check cases' "Set it up"; the blow, which
 * moves the heads; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HammerPage, HammerPreview } from "./hammer-page";
import { useTried } from "./tried";

const H = E.hammer;
const STATUS = H.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: H.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the hammer", () => {
  it("draws the two heads, the force and the trick, every equation explained", async () => {
    renderWithProviders(<HammerPage />);
    await scene();
    for (const name of [H.view_force, H.view_share]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(fill(STATUS.still, { solid: "3.0" }));
  });

  it("says what became of the kick: with no shot, too little, too much, and shot that lands too early", async () => {
    renderWithProviders(<HammerPage />);
    await scene();
    setSlider(H.play.share, "0");
    await says(fill(STATUS.solid, { speed: "3.0" }));
    expect(screen.queryByTestId("shot")).not.toBeInTheDocument();
    setSlider(H.play.share, "20");
    await says(fill(STATUS.kick, { speed: "1.4", solid: "3.0" }));
    setSlider(H.play.share, "70");
    await says(fill(STATUS.second, { speed: "1.6", ms: "2.7" }));
    setSlider(H.play.share, "37");
    setSlider(H.play.gap, "2");
    pick(H.play.face_rubber);
    await says(fill(STATUS.early, { speed: "2.8", solid: "3.0" }));
  });

  it("sets up its check cases, the claw hammer and the plastic face", async () => {
    renderWithProviders(<HammerPage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons()).toHaveLength(6);
    act(() => fireEvent.click(buttons()[0]));
    await waitFor(() => expect(sliderText(H.play.share)).toMatch(/^0/));
    expect(sliderText(H.play.back)).toMatch(/^90/);
    act(() => fireEvent.click(buttons()[4]));
    await waitFor(() => expect(screen.getByRole("radio", { name: H.play.face_plastic })).toBeChecked());
  });

  it("moves the heads once it strikes", async () => {
    renderWithProviders(<HammerPage />);
    await scene();
    const lifted = screen.getByTestId("head-solid").getAttribute("data-way");
    act(() => fireEvent.click(screen.getByRole("button", { name: H.play.strike })));
    await waitFor(() => expect(screen.getByTestId("head-solid").getAttribute("data-way")).not.toBe(lifted), {
      timeout: 60_000,
    });
  }, 180_000);

  it("previews the hammers without a button", async () => {
    renderWithProviders(<HammerPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
