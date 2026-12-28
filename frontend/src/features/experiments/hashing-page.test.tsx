/**
 * The page about a text's fingerprint against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the
 * changes the buttons make, a text typed, each of the page's sentences; the rounds by the slider and by themselves; the search with a shorter
 * fingerprint; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HashingPage, HashingPreview } from "./hashing-page";
import { look, luck } from "./simulate/hashing";

const X = E.hashing;
const S = X.play.status;
const PAGE = { text: "Staunlabor", changed: "Staunlabos", rounds: 64, short_bits: 12 };

/** Without the hard spaces, and without the figure spaces that keep a running number's room. */
const plain = (text: string | null | undefined) =>
  (text ?? "").replaceAll(/[\u2007\u202f]/g, "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The kit's tiles have empty status regions of their own, so the page's line is found by its words. */
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(fill(line, values)),
  );
/** The sentence of the finished fingerprint, with the port's numbers. */
const finished = (texts: { text?: string; changed?: string }) => {
  const bits = look({ ...PAGE, ...texts }).course[64];
  return says(S.full, { bits: String(bits), share: String(Math.round((100 * bits) / 256)) });
};
const prints = () => screen.findByRole("img", { name: X.view_prints });
const box = (name: string) => screen.getByRole("textbox", { name });
const write = (name: string, value: string) => act(() => fireEvent.change(box(name), { target: { value } }));
const change = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const hex = () => screen.getAllByTestId("hex-print").map((element) => element.textContent);
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the fingerprint of a text", () => {
  it("draws the fingerprints, the rounds, the avalanche and the search, every equation explained", async () => {
    renderWithProviders(<HashingPage />);
    expect(await prints()).toBeInTheDocument();
    for (const name of [X.view_course, X.view_trail, X.view_search]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await finished({});
    expect(hex()[0]).toMatch(/^c21624ec037c20e1/);
  });

  it("makes the changes its buttons name", async () => {
    renderWithProviders(<HashingPage />);
    await prints();
    change(X.play.changes.swap);
    expect(box(X.play.changed)).toHaveValue("Staunlabro");
    await finished({ changed: "Staunlabro" });
    change(X.play.changes.stop);
    expect(box(X.play.changed)).toHaveValue("Staunlabor.");
    change(X.play.changes.none);
    await says(S.same);
    change(X.play.changes.letter);
    expect(box(X.play.changed)).toHaveValue("Staunlabos");
  });

  it("carries the change over to another first text, and leaves a text the reader wrote alone", async () => {
    renderWithProviders(<HashingPage />);
    await prints();
    write(X.play.text, "Buzz");
    expect(box(X.play.changed)).toHaveValue("Buza");
    write(X.play.text, "");
    expect(box(X.play.changed)).toHaveValue("x");
    write(X.play.changed, "my own");
    write(X.play.text, "a contract");
    expect(box(X.play.changed)).toHaveValue("my own");
    await finished({ text: "a contract", changed: "my own" });
    write(X.play.changed, "€".repeat(30));
    expect(box(X.play.changed)).toHaveValue("€".repeat(18));
  });

  it("greys out a change that cannot be made", async () => {
    renderWithProviders(<HashingPage />);
    await prints();
    write(X.play.text, "a".repeat(55));
    expect(screen.getByRole("button", { name: X.play.changes.swap })).toBeDisabled();
    expect(screen.getByRole("button", { name: X.play.changes.stop })).toBeDisabled();
    expect(screen.getByRole("button", { name: X.play.changes.letter })).toBeEnabled();
  });

  it("looks into the rounds with the slider", async () => {
    renderWithProviders(<HashingPage />);
    await prints();
    setSlider(X.play.rounds, 2);
    await says(S.none, { round: "2" });
    setSlider(X.play.rounds, 4);
    await says(S.some, { round: "4", bits: "21" });
  });

  it("lets the rounds pass by themselves from none to the last", async () => {
    renderWithProviders(<HashingPage />);
    await prints();
    change(PLAY.restart);
    passSeconds(1);
    expect(sliderText(X.play.rounds)).toMatch(/^2/);
    passSeconds(24);
    await finished({});
  }, 180_000);

  it("stops for the hand in the round's field, so that a number half typed stays", async () => {
    renderWithProviders(<HashingPage />);
    await prints();
    change(PLAY.restart);
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: new RegExp(`^${X.play.rounds}`) });
    act(() => fireEvent.focus(field));
    act(() => fireEvent.change(field, { target: { value: "3" } }));
    passSeconds(1);
    expect(field).toHaveValue("3");
  }, 60_000);

  it("searches for a double of a shorter fingerprint", async () => {
    renderWithProviders(<HashingPage />);
    await prints();
    const line = (bits: number) => {
      const found = luck({ ...PAGE, short_bits: bits });
      const n = (value: number) => formatNumber(value, 0, "en");
      const match = fill(X.search.match, { number: n(found.match), mean: n(found.match_mean) });
      const twins = { one: n(found.twin), other: n(found.twins), mean: n(found.twins_mean) };
      return [match, fill(X.search.twins, twins)];
    };
    const page = () => plain(document.body.textContent);
    for (const sentence of line(12)) expect(page()).toContain(sentence);
    setSlider(X.search.short, 8);
    await waitFor(() => expect(page()).toContain(line(8)[0]));
    expect(page()).toContain(line(8)[1]);
  });

  it("sets up NIST's example in the middle of its rounds", async () => {
    renderWithProviders(<HashingPage />);
    await prints();
    await setUp(2);
    await waitFor(() => expect(hex()[0]).toMatch(/^ddbd225c/));
    expect(box(X.play.text)).toHaveValue("abc");
    await setUp(1);
    await waitFor(() => expect(hex()[0]).toMatch(/^e3b0c442/));
  });

  it("previews the fingerprints, no controls", async () => {
    renderWithProviders(<HashingPreview paused />);
    expect(await prints()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
