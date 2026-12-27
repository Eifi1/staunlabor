/**
 * The page "It stands still and yet it turns" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the measured best greys and what the model
 * says of them; swapped, equal and balancing greys, a straight and an accelerating curve; the picture gone for a
 * moment and back; the wheels really turned and stopped; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DriftillusionPage, DriftillusionPreview } from "./driftillusion-page";

const D = E.driftillusion;
const P = D.play;
const fill = (line: string, first: string, second: string) =>
  line.replace("{{first}}", first).replace("{{second}}", second);
const status = () => document.querySelector("p[role=status]")?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const wheels = () => screen.findByRole("img", { name: D.view_wheels });

beforeEach(() => {
  mockExperiments();
});

describe("the still picture that seems to turn", () => {
  it("starts with the measured best greys, still, every equation explained", async () => {
    renderWithProviders(<DriftillusionPage />);
    await wheels();
    expect(screen.getByRole("img", { name: D.view_map })).toBeInTheDocument();
    expect(status()).toBe(fill(P.status.along, "20", "60"));
    expect(screen.getByText(P.caption_still)).toBeInTheDocument();
    const row = within(screen.getByRole("img", { name: D.view_row }));
    for (const number of ["−0.10", "−0.40", "0.20", "0.30", "−0.70"]) expect(row.getByText(number)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("turns the other way with the greys swapped, and not at all where they are equal or balance", async () => {
    renderWithProviders(<DriftillusionPage />);
    await wheels();
    press(P.swap);
    expect(status()).toBe(fill(P.status.against, "60", "20"));
    setSlider(P.first, 20);
    await waitFor(() => expect(status()).toBe(P.status.equal));
    setSlider(P.second, 80);
    await waitFor(() => expect(status()).toBe(P.status.balanced));
  });

  it("says nothing with a straight curve, and the opposite with an accelerating one", async () => {
    renderWithProviders(<DriftillusionPage />);
    await wheels();
    pick(P.curves.straight);
    expect(status()).toBe(P.status.straight);
    expect(screen.getByRole("slider", { name: P.steepness })).toBeDisabled();
    pick(P.curves.accelerating);
    expect(status()).toBe(fill(P.status.against, "20", "60"));
  });

  it("lets the picture vanish for a moment and brings it back", { timeout: 180_000 }, async () => {
    renderWithProviders(<DriftillusionPage />);
    await wheels();
    press(P.blink);
    expect(screen.getByRole("img", { name: D.view_gone })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.blink })).toBeDisabled();
    await waitFor(() => expect(screen.getByRole("img", { name: D.view_wheels })).toBeInTheDocument(), {
      timeout: 60_000,
    });
    await waitFor(() => expect(screen.getByRole("button", { name: P.blink })).toBeEnabled(), { timeout: 60_000 });
  });

  it("really turns the wheels only when started, and says so", async () => {
    renderWithProviders(<DriftillusionPage />);
    await wheels();
    press(PLAY.start);
    expect(screen.getByText(P.caption_turning)).toBeInTheDocument();
    press(PLAY.pause);
    expect(screen.getByText(P.caption_still)).toBeInTheDocument();
  });

  it("sets up the measured opposite pair and the straight curve of the examples", async () => {
    renderWithProviders(<DriftillusionPage />);
    await wheels();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toBe(fill(P.status.against, "70", "95"));
    expect(sliderText(P.first)).toMatch(/^70\b/);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toBe(P.status.straight);
  });

  it("previews the wheels, no controls", async () => {
    renderWithProviders(<DriftillusionPreview paused />);
    expect(await wheels()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
