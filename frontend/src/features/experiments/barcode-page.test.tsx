/**
 * The last digit keeps watch, against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the sum and the rules themselves the
 * port's (held to the engine by `simulate.test.ts`): the drawings and every
 * equation explained; a digit changed by tap and by key, two changed over; the
 * slip left to chance; a number typed anew; where the mistake could be; the five
 * rules; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BarcodePage, BarcodePreview } from "./barcode-page";

const X = E.barcode;
const P = X.play;
const S = P.status;
const R = X.rules;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const opened = () => screen.findByRole("group", { name: X.view_bars });
const label = () => screen.getByRole("group", { name: X.view_bars });
/** A digit of the label, by its place counted from 1. */
const digit = (place: number) =>
  within(label()).getByRole("button", { name: new RegExp(`^${fill(X.digit, { place, digit: "" })}`) });
const tap = (place: number) => act(() => fireEvent.click(digit(place)));
const typed = () =>
  within(label())
    .getAllByRole("button")
    .map((b) => b.getAttribute("aria-label")!.slice(-1))
    .join("");
/** A figure's tile, value and note, by its label. */
const figure = (name: string) => {
  let tile = screen.getByText(name);
  while (tile.textContent === name) tile = tile.parentElement!;
  return tile.textContent;
};
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

beforeEach(() => mockExperiments());
afterEach(() => vi.restoreAllMocks());

describe("the last digit keeps watch", () => {
  it("opens with the pen's number, which works, every equation explained", async () => {
    renderWithProviders(<BarcodePage />);
    await opened();
    expect(typed()).toBe("4006381333931");
    expect(status()).toBe(fill(S.fine, { sum: 90 }));
    expect(screen.getByText(fill(X.sum_even, { sum: 90, tens: 9 }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.restart })).toBeDisabled();
    for (const name of [X.view_steps, X.view_pairs]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("notices a digit changed by tap or key, and shows where the mistake could be", async () => {
    renderWithProviders(<BarcodePage />);
    await opened();
    act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(P.mend.replace("?", "\\?")) })));
    expect(screen.getByText(X.mend_none)).toBeInTheDocument();
    tap(2);
    expect(typed()).toBe("4106381333931");
    expect(status()).toBe(fill(S.caught, { sum: 93 }));
    expect(screen.getByText(fill(X.sum_over, { sum: 93, tens: 9, over: 3 }))).toBeInTheDocument();
    expect(screen.getByText(X.mend_one)).toBeInTheDocument();
    expect(figure(P.over)).toContain("3");
    expect(figure(P.last)).toContain("8");
    act(() => fireEvent.keyDown(digit(12), { key: "Enter" }));
    act(() => fireEvent.keyDown(digit(12), { key: "a" }));
    expect(typed()).toBe("4106381333941");
    press(P.restart);
    expect(typed()).toBe("4006381333931");
    // 9 goes on to 0; the first digit has no bars and shows in the patterns' letters.
    tap(11);
    expect(typed()).toBe("4006381333031");
    expect(within(label()).queryByText("B")).toBeNull();
    tap(1);
    expect(within(label()).getAllByText("B")).toHaveLength(3);
    expect(screen.getByText(new RegExp(P.first))).toBeInTheDocument();
  });

  it("misses the two neighbours that differ by five", async () => {
    renderWithProviders(<BarcodePage />);
    await opened();
    choose(P.taps.swap);
    // The last digit has nobody on its right.
    expect(within(label()).getAllByRole("button")).toHaveLength(12);
    tap(5);
    expect(status()).toBe(fill(S.missed, { sum: 80 }));
    press(P.restart);
    tap(2);
    expect(status()).toBe(S.equal);
    tap(1);
    expect(status()).toBe(fill(S.caught, { sum: 98 }));
    choose(P.numbers.book);
    expect(status()).toBe(fill(S.fine, { sum: 100 }));
    expect(screen.getByRole("radio", { name: P.taps.swap })).toBeChecked();
    choose(P.numbers.ahv);
    expect(typed()).toBe("756123456789");
  });

  it("lets chance make a wrong digit or swap two unlike neighbours, always from the printed number", async () => {
    renderWithProviders(<BarcodePage />);
    await opened();
    const chance = vi.spyOn(Math, "random").mockReturnValue(0.1);
    press(P.slip);
    // Place 2 of 13, and one more than 0.
    expect(typed()).toBe("4106381333931");
    chance.mockReturnValue(0.99);
    press(P.slip);
    expect(typed()).toBe("4006381333913");
    expect(status()).toBe(fill(S.caught, { sum: 86 }));
  });

  it("takes a number typed anew once it is complete", async () => {
    renderWithProviders(<BarcodePage />);
    await opened();
    choose(P.numbers.own);
    const field = screen.getByRole("textbox", { name: P.own });
    expect(field).toHaveValue("4006381333931");
    const write = (value: string) => act(() => fireEvent.change(field, { target: { value } }));
    write("978-3");
    expect(status()).toBe(fill(S.missing, { n: 9 }));
    write("978-3-16-148410");
    expect(status()).toBe(fill(S.twelve, { digit: 0 }));
    expect(figure(P.last)).toContain("0");
    write("978-3-16-148410-0");
    expect(status()).toBe(fill(S.fine, { sum: 100 }));
    write("978-3-16-148410-55");
    expect(field).toHaveValue("9783161484105");
    expect(status()).toBe(fill(S.wrong, { sum: 105 }));
    // Mended by hand it is right, and no slip.
    for (let k = 0; k < 5; k++) tap(13);
    expect(status()).toBe(fill(S.fine, { sum: 100 }));
    write("97");
    press(P.restart);
    expect(field).toHaveValue("9783161484105");
  });

  it("compares the five rules", async () => {
    renderWithProviders(<BarcodePage />);
    await opened();
    expect(figure(R.swap_tile)).toContain("88.9");
    const words = { plain: "0", luhn: "97.8", isbn: "100", iban: "100" } as const;
    for (const [rule, share] of Object.entries(words)) {
      choose(R.names[rule as keyof typeof words]);
      expect(figure(R.swap_tile)).toContain(share);
      expect(figure(R.digit_tile)).toContain("100");
    }
    expect(screen.getByText(fill(R.text.iban, { rest: 1 }))).toBeInTheDocument();
    expect(figure(R.random_tile)).toContain("1.0");
  });

  it("sets up the cases", async () => {
    renderWithProviders(<BarcodePage />);
    await opened();
    await setUp(1);
    await waitFor(() => expect(status()).toBe(fill(S.missed, { sum: 90 })));
    expect(typed()).toBe("9780306401657");
    await setUp(0);
    await waitFor(() => expect(status()).toBe(fill(S.fine, { sum: 90 })));
    await setUp(5);
    await waitFor(() => expect(typed()).toBe("7561234567897"));
    await setUp(3);
    await waitFor(() => expect(screen.getByText(fill(R.text.isbn, { sum: 132, times: 12 }))).toBeInTheDocument());
    // The bar code's own number stays.
    expect(typed()).toBe("7561234567897");
  });

  it("previews the label, without the controls", async () => {
    renderWithProviders(<BarcodePreview paused />);
    await screen.findByRole("img", { name: X.view_bars });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
