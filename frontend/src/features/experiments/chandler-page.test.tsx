/**
 * The page on the wandering pole against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; the widest circle at first; a rigid Earth and back; every sentence of the status line; a check case set up;
 * the preview.
 *
 * Nothing runs until Start, so no frame is waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChandlerPage, ChandlerPreview } from "./chandler-page";

const X = E.chandler;
const P = X.play;
const S = P.status;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ").replaceAll("\u202f", " ");
/** The words with their values, the no-break spaces as plain ones. */
const fill = (words: string, values: Record<string, string> = {}) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
/** The page's own line: the one that says where the pole is. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((line) => plain(line.textContent))
    .find((text) => text.includes("in the model the pole is"));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const field = () => screen.findByRole("img", { name: X.view_field });
const SWELLS = { days: "434", beat: "6.3", widest: "7.5", narrowest: "2.9" };

beforeEach(() => {
  mockExperiments();
});

describe("the pole goes for a walk", () => {
  it("draws the ground, the distance and the sum, every equation explained, the circle at its widest", async () => {
    renderWithProviders(<ChandlerPage />);
    await field();
    for (const name of [X.view_chart, X.view_sum]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.place, { month: "July 1990", distance: "7.5" }));
    expect(status()).toContain(fill(S.beat, SWELLS));
    expect(status()).toContain(fill(S.miss, { miss: "1.2" }));
  });

  it("misses the measured path on a rigid Earth, and finds it again", async () => {
    renderWithProviders(<ChandlerPage />);
    await field();
    press(P.make_rigid);
    expect(status()).toContain("The free round takes 304 days.");
    expect(status()).toContain(fill(S.miss, { miss: "7.3" }));
    press(P.make_real);
    expect(status()).toContain(fill(S.beat, SWELLS));
  });

  it("says what is left when the two rounds are equally long, or one of them is not there", async () => {
    renderWithProviders(<ChandlerPage />);
    await field();
    type(`${P.yielding} (%)`, "17");
    expect(status()).toContain(fill(S.slow, { days: "366" }));
    type(`${P.yielding} (%)`, "30");
    type(`${P.yearly} (m)`, "0");
    expect(status()).toContain(fill(S.alone, { days: "434" }));
    type(`${P.chandler} (m)`, "0");
    expect(status()).toContain(fill(S.still));
    type(`${P.yearly} (m)`, "2.3");
    expect(status()).toContain(fill(S.yearly));
  });

  it("goes to the narrowest circle, and to the end of the measured path", async () => {
    renderWithProviders(<ChandlerPage />);
    await field();
    type(`${P.time} (${P.years})`, "15");
    expect(status()).toContain(fill(S.place, { month: "January 2000", distance: "2.9" }));
    type(`${P.time} (${P.years})`, "20");
    expect(status()).toContain("January 2005");
  });

  it("sets up a check case: Euler's rigid Earth", async () => {
    renderWithProviders(<ChandlerPage />);
    await field();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("button", { name: P.make_real })).toBeInTheDocument();
    expect(status()).toContain("304 days");
  });

  it("previews the pole on its way, no controls", async () => {
    renderWithProviders(<ChandlerPreview paused />);
    expect(await field()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
