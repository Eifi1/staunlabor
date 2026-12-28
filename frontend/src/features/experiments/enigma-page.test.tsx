/**
 * The Enigma's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; keys pressed, a text
 * typed, the machine left to type; rotors that change over; a word laid along both messages; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EnigmaPage, EnigmaPreview } from "./enigma-page";
import { drag, look, tally } from "./simulate/enigma";

const X = E.enigma;
const S = X.play.status;
const V = X.crib.verdict;
const PAGE = {
  rotors: "123",
  start: "AAA",
  cables: 10,
  text: "AAAAA",
  message: "own",
  crib: "KEINEBESONDERENEREIGNISSE",
  place: 0,
};

/** Without the hard spaces, and without the figure spaces that keep a running number's room. */
const plain = (text: string | null | undefined) =>
  (text ?? "").replaceAll(/[\u2007\u202f]/g, "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(fill(line, values)),
  );
/** The status line for a text typed on the page's machine, with the port's lamp. */
const typed = (text: string, change: object = {}) =>
  says(text.length < 60 ? S.lit : S.full, {
    number: String(text.length),
    typed: text.slice(-1),
    lit: look({ ...PAGE, ...change, text }).cipher.slice(-1),
  });
const verdict = (line: string, values: Record<string, string>) =>
  expect(plain(screen.getByTestId("verdict").textContent)).toBe(fill(line, values));
const machine = () => screen.findByRole("img", { name: X.view_machine });
const write = (name: string, value: string) =>
  act(() => fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } }));
const choose = (name: string, value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name }), { target: { value } }));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const key = (letter: string) =>
  act(() =>
    fireEvent.click(within(screen.getByRole("group", { name: X.play.keys })).getByRole("button", { name: letter })),
  );
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
const page = () => plain(document.body.textContent);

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

describe("the machine that never writes A for A", () => {
  it("draws the machine, the current, the word and the count, every equation explained", async () => {
    renderWithProviders(<EnigmaPage />);
    expect(await machine()).toBeInTheDocument();
    for (const name of [X.view_path, X.view_crib, X.view_tally]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await typed("AAAAA");
    expect(tally(PAGE, "A")[0]).toBe(0);
  });

  it("writes a letter for every key and stops when the sheet is full", async () => {
    renderWithProviders(<EnigmaPage />);
    await machine();
    key("Q");
    await typed("AAAAAQ");
    expect(screen.getByTestId("lit")).toHaveTextContent(look({ ...PAGE, text: "AAAAAQ" }).cipher.slice(-1));
    write(X.play.text, "ab 1ü");
    expect(screen.getByRole("textbox", { name: X.play.text })).toHaveValue("AB");
    write(X.play.text, "e".repeat(70));
    await typed("E".repeat(60));
    const keys = within(screen.getByRole("group", { name: X.play.keys }));
    expect(keys.getByRole("button", { name: "A" })).toBeDisabled();
    write(X.play.text, "");
    await says(S.none);
  });

  it("types by itself, the last letter again and again, until the sheet is full", async () => {
    renderWithProviders(<EnigmaPage />);
    await machine();
    write(X.play.text, "E".repeat(57));
    // A new sheet, and the machine left to type: Restart alone starts nothing.
    press(PLAY.restart);
    press(PLAY.start);
    passSeconds(2);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: X.play.text }).value).toMatch(/^A{3,4}$/);
    write(X.play.text, "E".repeat(58));
    press(PLAY.run);
    passSeconds(3);
    await typed("E".repeat(60));
  }, 180_000);

  it("changes two rotors over, since the box holds each only once, and counts the settings", async () => {
    renderWithProviders(<EnigmaPage />);
    await machine();
    choose(X.play.rotor.left, "3");
    expect(screen.getByRole("combobox", { name: X.play.rotor.right })).toHaveValue("1");
    choose(X.play.rotor.middle, "5");
    choose(X.play.start.right, "K");
    await typed("AAAAA", { rotors: "351", start: "AAK" });
    expect(page()).toContain(fill(X.play.count, { plugs: "150,738,274,937,250", total: "1.59 · 10²⁰" }));
    setSlider(X.play.cables, 0);
    await waitFor(() => expect(page()).toContain(fill(X.play.count, { plugs: "1", total: "1,054,560" })));
  });

  it("lays the word along until no letter meets itself, and knows its own message", async () => {
    renderWithProviders(<EnigmaPage />);
    await machine();
    const found = drag(PAGE);
    verdict(V.clash, { at: "1", letters: "B" });
    expect(screen.getAllByTestId("clash")).toHaveLength(found.clashes[0]);
    expect(page()).toContain(
      fill(X.crib.left, { left: "14", places: "45", expected: formatNumber(found.expected, 1, "en") }),
    );
    press(X.crib.next);
    verdict(V.free, { at: String(found.clashes.indexOf(0) + 1) });
    setSlider(X.crib.place, found.truth + 1);
    verdict(V.true, { at: "26" });
    write(X.crib.word, "enigma");
    expect(page()).toContain(plain(X.crib.notes.absent));
    write(X.crib.word, "");
    verdict(V.empty, {});
    expect(screen.getByRole("button", { name: X.crib.next })).toBeDisabled();
  });

  it("sets up Wikipedia's example and Sale's", async () => {
    renderWithProviders(<EnigmaPage />);
    await machine();
    await setUp(4);
    await waitFor(() => expect(sliderText(X.crib.place)).toMatch(/^5/));
    verdict(V.clash, { at: "5", letters: "O, E, S" });
    expect(screen.getAllByTestId("clash")).toHaveLength(3);
    expect(page()).toContain(plain(X.crib.notes.textbook));
    await setUp(0);
    await typed("G", { start: "AAZ", cables: 0 });
    expect(screen.getByTestId("lit")).toHaveTextContent("P");
  });

  it("previews the machine, no controls", async () => {
    renderWithProviders(<EnigmaPreview paused />);
    expect(await machine()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
