/**
 * The sweet spot's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the views and every equation explained;
 * the grip thrown back by a blow near the tip; the two buttons that spare it
 * the one or the other; a hand's weight that moves the first spot; no such spot
 * on the rod; the check cases' "Set it up"; and the preview.
 */
import { describe, beforeEach, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SweetspotPage, SweetspotPreview } from "./sweetspot-page";
import { useTried } from "./tried";

const P = E.sweetspot;
const S = P.play.status;
const fill = (line: string, v: string) => line.replaceAll("{{v}}", v);
const says = (first: string, second: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(`${first} ${second}`),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("where the blow does not sting", () => {
  it("draws the views, every equation explained, and the grip thrown back by a blow near the tip", async () => {
    renderWithProviders(<SweetspotPage />);
    await scene();
    for (const name of [P.view_chart, P.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, four in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(fill(S.against, "4.15"), fill(S.buzzes, "6.52"));
  });

  it("spares the hand the throw on the one spot and the quiver on the other", async () => {
    renderWithProviders(<SweetspotPage />);
    await scene();
    press(P.play.to_percussion);
    await says(S.still, fill(S.buzzes, "3.64"));
    expect(sliderText(P.play.hit)).toMatch(/^48\.7/);
    press(P.play.to_node);
    await says(fill(S.against, "1.72"), S.quiet);
    expect(sliderText(P.play.hit)).toMatch(/^55\.9/);
    setSlider(P.play.hit, 36);
    await says(fill(S.with, "3.05"), fill(S.buzzes, "6.46"));
  });

  it("moves the first spot towards the handle with a hand's weight, and takes it off again", async () => {
    renderWithProviders(<SweetspotPage />);
    await scene();
    press(P.play.hand_on);
    await waitFor(() => expect(sliderText(P.play.weight)).toMatch(/^500/));
    press(P.play.to_percussion);
    await waitFor(() => expect(sliderText(P.play.hit)).toMatch(/^41\.1/));
    press(P.play.hand_off);
    await waitFor(() => expect(sliderText(P.play.weight)).toMatch(/^0/));
  });

  it("says so where no place on the rod spares the hand the throw", async () => {
    renderWithProviders(<SweetspotPage />);
    await scene();
    setSlider(P.play.weight, 500);
    setSlider(P.play.weight_at, 0);
    setSlider(P.play.grip, 20);
    await waitFor(() => expect(screen.getByText(P.play.off_rod)).toBeInTheDocument());
    expect(screen.getByText(P.play.no_swing)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.play.to_percussion })).toBeDisabled();
  });

  it("sets up the textbook's rod, held at its end and struck two thirds along", async () => {
    renderWithProviders(<SweetspotPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.play.hit)).toMatch(/^48\.0/));
    expect(sliderText(P.play.grip)).toMatch(/^0\.0/);
  });

  it("previews the struck rod, no controls", async () => {
    renderWithProviders(<SweetspotPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
