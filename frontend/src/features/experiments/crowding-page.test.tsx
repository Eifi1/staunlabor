/**
 * The page on crowding against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings and
 * every equation explained; the letter lost in a row, free with its neighbours above and below, with more space and from
 * nearer, but not by larger print; the sliders' bounds that keep the letters apart; the visitor's own test alone and among
 * neighbours, his result in the rows; the check cases' "Set it up"; the preview.
 *
 * Chance is held still, so the test's letter is always the first and comes after 600 ms; its letters run on real frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CrowdingPage, CrowdingPreview } from "./crowding-page";

const C = E.crowding;
const P = C.play;
const T = C.test;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The two cards' own lines: the drawing's and the test's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => plain(line.textContent ?? ""));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const open = () => screen.findByRole("img", { name: C.view_line });
const lost = plain(P.status.lost);
const free = plain(P.status.free);

beforeEach(() => {
  mockExperiments();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** One letter of the test: shown, gone, and answered with `letter`. */
async function answer(button: string, letter: string, ask: string) {
  press(button);
  expect(statuses()[1]).toBe(plain(T.status.look));
  await waitFor(() => expect(statuses()[1]).toBe(plain(ask)), { timeout: 60_000 });
  expect(screen.queryByTestId("flash")).not.toBeInTheDocument();
  press(letter);
}

describe("a letter alone and in a crowd", () => {
  it("draws the cross, the test and the rows, every equation explained", async () => {
    renderWithProviders(<CrowdingPage />);
    const view = within(await open());
    expect(view.getAllByText("R")).toHaveLength(2);
    expect(screen.getByRole("img", { name: C.view_test })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_rows })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(statuses()).toEqual([lost, plain(T.status.idle)]);
    const freeIn = (row: string) => screen.getByTestId(row).querySelectorAll("[data-free=true]").length;
    expect(["row-rule_small", "row-rule_large", "row-survey"].map(freeIn)).toEqual([5, 5, 9]);
    expect(screen.queryByTestId("row-mine")).not.toBeInTheDocument();
  });

  it("frees the letter with the neighbours above and below", async () => {
    renderWithProviders(<CrowdingPage />);
    await open();
    expect(screen.getByTestId("needed")).toHaveAttribute("data-free", "false");
    pick(P.where.across);
    expect(statuses()[0]).toBe(free);
    expect(screen.getByRole("img", { name: C.view_across })).toBeInTheDocument();
    expect(screen.getByTestId("needed")).toHaveAttribute("data-free", "true");
  });

  it("frees it with more space or from nearer, not by larger print", async () => {
    renderWithProviders(<CrowdingPage />);
    await open();
    setSlider(P.letter_deg, "1.5");
    await waitFor(() => expect(sliderText(P.letter_deg)).toMatch(/^1\.5\b/));
    expect(statuses()[0]).toBe(lost);
    setSlider(P.angle_deg, "5");
    await waitFor(() => expect(statuses()[0]).toBe(free));
    setSlider(P.angle_deg, "8");
    await waitFor(() => expect(statuses()[0]).toBe(lost));
    setSlider(P.spacing_deg, "4");
    await waitFor(() => expect(statuses()[0]).toBe(free));
  });

  it("lets the sliders go no nearer than the letters have room for", async () => {
    renderWithProviders(<CrowdingPage />);
    await open();
    setSlider(P.angle_deg, "2");
    // 2.5° of spacing keep the inner neighbour off the cross from 3.2° on.
    await waitFor(() => expect(sliderText(P.angle_deg)).toMatch(/^3\.2\b/));
    setSlider(P.spacing_deg, "0.7");
    // Letters of 1° need 1.2° from middle to middle.
    await waitFor(() => expect(sliderText(P.spacing_deg)).toMatch(/^1\.2\b/));
  });

  it("counts the visitor's letters alone", { timeout: 180_000 }, async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<CrowdingPage />);
    await open();
    await answer(T.start, "C", T.status.ask_alone);
    expect(statuses()[1]).toBe(fill(T.status.right, { letter: "C" }));
    await answer(T.again, "Z", T.status.ask_alone);
    expect(statuses()[1]).toBe(fill(T.status.wrong, { letter: "C" }));
    press(T.reset);
    expect(statuses()[1]).toBe(plain(T.status.idle));
  });

  it("finds the visitor's own limit after four turnings and adds his row", { timeout: 180_000 }, async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<CrowdingPage />);
    await open();
    pick(T.modes.flanked);
    await answer(T.start, "C", T.status.ask_flanked);
    await answer(T.again, "Z", T.status.ask_flanked);
    await answer(T.again, "C", T.status.ask_flanked);
    await answer(T.again, "Z", T.status.ask_flanked);
    expect(screen.queryByTestId("row-mine")).not.toBeInTheDocument();
    await answer(T.again, "C", T.status.ask_flanked);
    // Turned at the steps 1, 2, 1 and 2: a half times ten to the 0.15.
    expect(statuses()[1]).toBe(fill(T.status.result, { letter: "C", mine: "0.71" }));
    expect(screen.getByTestId("row-mine").querySelectorAll("[data-free=true]")).toHaveLength(3);
  });

  it("passes over a wrong first answer and does not suspect the visitor of peeking", { timeout: 180_000 }, async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<CrowdingPage />);
    await open();
    pick(T.modes.flanked);
    await answer(T.start, "Z", T.status.ask_flanked);
    // Six right ones go from the step 2 to −4; then it turns at −4, −3, −4 and −3.
    for (const letter of ["C", "C", "C", "C", "C", "C", "Z", "C", "Z", "C"])
      await answer(T.again, letter, T.status.ask_flanked);
    expect(statuses()[1]).toBe(fill(T.status.result, { letter: "C", mine: "0.22" }));
  });

  it("says that the limit lies beyond the widest only while the test stands there", { timeout: 180_000 }, async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<CrowdingPage />);
    await open();
    pick(T.modes.flanked);
    await answer(T.start, "C", T.status.ask_flanked);
    // Wrong at 1 and at the widest, 2, then right: turned at 1, 2 and 2.
    for (const letter of ["Z", "Z", "C"]) await answer(T.again, letter, T.status.ask_flanked);
    expect(statuses()[1]).toBe(fill(T.status.right, { letter: "C" }));
    await answer(T.again, "Z", T.status.ask_flanked);
    // The fourth at 1: a half times ten to the 0.15.
    expect(statuses()[1]).toBe(fill(T.status.wide, { letter: "C", mine: "0.71" }));
    await answer(T.again, "C", T.status.ask_flanked);
    await answer(T.again, "C", T.status.ask_flanked);
    // Turned at 2 once more, and two steps clear of it: a half times ten to the 0.16.
    expect(statuses()[1]).toBe(fill(T.status.result, { letter: "C", mine: "0.72" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CrowdingPage />);
    await open();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()[0]).toBe(free));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.factor)).toMatch(/^0\.24\b/));
    expect(screen.getByRole("img", { name: C.view_line })).toBeInTheDocument();
  });

  it("previews the letters, no controls", async () => {
    renderWithProviders(<CrowdingPreview paused />);
    expect(await open()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
