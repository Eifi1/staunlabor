/**
 * The rattleback's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the stone at rest, every equation
 * explained, the trick's chart; spun anticlockwise, back after 1.37 turns and
 * 3.58 s; spun clockwise, still turning clockwise seconds later; tapped on an
 * end, turning clockwise; the mirrored stone the other way round; a check
 * case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RattlebackPage, RattlebackPreview } from "./rattleback-page";
import { useTried } from "./tried";

const R = E.rattleback;
const P = R.play;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, value), text);
const ready = () => screen.findByRole("img", { name: R.view_stone });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const status = () => screen.getAllByRole("status").find((s) => s.textContent?.length)?.textContent;
const frames = async (ms: number) => {
  for (let left = ms; left > 0; left -= 500) {
    await act(async () => {
      vi.advanceTimersByTime(Math.min(500, left));
    });
  }
};
const fake = () => vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the rattleback", () => {
  it("draws the stone at rest, the trick's chart, every equation explained", async () => {
    renderWithProviders(<RattlebackPage />);
    await ready();
    expect(screen.getByText(P.status.rest)).toBeInTheDocument();
    expect(sliderText(P.spin)).toMatch(/^0\.50\b/);
    expect(screen.getByText(R.sweet.numbers)).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(13));
    expect(await screen.findByLabelText(R.view_trick, {}, { timeout: 60_000 })).toBeInTheDocument();
  }, 180_000);

  it("spun anticlockwise, turns back after 1.37 turns and 3.58 s", async () => {
    fake();
    renderWithProviders(<RattlebackPage />);
    await ready();
    press(P.ccw);
    expect(status()).toBe(fill(P.status.spinning, { sense: P.senses.ccw, turns: "0.00" }));
    await frames(4200);
    expect(status()).toBe(fill(P.status.back, { turns: "1.37", seconds: "3.58", sense: P.senses.cw }));
  });

  it("spun clockwise, is still turning clockwise four seconds later", async () => {
    fake();
    renderWithProviders(<RattlebackPage />);
    await ready();
    press(P.cw);
    await frames(4000);
    // Half a turn a second for four seconds: two turns, not yet slowed.
    expect(status()).toBe(fill(P.status.spinning, { sense: P.senses.cw, turns: "1.99" }));
  });

  it("tapped on an end, starts to turn clockwise by itself", async () => {
    fake();
    renderWithProviders(<RattlebackPage />);
    await ready();
    press(P.end);
    expect(status()).toBe(fill(P.status.tapped_end, { sense: P.senses.none, spin: "0.00" }));
    await frames(5000);
    expect(status()).toBe(fill(P.status.tapped_end, { sense: P.senses.cw, spin: "0.49" }));
  });

  it("mirrored, turns back when spun clockwise, after as many turns", async () => {
    fake();
    renderWithProviders(<RattlebackPage />);
    await ready();
    setSlider(P.skew, "1.72");
    await waitFor(() => expect(sliderText(P.skew)).toMatch(/^1\.72\b/));
    press(P.cw);
    await frames(4200);
    expect(status()).toBe(fill(P.status.back, { turns: "1.37", seconds: "3.58", sense: P.senses.ccw }));
  });

  it("sets up the anticlockwise case: the page's stone spun at 0.50 turns a second", async () => {
    renderWithProviders(<RattlebackPage />);
    await ready();
    setSlider(P.skew, "0");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(fill(P.status.spinning, { sense: P.senses.ccw, turns: "0.00" })));
    expect(sliderText(P.skew)).toMatch(/^[−-]1\.72\b/);
    expect(sliderText(P.spin)).toMatch(/^0\.50\b/);
  });

  it("previews the stone, no controls", async () => {
    renderWithProviders(<RattlebackPreview paused />);
    expect(await screen.findByRole("img", { name: R.view_stone })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
