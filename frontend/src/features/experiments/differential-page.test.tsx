/**
 * The differential's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the trick's two drawings,
 * every equation explained; the bend to the right, to the left, straight on and
 * locked; a wheel on ice that spins while the other stands, the lock that gets
 * the car up, both wheels spinning; the way the wheels have rolled; the check
 * cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DifferentialPage, DifferentialPreview } from "./differential-page";
import { useTried } from "./tried";

const D = E.differential;
const S = D.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (line: string) => waitFor(() => expect(screen.getByText(line)).toBeInTheDocument());
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: D.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the differential", () => {
  it("draws the car, the gears and the trick, every equation explained, in a right-hand bend", async () => {
    renderWithProviders(<DifferentialPage />);
    await scene();
    expect(screen.getByRole("img", { name: D.view_trick })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: D.view_chart })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(`${fill(S.way_right, { radius: "7.4", outer: "11.0", inner: "9.0" })} ${S.evens}`);
    expect(screen.getByText(D.model.bend_numbers)).toBeInTheDocument();
    expect(screen.getByText(D.model.ice_numbers)).toBeInTheDocument();
  });

  it("turns the other way, goes straight on, and slips when locked", async () => {
    renderWithProviders(<DifferentialPage />);
    await scene();
    pick(D.play.axle_locked);
    await says(
      `${fill(S.way_right, { radius: "7.4", outer: "11.0", inner: "9.0" })} ${fill(S.scrubs, { scrub: "10" })}`,
    );
    setSlider(D.play.steer, -32);
    await says(
      `${fill(S.way_left, { radius: "4.3", outer: "11.7", inner: "8.3" })} ${fill(S.scrubs, { scrub: "17" })}`,
    );
    setSlider(D.play.steer, 0);
    await says(S.straight);
    expect(screen.getByText(D.play.no_circle)).toBeInTheDocument();
  });

  it("stands with a wheel on ice, and drives once the differential is locked", async () => {
    renderWithProviders(<DifferentialPage />);
    await scene();
    pick(D.play.scene_ice);
    await says(fill(S.left_spins, { most: "683", need: "1,366" }));
    pick(D.play.ice_right);
    await says(fill(S.right_spins, { most: "683", need: "1,366" }));
    pick(D.play.axle_locked);
    await says(fill(S.climbs, { most: "3,415", need: "1,366" }));
    pick(D.play.ice_both);
    await says(fill(S.both_spin, { most: "683", need: "1,366" }));
    setSlider(D.play.slope, 0);
    await says(S.level);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<DifferentialPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(D.play.slope)).toMatch(/^25\b/));
    expect(screen.getByRole("radio", { name: D.play.axle_locked })).toBeChecked();
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(D.play.steer)).toMatch(/^32\b/));
    expect(screen.getByRole("radio", { name: D.play.axle_open })).toBeChecked();
  });

  it("previews the car being steered, no controls", async () => {
    renderWithProviders(<DifferentialPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
