/**
 * The page of the sensor that noticed nothing against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the first photons one by one; a hundred at once, up to
 * the draw's end; nothing in the way; more splitters and a loss; a new draw; a check case's "Set it up"; and the preview. The
 * frames are faked, so that no photon takes its real two seconds.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BombtestPage, BombtestPreview } from "./bombtest-page";
import { fates, type End, type Setup } from "./simulate/bombtest";

const X = E.bombtest;
const P = X.play;
const START: Setup = { way: "sensor", splitters: 2, loss_pct: 0 };
/** The page's first draw. */
const SEED = 284;

const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const chain = () => screen.findByRole("img", { name: X.view_chain });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => void fireEvent.click(button(name)));
const choose = (name: string) => act(() => void fireEvent.click(screen.getByRole("radio", { name })));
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
const count = (setup: Setup, seed: number, sent: number, end: End) =>
  fates(setup, seed)
    .slice(0, sent)
    .filter((fate) => fate.end === end).length;
/** The line once the dark detector has clicked. */
const found = (setup: Setup, seed: number, sent: number) =>
  fill(P.status.found, { sent: String(sent), dark: String(count(setup, seed, sent, "dark")) });

beforeEach(() => {
  mockExperiments();
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("a sensor found without setting it off", () => {
  it("opens with a photon under way, three drawings, every equation explained", async () => {
    renderWithProviders(<BombtestPage />);
    await chain();
    for (const name of [X.view_tally, X.view_efficiency]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(P.status.none);
    // Nothing is lost at first, so no bar for it.
    expect(screen.queryByText(X.ends.lost)).not.toBeInTheDocument();
  });

  it("lets the first photon end in the sensor and the second at the dark detector", async () => {
    renderWithProviders(<BombtestPage />);
    await chain();
    wait(1.3);
    expect(status()).toContain(fill(P.status.quiet, { sent: "1" }));
    wait(3.2);
    expect(status()).toContain(fill(P.status.found, { sent: "2", dark: "1" }));
  });

  it("sends a hundred at once, until the draw is used up, and draws anew on restart", async () => {
    renderWithProviders(<BombtestPage />);
    await chain();
    press(P.many);
    expect(status()).toContain(fill(P.status.found, { sent: "100", dark: "26" }));
    for (let k = 1; k < 20; k += 1) press(P.many);
    expect(button(P.many)).toBeDisabled();
    press(PLAY.restart);
    expect(status()).toContain(P.status.none);
    press(P.many);
    expect(status()).toContain(found(START, SEED + 1, 100));
  });

  it("never lets the dark detector click with nothing in the way", async () => {
    renderWithProviders(<BombtestPage />);
    await chain();
    choose(P.ways.empty);
    expect(status()).toContain(P.status.none);
    expect(screen.queryByText(X.scene.sensor)).not.toBeInTheDocument();
    press(P.many);
    expect(status()).toContain(fill(P.status.empty, { sent: "100" }));
  });

  it("finds the sensor more often with more splitters, and counts the lost photons", async () => {
    renderWithProviders(<BombtestPage />);
    await chain();
    type(P.splitters, "20");
    type(`${P.loss} (%)`, "5");
    expect(screen.getByText(X.ends.lost)).toBeInTheDocument();
    press(P.many);
    expect(status()).toContain(found({ way: "sensor", splitters: 20, loss_pct: 5 }, SEED, 100));
  });

  it("sets the chain of a check case up", async () => {
    renderWithProviders(<BombtestPage />);
    await chain();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => void fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: P.ways.empty })).toBeChecked();
    expect(screen.getByRole("textbox", { name: P.splitters })).toHaveValue("6");
  });

  it("previews the photon, no controls", async () => {
    renderWithProviders(<BombtestPreview paused />);
    expect(await chain()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
