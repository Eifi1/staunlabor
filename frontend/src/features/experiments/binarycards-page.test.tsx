/**
 * The page of the cards that know your number against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; cards tapped and the number named, a tap taken back, the cards laid back; an open number, one on a single card, a card
 * told wrongly, and the one mistake that shows; fewer cards; another number; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BinarycardsPage, BinarycardsPreview } from "./binarycards-page";

const X = E.binarycards;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(plain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));
const cardName = (first: number) => fill(X.view.card, { first: String(first) });
const tapped = (first: number) => screen.getByRole("button", { name: cardName(first) }).getAttribute("aria-pressed");
const deck = () => screen.findByRole("group", { name: X.view_cards });

beforeEach(() => {
  mockExperiments();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the cards that know your number", () => {
  it("draws the cards, the sum and the pattern, every equation explained", async () => {
    renderWithProviders(<BinarycardsPage />);
    await deck();
    expect(screen.getByRole("img", { name: X.view_sum })).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: X.view_pattern })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(11));
    says(fill(S.think, { largest: "63" }));
    // A screen reader is told what stands on a card.
    const four = screen.getByRole("button", { name: cardName(4) });
    expect(four.getAttribute("aria-description")).toMatch(/^4, 5, 6, 7, 12, .*, 37, .*, 63$/);
    expect(screen.getByRole("button", { name: P.name })).toBeDisabled();
  });

  it("names the number only when asked, from the cards tapped", async () => {
    renderWithProviders(<BinarycardsPage />);
    await deck();
    for (const first of [1, 4, 8, 32]) press(cardName(first));
    // The 8 was a slip of the finger.
    press(cardName(8));
    expect([1, 2, 4, 8, 16, 32].map(tapped)).toEqual(["true", "false", "true", "false", "false", "true"]);
    says(fill(S.tapped, { told: "1, 4, 32" }));
    expect(screen.getByTestId("sum")).toHaveTextContent("?");
    press(P.name);
    says(fill(S.named, { found: "37" }));
    expect(screen.getByTestId("sum")).toHaveTextContent("32 + 4 + 1 = 37");
    // A card more, and what was named no longer holds.
    press(cardName(2));
    says(fill(S.tapped, { told: "1, 2, 4, 32" }));
  });

  it("takes a card by the keyboard too", async () => {
    renderWithProviders(<BinarycardsPage />);
    await deck();
    const card = screen.getByRole("button", { name: cardName(16) });
    act(() => void fireEvent.keyDown(card, { key: "Enter" }));
    expect(tapped(16)).toBe("true");
    act(() => void fireEvent.keyDown(card, { key: "a" }));
    expect(tapped(16)).toBe("true");
  });

  it("shows an open number, one that begins a card, and a card told wrongly", async () => {
    renderWithProviders(<BinarycardsPage />);
    await deck();
    pick(P.modes.given);
    says(fill(S.sum, { number: "37", told: "1, 4, 32", found: "37" }));
    expect(screen.getByRole("img", { name: X.view_cards })).toBeInTheDocument();
    pick("4");
    says(fill(S.wrong, { slip: "4", found: "33", number: "37" }));
    expect(screen.getByText(X.view.wrong_no)).toBeInTheDocument();
    slide(P.number, 4);
    says(fill(S.nothing, { slip: "4" }));
    expect(screen.getByTestId("sum")).toHaveTextContent(/^0$/);
    pick(P.slip_none);
    says(fill(S.single, { number: "4" }));
  });

  it("keeps the number and the wrong card on fewer cards", async () => {
    renderWithProviders(<BinarycardsPage />);
    await deck();
    pick(P.modes.given);
    pick("32");
    slide(P.cards, 4);
    expect(sliderText(P.number)).toMatch(/^15\b/);
    says(fill(S.sum, { number: "15", told: "1, 2, 4, 8", found: "15" }));
    vi.spyOn(Math, "random").mockReturnValue(0);
    press(P.draw);
    says(fill(S.single, { number: "1" }));
  });

  it("sets up the check cases", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<BinarycardsPage />);
    await deck();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => void fireEvent.click(buttons[4]));
    says(fill(S.wrong, { slip: "4", found: "33", number: "37" }));
    act(() => void fireEvent.click(buttons[1]));
    says(fill(S.sum, { number: "13", told: "1, 4, 8", found: "13" }));
    expect(sliderText(P.cards)).toMatch(/^4\b/);
  });

  it("previews the cards with 37 found, no controls", async () => {
    renderWithProviders(<BinarycardsPreview paused />);
    expect(await screen.findByRole("img", { name: X.view_cards })).toBeInTheDocument();
    expect(screen.getAllByText(X.view.yes)).toHaveLength(3);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
