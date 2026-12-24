/**
 * The page "The tone that carries a drop" against a mocked engine whose defaults are the
 * real engine's (`src/test/experiments.ts`): the drawings, every equation explained; the
 * drop at 165 dB; the softest and the loudest level by their buttons, and past them; a
 * smaller drop, mercury, and one too large for the model; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SoundliftPage, SoundliftPreview } from "./soundlift-page";
import { useTried } from "./tried";

const M = E.soundlift;
const P = M.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const scene = () => screen.findByRole("img", { name: M.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the tone that carries a drop", () => {
  it("draws the drop, the two limits and the shape, every equation explained", async () => {
    renderWithProviders(<SoundliftPage />);
    await scene();
    for (const name of [M.view_window, M.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(
      fill(S.floats, { aspect: "1.41", width: "1.68", height: "1.19", least: "155.8", most: "167.5" }),
    );
    expect(screen.queryByRole("button", { name: E.frame.show })).not.toBeInTheDocument();
  });

  it("finds the softest and the loudest level, and lets the drop go past them", async () => {
    renderWithProviders(<SoundliftPage />);
    await scene();
    press(P.softest);
    await waitFor(() => expect(sliderText(P.level)).toMatch(/^155\.8\b/));
    expect(status()).toMatch(/1\.03/);
    setSlider(P.level, "155.7");
    await waitFor(() => expect(status()).toBe(fill(S.falls, { share: "98", least: "155.8" })));
    press(P.loudest);
    await waitFor(() => expect(sliderText(P.level)).toMatch(/^167\.5\b/));
    expect(status()).toMatch(/3\.49/);
    setSlider(P.level, "167.6");
    await waitFor(() => expect(status()).toBe(fill(S.bursts, { most: "167.5" })));
    expect(screen.getAllByText(P.bursts_note).length).toBeGreaterThan(0);
  });

  it("shifts the limits with the size and the liquid, and says where the model is rough", async () => {
    renderWithProviders(<SoundliftPage />);
    await scene();
    setSlider(P.diameter, "3");
    await waitFor(() => expect(status()).toBe(`${fill(S.bursts, { most: "164.5" })} ${S.rough}`));
    setSlider(P.diameter, "1.5");
    act(() => fireEvent.change(screen.getByRole("combobox", { name: P.liquid }), { target: { value: "mercury" } }));
    await waitFor(() => expect(status()).toBe(fill(S.falls, { share: "62", least: "167.0" })));
  });

  it("sets up the drop at its last shape, and the one twice as wide as high", async () => {
    renderWithProviders(<SoundliftPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toMatch(/2\.00/));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toMatch(/3\.7\d/));
  });

  it("previews the drop, no controls", async () => {
    renderWithProviders(<SoundliftPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
