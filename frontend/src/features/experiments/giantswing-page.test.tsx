/**
 * The giant swing's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained, the handstand it opens on; the figures with and without a bend; a stiff gymnast who stops short and
 * a bent one who goes round; the reader's own bend; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GiantswingPage, GiantswingPreview } from "./giantswing-page";

const X = E.giantswing;
const P = X.play;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const page = () => plain(document.body.textContent ?? "");
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const START = fill(P.status.start, { push: "1.0" });
/** Runs `work` on faked frames, `seconds` of them told by the callback it is given. */
async function onFakedFrames(work: (frames: (count: number) => void) => Promise<void>) {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  try {
    await work((count) => {
      for (let k = 0; k < count; k += 1) act(() => void vi.advanceTimersByTime(50));
    });
  } finally {
    vi.useRealTimers();
  }
}

beforeEach(() => {
  mockExperiments();
});

describe("the giant swing on the high bar", () => {
  it("opens in the handstand, three drawings, every equation explained", async () => {
    renderWithProviders(<GiantswingPage />);
    const view = await scene();
    for (const name of [X.view_energy, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(START);
    expect(view.querySelectorAll('[data-move="bend"]')).toHaveLength(1);
    expect(page()).toContain(fill(P.gain_note, { joules: "52" }));
    expect(page()).toContain(P.straight_note);
  });

  it("says when no bend is deep enough, and when a stiff body gets round once", async () => {
    renderWithProviders(<GiantswingPage />);
    await scene();
    setSlider(P.push, 3);
    expect(page()).toContain(P.straight_round);
    setSlider(P.loss, 250);
    setSlider(P.bend_at, 60);
    setSlider(P.stretch_at, -50);
    expect(page()).toContain(plain(P.needed_none));
  });

  it("stops short of the handstand when stiff, and begins again from there", { timeout: 60_000 }, async () => {
    await onFakedFrames(async (frames) => {
      renderWithProviders(<GiantswingPage />);
      await scene();
      pick(E.play.speeds["1"]);
      setSlider(P.shorten, 0);
      press("Start");
      frames(60);
      expect(status()).toContain(fill(P.status.short, { deg: "25.9", n: "1" }));
      press(PLAY.restart);
      expect(status()).toContain(START);
    });
  });

  it("goes round and on into the second turn with the bend", { timeout: 60_000 }, async () => {
    await onFakedFrames(async (frames) => {
      renderWithProviders(<GiantswingPage />);
      await scene();
      pick(E.play.speeds["1"]);
      press("Start");
      frames(52);
      expect(screen.getByText(X.scene.turn.replace("{{n}}", "2"))).toBeInTheDocument();
    });
  });

  it("bends by the reader's hand, and lets no second move begin within the first", { timeout: 60_000 }, async () => {
    await onFakedFrames(async (frames) => {
      renderWithProviders(<GiantswingPage />);
      const view = await scene();
      pick(P.hand_own);
      pick(E.play.speeds["1"]);
      expect(view.querySelectorAll("[data-move]")).toHaveLength(0);
      expect(screen.getByRole("slider", { name: P.bend_at })).toBeDisabled();
      press("Start");
      frames(21);
      press(P.bend);
      expect(view.querySelectorAll('[data-move="bend"]')).toHaveLength(1);
      expect(screen.getByRole("button", { name: P.stretch })).toBeDisabled();
      frames(8);
      expect(screen.getByRole("button", { name: P.stretch })).toBeEnabled();
    });
  });

  it("sets the filmed gymnasts up", async () => {
    renderWithProviders(<GiantswingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.push)).toMatch(/^1\.92/);
    expect(sliderText(P.shorten)).toMatch(/^0/);
    expect(status()).toContain(fill(P.status.start, { push: "1.9" }));
  });

  it("previews the swing, no controls", async () => {
    renderWithProviders(<GiantswingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
