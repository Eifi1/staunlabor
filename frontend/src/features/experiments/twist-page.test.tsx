/**
 * The twisting somersault's page against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the diver and the charts, every equation explained; the page's dive, which stops at two
 * twists; the arms back half a twist off, too late, so slow that the
 * body leans to the other side, and so slow that they hardly tilt the body; the check cases' "Set
 * it up"; and the preview.
 *
 * The words and the numbers do not wait for the dive: they stand from the first frame on.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { TwistPage, TwistPreview } from "./twist-page";

const M = E.twist;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: M.view_diver });
/** One of the page's status lines is this one. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the twisting somersault", () => {
  it("draws the diver and the charts, every equation explained, the twist stopped at two", async () => {
    renderWithProviders(<TwistPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_time })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_back })).toBeInTheDocument();
    // Three in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.stopped, { twists: "2.0" }));
  });

  it("tilts further half a twist off, and is still twisting where the water comes first", async () => {
    renderWithProviders(<TwistPage />);
    await scene();
    setSlider(M.play.back, "1.5");
    await says(fill(S.faster, { before: "7.5", after: "12.9" }));
    setSlider(M.play.back, "4");
    await says(fill(S.water, { twists: "3.3" }));
  });

  it("says that the body leans to the other side where a slow swing back overdoes it", async () => {
    renderWithProviders(<TwistPage />);
    await scene();
    setSlider(M.play.rate, "1.5");
    setSlider(M.play.swing, "0.3");
    setSlider(M.play.back, "1.5");
    await says(fill(S.other_side, { after: "5.3" }));
  });

  it("hardly tilts the body where the arms turn too little", async () => {
    renderWithProviders(<TwistPage />);
    await scene();
    setSlider(M.play.angle, "10");
    await says(S.barely);
  });

  it("sets up the check cases, the two quick swings half a twist apart among them", async () => {
    renderWithProviders(<TwistPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.faster, { before: "8.8", after: "17.0" }));
    // At the water, where the case's numbers stand.
    expect(screen.getByText("1.50 s")).toBeInTheDocument();
  });

  it("previews the diver in the air, no controls", async () => {
    renderWithProviders(<TwistPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText("0.50 s")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
