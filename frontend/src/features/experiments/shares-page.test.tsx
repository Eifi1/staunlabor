/**
 * The split picture's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the sheets and the trick's table,
 * every equation explained; beside each other at first; laid on, the heart's
 * light pixels half black and its dark ones whole; one dot aside a faint
 * negative, two dots aside nothing; from 7 m the dots merge; one sheet counted
 * and tested, and a sheet without chance giving the picture away; the check
 * cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom sheet 2 is laid on
 * at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SharesPage, SharesPreview } from "./shares-page";
import { useTried } from "./tried";

const S = E.shares;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** Every line the page says in a status: the play's and, once counted, the test's verdict. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const sheets = () => screen.findByRole("img", { name: S.view_sheets });

beforeEach(() => {
  useTried.getState().forget();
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

describe("the split picture", () => {
  it("draws the two sheets beside each other and the trick's table, every equation explained", async () => {
    renderWithProviders(<SharesPage />);
    await sheets();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(statuses()).toContain(S.play.status.beside);
    expect(sliderText(S.play.dx)).toMatch(/^44\b/);
    expect(screen.getByText(S.test.waiting)).toBeInTheDocument();
    expect(screen.getByText(S.model.test_numbers)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
  });

  it("lays sheet 2 on: light pixels half black, dark ones whole, and takes it off again", async () => {
    renderWithProviders(<SharesPage />);
    await sheets();
    press(S.play.lay);
    const on = `${fill(S.play.status.exact, { light: "50.0", dark: "100.0" })} ${S.play.status.seen.clear}`;
    await waitFor(() => expect(statuses()).toContain(on));
    press(S.play.apart);
    await waitFor(() => expect(statuses()).toContain(S.play.status.beside));
  });

  it("one dot aside leaves a faint negative, two dots aside nothing", async () => {
    renderWithProviders(<SharesPage />);
    await sheets();
    setSlider(S.play.dx, "1");
    const one = fill(S.play.status.shifted, { dx: "1", dy: "0", light: "80.8", dark: "70.2" });
    await waitFor(() => expect(statuses()).toContain(`${one} ${S.play.status.seen.negative}`));
    setSlider(S.play.dx, "2");
    const two = fill(S.play.status.shifted, { dx: "2", dy: "0", light: "75.7", dark: "75.1" });
    await waitFor(() => expect(statuses()).toContain(`${two} ${S.play.status.seen.gone}`));
  });

  it("from 7 m the dots of 2 mm merge into grey", async () => {
    renderWithProviders(<SharesPage />);
    await sheets();
    setSlider(S.play.distance, "7");
    const far = fill(S.play.status.far, { distance: "7.0", merge: "6.9" });
    await waitFor(() => expect(statuses()).toContain(`${S.play.status.beside} ${far}`));
  });

  it("counts one sheet's patterns: nothing to see in either, until sheet 1 has no chance", async () => {
    renderWithProviders(<SharesPage />);
    await sheets();
    press(S.test.count);
    await screen.findByRole("img", { name: S.view_counts });
    expect(statuses()).toContain(fill(S.test.verdict.quiet, { p: "0.514" }));
    expect(screen.queryByRole("button", { name: S.test.count })).not.toBeInTheDocument();
    pick(S.test.first);
    await waitFor(() => expect(statuses()).toContain(fill(S.test.verdict.quiet, { p: "0.105" })));
    pick(S.play.schemes.one);
    await waitFor(() => expect(statuses()).toContain(S.test.verdict.same));
    pick(S.test.second);
    await waitFor(() => expect(statuses()).toContain(fill(S.test.verdict.leaks, { p: "0.001" })));
  });

  it("sets up the eye's 6 m and the thousand sheets 2", async () => {
    renderWithProviders(<SharesPage />);
    await sheets();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(S.play.subpixel)).toMatch(/^1\.75\b/));
    expect(sliderText(S.play.distance)).toMatch(/^6\.0\b/);
    expect(sliderText(S.play.dx)).toMatch(/^0\b/);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(statuses()).toContain(fill(S.test.verdict.quiet, { p: "0.514" })));
  });

  it("previews the sheets, no controls", async () => {
    renderWithProviders(<SharesPreview paused />);
    expect(await sheets()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
