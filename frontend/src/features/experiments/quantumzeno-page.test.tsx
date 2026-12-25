/**
 * The page of the atoms kept still against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; a run of four looks to its end and over again; more looks, a look only at the end, a full
 * turn, looks that take time; new atoms; a check case's "Set it up"; and the preview. The frames are faked, so that no run
 * takes its real eight seconds.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QuantumzenoPage, QuantumzenoPreview } from "./quantumzeno-page";
import { figures, found, type Setup } from "./simulate/quantumzeno";

const X = E.quantumzeno;
const P = X.play;
const START: Setup = { looks: 4, turn_deg: 180, kind: "instant" };
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const atoms = () => screen.findByRole("img", { name: X.view_atoms });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types a value into a slider's number field. */
const type = (name: string, value: string) => {
  const field = screen.getByRole("textbox", { name });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
/** Lets the faked frames pass, sixteen milliseconds each. */
const wait = (seconds: number) => {
  for (let k = 0; k < Math.ceil(seconds / 0.016); k += 1) act(() => void vi.advanceTimersByTime(16));
};
/** The line at a run's end, for the draw `seed`. */
const ended = (setup: Setup, seed: number) =>
  fill(P.status.done, {
    dark: String(found(setup, seed).filter((states) => states[setup.looks]).length),
    atoms: "100",
    share: (100 * figures(setup).turned).toFixed(1),
  });

beforeEach(() => {
  mockExperiments();
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("atoms one looks at", () => {
  it("opens with four looks under way, three drawings, every equation explained", async () => {
    renderWithProviders(<QuantumzenoPage />);
    await atoms();
    for (const name of [X.view_chart, X.view_looks]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(P.status.running);
    expect(screen.getByText(`${X.scene.looks} 0 / 4`)).toBeInTheDocument();
  });

  it("runs to the end, a look every two seconds, and starts over", async () => {
    renderWithProviders(<QuantumzenoPage />);
    await atoms();
    wait(2.2);
    expect(screen.getByText(`${X.scene.looks} 1 / 4`)).toBeInTheDocument();
    wait(7);
    expect(screen.getByText(`${X.scene.looks} 4 / 4`)).toBeInTheDocument();
    expect(status()).toContain(ended(START, 1));
    press(PLAY.restart);
    expect(screen.getByText(`${X.scene.looks} 0 / 4`)).toBeInTheDocument();
    expect(status()).toContain(P.status.running);
  });

  it("keeps most atoms bright with 64 looks, and none with a look only at the end", async () => {
    renderWithProviders(<QuantumzenoPage />);
    await atoms();
    type(P.looks, "64");
    wait(9);
    expect(status()).toContain(ended({ ...START, looks: 64 }, 1));
    type(P.looks, "1");
    wait(9);
    expect(status()).toContain(ended({ ...START, looks: 1 }, 1));
    expect(status()).toContain(fill(P.status.done, { dark: "100", atoms: "100", share: "100.0" }));
  }, 60_000);

  it("brings the atoms back in a full turn, and takes looks as long as in 1990", async () => {
    renderWithProviders(<QuantumzenoPage />);
    await atoms();
    type(P.looks, "1");
    type(`${P.turn} (°)`, "360");
    wait(9);
    expect(status()).toContain(fill(P.status.done, { dark: "0", atoms: "100", share: "0.0" }));
    act(() => fireEvent.click(screen.getByRole("radio", { name: fill(P.kinds.pulse, { length: "2.4" }) })));
    type(`${P.turn} (°)`, "180");
    type(P.looks, "16");
    wait(9);
    expect(status()).toContain(ended({ looks: 16, turn_deg: 180, kind: "pulse" }, 1));
  }, 60_000);

  it("draws new atoms", async () => {
    renderWithProviders(<QuantumzenoPage />);
    await atoms();
    press(P.again);
    wait(9);
    expect(status()).toContain(ended(START, 2));
  });

  it("sets the run of a check case up", async () => {
    renderWithProviders(<QuantumzenoPage />);
    await atoms();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    wait(9);
    expect(status()).toContain(ended({ looks: 8, turn_deg: 180, kind: "pulse" }, 1));
  });

  it("previews the atoms, no controls", async () => {
    renderWithProviders(<QuantumzenoPreview paused />);
    expect(await atoms()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
