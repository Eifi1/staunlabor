/**
 * The page of the particles going round against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the small machine's run to the edge, by the beat and all in ten seconds; the large
 * one that loses its proton, the beat that is tuned off and the field that grows outwards; another particle; a check case's
 * "Set it up"; and the preview. The frames are faked, so that no run takes its real seconds.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CyclotronPage, CyclotronPreview } from "./cyclotron-page";

const X = E.cyclotron;
const P = X.play;
const SPACE = "\u00a0";
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const machine = () => screen.findByRole("img", { name: X.view_machine });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Lets the faked frames pass, sixteen milliseconds each. */
const wait = (seconds: number) => {
  for (let k = 0; k < Math.ceil(seconds / 0.016); k += 1) act(() => void vi.advanceTimersByTime(16));
};
/** The whole run in its ten seconds, and a little more. */
const runOut = () => {
  pick(P.paces.whole);
  wait(11);
};
const EDGE = fill(P.status.edge, { pushes: "44", energy: `176${SPACE}keV`, share: "1.9" });
const LOST = fill(P.status.slipped, { energy: `28.9${SPACE}MeV`, radius: `1.42${SPACE}m` });

beforeEach(() => {
  mockExperiments();
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});
afterEach(() => {
  vi.useRealTimers();
});

// A run draws some 700 frames: seven seconds alone, and up to 45 beside the whole suite.
describe("particles pushed in time", { timeout: 240_000 }, () => {
  it("opens on the small machine under way, three drawings, every equation explained", async () => {
    renderWithProviders(<CyclotronPage />);
    await machine();
    for (const name of [X.view_chart, X.view_circles]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(P.status.running);
    expect(screen.getByRole("radio", { name: P.sizes.small })).toBeChecked();
    expect(screen.getByText("5,782 km/s")).toBeInTheDocument();
  });

  it("brings the proton to the edge, and back to the start by restart", async () => {
    renderWithProviders(<CyclotronPage />);
    // The chart below names the whole run's pushes; counted is in the machine's own drawing.
    const view = await machine();
    runOut();
    expect(status()).toContain(EDGE);
    expect(view).toHaveTextContent(`${X.scene.pushes} 44`);
    press(PLAY.restart);
    expect(status()).toContain(P.status.running);
    expect(within(view).getByText(`${X.scene.pushes} 1`)).toBeInTheDocument();
  });

  it("shows one swing of the voltage a second in time", async () => {
    renderWithProviders(<CyclotronPage />);
    await machine();
    wait(3.2);
    // Two pushes a second, the first at once.
    expect(screen.getByText(`${X.scene.pushes} 7`)).toBeInTheDocument();
    expect(status()).toContain(P.status.running);
  });

  it("loses the proton in the large machine, gets further with a slower beat, and to the edge in the growing field", async () => {
    renderWithProviders(<CyclotronPage />);
    await machine();
    pick(P.sizes.large);
    expect(screen.getByRole("radio", { name: P.paces.whole })).toBeChecked();
    wait(11);
    expect(status()).toContain(LOST);
    setSlider(P.tuned, -3);
    wait(11);
    expect(status()).toContain(fill(P.status.slipped, { energy: `69.8${SPACE}MeV`, radius: `2.24${SPACE}m` }));
    setSlider(P.tuned, 0);
    pick(P.fields.growing);
    wait(11);
    expect(status()).toContain(fill(P.status.edge, { pushes: "425", energy: `595${SPACE}MeV`, share: "79.1" }));
    expect(screen.getByText(P.ceiling_none)).toBeInTheDocument();
  });

  it("pushes an alpha particle twice as hard", async () => {
    renderWithProviders(<CyclotronPage />);
    await machine();
    pick(P.particles.alpha);
    runOut();
    expect(status()).toContain(fill(P.status.edge, { pushes: "22", energy: `176${SPACE}keV`, share: "1.0" }));
  });

  it("sets the machine of a check case up", async () => {
    renderWithProviders(<CyclotronPage />);
    await machine();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("radio", { name: P.paces.whole })).toBeChecked();
    wait(11);
    expect(status()).toContain(fill(P.status.slipped, { energy: `2.4${SPACE}MeV`, radius: `41.1${SPACE}cm` }));
  });

  it("previews the small machine, no controls", async () => {
    renderWithProviders(<CyclotronPreview paused />);
    expect(await machine()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
