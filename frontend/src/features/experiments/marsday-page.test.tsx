/**
 * The page on Mars time against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the clocks, the band and
 * the count, every equation explained; the clocks alike on sol 26, half a turn on early morning; a shift without night; the time on
 * Mars now, and at a check case's moment; the preview.
 *
 * Nothing runs until Start, so no frame is waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MarsdayPage, MarsdayPreview } from "./marsday-page";

const X = E.marsday;
const P = X.play;
const S = P.status;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ").replaceAll("\u202f", " ");
/** The words with their values, the no-break spaces as plain ones. */
const fill = (words: string, values: Record<string, string> = {}) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
/** The page's own line: the one that names the sol and the office. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((line) => plain(line.textContent))
    .find((text) => text.startsWith("Sol "));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const clocks = () => screen.findByRole("img", { name: X.view_clocks });
/** What stands beside a clock's name in the box on Mars now. */
const beside = (name: string) => plain(screen.getByText(name).nextElementSibling?.textContent ?? "");

beforeEach(() => {
  mockExperiments();
});

describe("a day 40 minutes longer", () => {
  it("draws the clocks, the band and the count, every equation explained, both clocks alike at first", async () => {
    renderWithProviders(<MarsdayPage />);
    await clocks();
    for (const name of [X.view_band, X.view_count]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain("begins at 16:26 and ends at 0:39.");
    expect(status()).toContain(fill(S.alike));
    expect(status()).toContain(fill(S.night, { hours: "2.6" }));
  });

  it("begins at four in the morning 18 sols on, and goes no further than sol 80", async () => {
    renderWithProviders(<MarsdayPage />);
    await clocks();
    press(P.half_turn);
    expect(status()).toContain("begins at 4:18 and ends at 12:31.");
    expect(status()).not.toContain(fill(S.alike));
    press(P.half_turn);
    expect(status()).toContain("begins at 16:11");
    press(P.half_turn);
    expect(status()).toContain("begins at 4:03");
    expect(screen.getByRole("button", { name: P.half_turn })).toBeDisabled();
  });

  it("has sols without a night hour, and another office's hours", async () => {
    renderWithProviders(<MarsdayPage />);
    await clocks();
    type(P.sol, "53");
    expect(status()).toContain(fill(S.day));
    type(P.sol, "26");
    type(`${P.zone} (h)`, "2");
    expect(status()).toContain("begins at 1:26 and ends at 9:39.");
  });

  it("tells the time on Mars now, and at the moment Curiosity landed", async () => {
    renderWithProviders(<MarsdayPage />);
    await clocks();
    expect(screen.getByText(X.now.title)).toBeInTheDocument();
    expect(beside(X.now.curiosity)).toMatch(/^Sol [\d,]+, \d+:\d\d$/);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(beside(X.now.curiosity)).toBe("Sol 0, 15:03");
    expect(beside(X.now.perseverance)).toBe(X.now.not_yet);
    expect(beside(X.now.prime)).toBe("5:53");
    press(X.now.back);
    expect(screen.getByText(X.now.title)).toBeInTheDocument();
  });

  it("previews the two clocks, no controls", async () => {
    renderWithProviders(<MarsdayPreview paused />);
    expect(await clocks()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
