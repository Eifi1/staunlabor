/**
 * The swing ride, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the scene, the forces
 * and the trick's chart, every equation explained; the angle that stays as the weights change and moves with the rate and the hooks; the
 * ride at rest and nearly so; a check's "Set it up"; the run and the restart; the preview.
 *
 * Read for a reader who asked for reduced motion: the ride waits for Run, no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChairoplanePage, ChairoplanePreview } from "./chairoplane-page";

const X = E.chairoplane;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(
    plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)),
  );

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the swing ride", () => {
  it("draws the ride, the forces and the chart, every equation explained, both riders at one angle", async () => {
    renderWithProviders(<ChairoplanePage />);
    expect(await scene()).toHaveTextContent(`${X.scene.child}: 51.5°${X.scene.adult}: 51.5°`);
    expect(screen.getByRole("img", { name: X.view_forces })).toHaveTextContent(X.scene.adult);
    expect(screen.getByRole("img", { name: X.view_chart })).toHaveTextContent("28.7°51.5°65.5°");
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.lean, { angle: "51.5", child: "30", adult: "90" });
  });

  it("keeps the angle whatever the riders weigh", async () => {
    renderWithProviders(<ChairoplanePage />);
    await scene();
    setSlider(P.adult_kg, 120);
    setSlider(P.child_kg, 10);
    says(P.status.lean, { angle: "51.5", child: "10", adult: "120" });
    setSlider(P.child_kg, 60);
    setSlider(P.adult_kg, 40);
    says(P.status.lean, { angle: "51.5", child: "60", adult: "40" });
  });

  it("changes it with the rate and with the hooks", async () => {
    renderWithProviders(<ChairoplanePage />);
    await scene();
    setSlider(P.arm_m, 4);
    says(P.status.lean, { angle: "47.5", child: "30", adult: "90" });
    setSlider(P.arm_m, 5);
    setSlider(P.turns_min, 8);
    says(P.status.lean, { angle: "28.7", child: "30", adult: "90" });
  });

  it("hangs straight down at rest, and practically so where the turning is too slow to lift it", async () => {
    renderWithProviders(<ChairoplanePage />);
    await scene();
    setSlider(P.turns_min, 0);
    says(P.status.still);
    setSlider(P.arm_m, 0);
    setSlider(P.turns_min, 11);
    says(P.status.straight);
  });

  it("sets up the plain conical pendulum and the ride in Copenhagen", async () => {
    renderWithProviders(<ChairoplanePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says(P.status.lean, { angle: "45.0", child: "30", adult: "90" });
    act(() => fireEvent.click(buttons[1]));
    says(P.status.lean, { angle: "53.8", child: "30", adult: "90" });
  });

  it("waits for Run under reduced motion, and has a restart", async () => {
    renderWithProviders(<ChairoplanePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.start })));
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.pause })));
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
    says(P.status.lean, { angle: "51.5", child: "30", adult: "90" });
  });

  it("previews the ride, no controls", async () => {
    renderWithProviders(<ChairoplanePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
