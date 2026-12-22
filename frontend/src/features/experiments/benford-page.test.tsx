/**
 * The one comes first most often against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the ruler and the bars, the
 * trick's chart, every equation explained; the 237 countries in keeping with
 * the law (χ² 10.33 under 15.51, 24 %) and their second digits not (18.05, 3.5 %);
 * the first 96 powers of two, 30.2 % ones; Benford's populations far from the
 * law (118.63) and his mean row untested; a stick broken once far off (451) and four
 * times in keeping (8.16), and new sticks; the houses' case set up, 1111 of
 * 1999; and the preview. Every count is the port's (held to the engine by
 * `simulate.test.ts`).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BenfordPage, BenfordPreview } from "./benford-page";
import { tally } from "./simulate/benford";
import { useTried } from "./tried";

const B = E.benford;
const P = B.play;
const V = P.verdict;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The verdict under the drawing. */
const status = () => screen.getAllByRole("status").find((s) => /χ²|Benford/.test(s.textContent ?? ""))?.textContent;
const drawing = () => screen.findByRole("img", { name: B.view_digits });
/** A figure tile's text, found by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const choose = (name: string, value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name }), { target: { value } }));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const share = (digit: number, law: string) => fill(P.figures.share, { digit, law });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the one comes first most often", () => {
  it("draws the ruler, the bars and the trick, every equation explained, the countries in keeping with the law", async () => {
    renderWithProviders(<BenfordPage />);
    await drawing();
    // Seven in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(16);
    expect(status()).toBe(fill(V.fits, { numbers: 237, chi2: "10.33", limit: "15.51", chance: 24 }));
    expect(tile(share(1, "30.1"))).toContain("30.4");
    expect(tile(share(9, "4.6"))).toContain("3.8");
    expect(screen.getByText(B.sweet.numbers)).toBeInTheDocument();
  });

  it("counts the countries' second digits, which stray beyond the limit", async () => {
    renderWithProviders(<BenfordPage />);
    await drawing();
    pick(P.second);
    await waitFor(() => expect(status()).toContain("18.05"));
    expect(status()).toBe(fill(V.strays, { numbers: 237, chi2: "18.05", limit: "16.92", chance: "3.5" }));
    expect(tile(share(0, "12.0"))).toContain("11.0");
  });

  it("counts the first 96 powers of two, and Benford's populations far from the law", async () => {
    renderWithProviders(<BenfordPage />);
    await drawing();
    choose(P.list, "powers");
    await waitFor(() => expect(tile(share(1, "30.1"))).toContain("30.2"));
    choose(P.list, "benford");
    await waitFor(() => expect(status()).toBe(V.mean));
    expect(screen.getByText(P.shares_only)).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: P.second })).not.toBeInTheDocument();
    choose(P.group, "B");
    await waitFor(() => expect(status()).toBe(fill(V.far, { numbers: "3,259", chi2: "118.63", limit: "15.51" })));
  });

  it("breaks the sticks once, far from the law, then four times, in keeping, and breaks new ones", async () => {
    renderWithProviders(<BenfordPage />);
    await drawing();
    choose(P.list, "stick");
    await waitFor(() => expect(status()).toContain("450.94"));
    expect(tile(fill(P.figures.exact, { breaks: 1, digit: 1 }))).toContain("11.1");
    setSlider(P.breaks, "4");
    await waitFor(() =>
      expect(status()).toBe(fill(V.fits, { numbers: "1,000", chi2: "8.16", limit: "15.51", chance: 42 })),
    );
    act(() => fireEvent.click(screen.getByRole("button", { name: P.new_sticks })));
    const next = tally({
      data: "stick",
      position: 1,
      factor: 1,
      group: "mean",
      powers: 96,
      houses: 200,
      breaks: 4,
      seed: 1882,
    });
    await waitFor(() => expect(status()).toContain(next.chi2!.toFixed(2)));
  });

  it("sets up the houses' case: 1111 of 1999 numbers start with a 1", async () => {
    renderWithProviders(<BenfordPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(tile(share(1, "30.1"))).toContain("55.6"));
    expect(tile(P.figures.numbers)).toContain("1,999");
  });

  it("previews the powers of two counted one by one, no controls", async () => {
    renderWithProviders(<BenfordPreview paused />);
    expect(await screen.findByRole("img", { name: B.view_digits })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
