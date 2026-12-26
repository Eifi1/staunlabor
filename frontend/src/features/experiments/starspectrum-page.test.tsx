/**
 * A star writes what it is made of, the page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every
 * equation explained; the Sun with calcium's lines darkest and helium unseen; the letters; the heating to its end on the test's own
 * frames; five stars sorted, right and wrong; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StarspectrumPage, StarspectrumPreview } from "./starspectrum-page";
import { useTried } from "./tried";

const M = E.starspectrum;
const S = M.play.status;
const N = M.elements;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (...lines: string[]) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(lines.join(" ")));
const star = (kelvin: string, letter: string) => fill(S.star, { kelvin, letter });
const seen = (names: string, nm: string) => fill(S.seen, { seen: names, nm });
const hidden = (names: string) => fill(S.hidden, { hidden: names });
const pick = (letter: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: letter })));
/** Types a value into a slider's field: both tracks are logarithmic, so their own positions are no values. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => fireEvent.change(field, { target: { value } }));
  act(() => fireEvent.blur(field));
};
const spectrum = () => screen.findByRole("img", { name: M.view_spectrum });
const strip = (number: number) => fill(M.sort.star, { number: String(number) });
/** The star's strip, tapped or not: its name goes on with its place once it has one. */
const tap = (number: number) =>
  act(() =>
    fireEvent.click(
      screen
        .getAllByRole("button")
        .find((button) => plain(button.getAttribute("aria-label")).split(",")[0] === strip(number))!,
    ),
  );

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the star heat to its end; the loop counts from the browser's clock and takes at most so much a frame. */
function runOut() {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < 600 && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const SUN = [
  star("5,772", "G"),
  seen(`${N.calcium}, ${N.iron}, ${N.magnesium}, ${N.sodium} and ${N.hydrogen}`, "393"),
  hidden(N.helium),
];

describe("a star writes what it is made of", () => {
  it("draws the light, the chart and the trick, every equation explained, helium unseen in the Sun", async () => {
    renderWithProviders(<StarspectrumPage />);
    expect(await spectrum()).toBeInTheDocument();
    for (const name of [M.view_chart, M.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(...SUN);
    expect(screen.getByTestId("hidden-helium")).toBeInTheDocument();
    expect(screen.getByTestId("seen-calcium")).toBeInTheDocument();
    // Helium's dot lies off the trick's drawing.
    expect(screen.getAllByTestId("off")).toHaveLength(1);
  });

  it("shows hydrogen in a white star and helium in a blue one", async () => {
    renderWithProviders(<StarspectrumPage />);
    await spectrum();
    pick("A");
    await says(
      star("9,000", "A"),
      seen(`${N.hydrogen} and ${N.calcium}`, "656"),
      hidden(`${N.helium}, ${N.sodium}, ${N.magnesium} and ${N.iron}`),
    );
    pick("B");
    await waitFor(() => expect(screen.getByTestId("seen-helium")).toBeInTheDocument());
    type(M.play.temperature, "K", "40000");
    type(M.play.pressure, "Pa", "0.1");
    await says(star("40,000", "O"), plain(S.nothing));
  });

  it("heats a star to the hottest and stops there", async () => {
    renderWithProviders(<StarspectrumPage />);
    await spectrum();
    pick("B");
    await waitFor(() => expect(screen.getByRole("radio", { name: "B" })).toBeChecked());
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.run })));
    runOut();
    await waitFor(() => expect(screen.getByRole("radio", { name: "O" })).toBeChecked());
    expect(screen.getAllByRole("status").some((e) => plain(e.textContent).startsWith(star("40,000", "O")))).toBe(true);
  });

  it("sorts five stars: right from the hottest on, and says how many stand right otherwise", async () => {
    renderWithProviders(<StarspectrumPage />);
    await spectrum();
    expect(screen.getByText(fill(M.sort.next, { place: "1" }))).toBeInTheDocument();
    // The round's stars: A, K, B, G, M.
    for (const number of [3, 1, 4, 2, 5]) tap(number);
    expect(screen.getByText(plain(M.sort.right))).toBeInTheDocument();
    // The hottest taken back and put last: none stands right any more.
    tap(3);
    tap(3);
    expect(screen.getByText(fill(M.sort.wrong, { right: "0", all: "5" }))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: M.sort.other })));
    expect(screen.getByText(fill(M.sort.next, { place: "1" }))).toBeInTheDocument();
  });

  it("sets up the lecture notes' Sun", async () => {
    renderWithProviders(<StarspectrumPage />);
    await spectrum();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(
      star("5,777", "G"),
      seen(`${N.calcium}, ${N.iron}, ${N.hydrogen}, ${N.magnesium} and ${N.sodium}`, "393"),
      hidden(N.helium),
    );
  });

  it("previews the light, no controls", async () => {
    renderWithProviders(<StarspectrumPreview paused />);
    expect(await spectrum()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
