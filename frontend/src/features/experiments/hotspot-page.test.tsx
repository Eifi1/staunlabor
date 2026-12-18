/**
 * The mirror's hot spot's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the side view, the mirror as the hand
 * sees it, the light along the line and the trick, every equation explained;
 * the start's hand in the focus, 33 W/m² and 1.1 % of the mirror aglow; the
 * hottest point's 1269 W/m², as 17 cm before the lamp; the sun's 11.57 MW/m²;
 * the lamp inside the focus with no image; the check cases' "Set it up"; and
 * the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HotspotPage, HotspotPreview } from "./hotspot-page";
import { useTried } from "./tried";

const H = E.hotspot;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: where the hand is and what it gets. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" m "))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const said = (z: string, e: string, share: string, feel: keyof typeof H.play.feel) =>
  fill(H.play.status.hand, { z, e, share, feel: H.play.feel[feel] });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the mirror's hot spot", () => {
  it("draws the mirror from the side and from the hand, the light along the line and the trick, every equation explained", async () => {
    renderWithProviders(<HotspotPage />);
    expect(await screen.findByRole("group", { name: H.view_side })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: H.view_glow })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: H.view_profile })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: H.view_trick })).toBeInTheDocument();
    // Eight in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    // The hand starts in the focus: 33 W/m², 1.1 % of the mirror aglow.
    expect(status()).toBe(said("1.00", "33 W/m²", "1.1", "cool"));
    expect(sliderText(H.play.hand)).toMatch(/^1\.00\b/);
    expect(screen.getByText(H.model.etendue)).toBeInTheDocument();
    expect(screen.getByText(H.sweet.numbers)).toBeInTheDocument();
    // The image 1.5 m out, the spot 6.25 cm across, the hottest point 1.43 m.
    expect(screen.getByText("1.50")).toBeInTheDocument();
    expect(screen.getByText("6.25")).toBeInTheDocument();
    expect(screen.getByText("1.43")).toBeInTheDocument();
  });

  it("puts the hand into the hottest point: 1269 W/m², the whole mirror aglow, as 17 cm before the lamp", async () => {
    renderWithProviders(<HotspotPage />);
    await screen.findByRole("group", { name: H.view_side });
    press(H.play.to_spot);
    await waitFor(() => expect(status()).toBe(said("1.43", "1,269 W/m²", "100", "warm")));
    expect(screen.getByText("17")).toBeInTheDocument();
    expect(screen.getByText("96")).toBeInTheDocument();
    press(H.play.to_focus);
    await waitFor(() => expect(status()).toBe(said("1.00", "33 W/m²", "1.1", "cool")));
  });

  it("lets the sun in: 11.57 MW/m² in the focus, which hurts at once", async () => {
    renderWithProviders(<HotspotPage />);
    await screen.findByRole("group", { name: H.view_side });
    pick(H.play.sun);
    await waitFor(() => expect(status()).toBe(said("1.00", "11.57 MW/m²", "100", "pain0")));
    expect(screen.queryByRole("slider", { name: H.play.distance })).not.toBeInTheDocument();
    pick(H.play.lamp);
    await waitFor(() => expect(status()).toContain("33 W/m²"));
  });

  it("with the lamp inside the focus forms no image and has no hottest point to go to", async () => {
    renderWithProviders(<HotspotPage />);
    await screen.findByRole("group", { name: H.view_side });
    setSlider(H.play.distance, "0.8");
    await waitFor(() => expect(screen.getAllByText(H.play.none).length).toBeGreaterThan(0));
    expect(screen.getByRole("button", { name: H.play.to_spot })).toBeDisabled();
    setSlider(H.play.distance, "3");
    await waitFor(() => expect(screen.getByRole("button", { name: H.play.to_spot })).toBeEnabled());
  });

  it("sets up the image's case, the focus's and the sun's", async () => {
    renderWithProviders(<HotspotPage />);
    await screen.findByRole("group", { name: H.view_side });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(said("1.50", "1,163 W/m²", "100", "warm")));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain("11.57 MW/m²"));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(said("1.00", "33 W/m²", "1.1", "cool")));
  });

  it("previews the side view as the hand sweeps through the hot spot, no controls", async () => {
    renderWithProviders(<HotspotPreview paused />);
    expect(await screen.findByRole("img", { name: H.view_side })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
