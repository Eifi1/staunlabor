/**
 * The page of the many tests against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; the first study's hit and its second test; the stricter line; the next study; one colour and a
 * hundred; a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { lot, study, type Setup } from "./simulate/twentytests";
import { TwentytestsPage, TwentytestsPreview } from "./twentytests-page";

const X = E.twentytests;
const P = X.play;
const S = P.status;
const START: Setup = { tests: 20, level_pct: 5, corrected: false, seed: 7189 };
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const drawing = () => screen.findByRole("img", { name: X.view_study });
/** The page's own line: the kit's stat tiles have status regions of their own. Its hard spaces are kept. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (option: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: option })));
const english = (value: number, digits = 0) =>
  value.toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const GREEN = fill(S.faster, { name: X.colours.green, ms: "17.3", chance: "3.05" });

/** The sentence a study must end with, worked out from the port. */
function ends(setup: Setup): string {
  const { hits, first_ms, chance_pct } = study(setup);
  if (hits.length === 0) return S.none;
  if (hits.length > 1) return fill(S.several, { hits: String(hits.length) });
  const names = Object.values<string>(X.colours);
  return fill(first_ms[hits[0]] > 0 ? S.faster : S.slower, {
    name: names[hits[0]] ?? fill(P.number, { number: String(hits[0] + 1) }),
    ms: english(Math.abs(first_ms[hits[0]]), 1),
    chance: english(chance_pct[0], 2),
  });
}

beforeEach(() => mockExperiments());
afterEach(() => vi.restoreAllMocks());

describe("twenty tests, one hit", () => {
  it("starts with green as the one hit, every equation explained", async () => {
    renderWithProviders(<TwentytestsPage />);
    await drawing();
    for (const name of [X.view_lot, X.view_risk]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toBe(GREEN);
  });

  it("tests the hit again and does not confirm it", async () => {
    renderWithProviders(<TwentytestsPage />);
    await drawing();
    press(P.again);
    expect(status()).toBe(S.again_none);
    expect(screen.getByRole("button", { name: P.again })).toBeDisabled();
    // The next study has not been tested again.
    press(P.next);
    expect(status()).toBe(ends({ ...START, seed: 7190 }));
  });

  it("lets green fall behind Bonferroni's line", async () => {
    renderWithProviders(<TwentytestsPage />);
    await drawing();
    choose(P.line_strict);
    expect(status()).toBe(S.none);
    expect(screen.getByRole("button", { name: P.again })).toBeDisabled();
  });

  it("tests one colour and a hundred, and counts the hundred studies", async () => {
    renderWithProviders(<TwentytestsPage />);
    await drawing();
    for (const tests of [1, 100]) {
      setSlider(P.tests, tests);
      const setup = { ...START, tests };
      await waitFor(() => expect(status()).toBe(ends(setup)));
      const all = lot(setup);
      const line = fill(X.lot.caption, {
        alarmed: String(all.alarmed.filter(Boolean).length),
        hits: String(all.hits),
        held: String(all.held),
      });
      const captions = [...document.querySelectorAll("figcaption")].map((caption) => caption.textContent);
      expect(captions).toContain(line);
    }
  });

  it("sets up a case's line and colours", async () => {
    renderWithProviders(<TwentytestsPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toBe(S.none);
    expect(screen.getByRole("radio", { name: P.line_strict })).toBeChecked();
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toBe(ends({ ...START, tests: 100 }));
  });

  it("previews a study, no controls", async () => {
    renderWithProviders(<TwentytestsPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
