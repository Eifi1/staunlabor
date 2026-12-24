/**
 * The page of the isomers against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained, the chain one atom
 * short; the first molecule found, the same one drawn otherwise, an atom taken off; the
 * missing ones shown till all are there; another formula; the paper wiped; the keyboard; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IsomersPage, IsomersPreview } from "./isomers-page";

const X = E.isomers;
const P = X.play;
const say = (line: string, words: Record<string, string | number>) =>
  Object.entries(words).reduce((text, [key, word]) => text.replace(`{{${key}}}`, String(word)), line);
const board = () => screen.findByRole("group", { name: X.view_board });
const album = () => screen.getByRole("img", { name: X.view_album });
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => /with( the formula)? C/.test(text)) ?? "";
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
const choose = (formula: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: formula })));
const armOf = (atom: number, side: "left" | "up" | "right" | "down") =>
  say(X.press.join, { atom, side: X.press[side] });
const endOf = (atom: number) => say(X.press.take, { atom });

beforeEach(() => mockExperiments());

describe("same formula, another shape", () => {
  it("opens with a chain one atom short, draws the trick, and explains every equation", async () => {
    renderWithProviders(<IsomersPage />);
    expect(await board()).toHaveTextContent("C₅H₁₂ · pentane");
    expect(album()).toHaveTextContent(X.album.empty);
    expect(screen.getByRole("img", { name: X.view_count })).toHaveTextContent("4,111,846,763");
    expect(screen.getByRole("img", { name: X.view_same })).toHaveTextContent(
      "2-methylpentane2-methylpentane2,3-dimethylbutane",
    );
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(say(P.status.building, { atoms: 5, carbons: 6 }) + say(P.status.none, { formula: "C₆H₁₄" }));
  });

  it("names a finished molecule, and knows it again however it is drawn", async () => {
    renderWithProviders(<IsomersPage />);
    await board();
    press(armOf(2, "up"));
    expect(status()).toContain(say(P.status.new, { name: "2-methylpentane" }));
    expect(album()).toHaveTextContent("60.2 °C");
    // Full: no more carbon atoms, till one is taken off its end.
    expect(screen.queryByRole("button", { name: armOf(3, "up") })).not.toBeInTheDocument();
    press(endOf(6));
    expect(status()).toContain(say(P.status.building, { atoms: 5, carbons: 6 }));
    press(armOf(4, "down"));
    expect(status()).toBe(
      say(P.status.again, { name: "2-methylpentane" }) + say(P.status.more, { formula: "C₆H₁₄", found: 1 }),
    );
  });

  it("takes the first atom off, too, and numbers the rest anew", async () => {
    renderWithProviders(<IsomersPage />);
    await board();
    press(endOf(1));
    expect(await board()).toHaveTextContent("C₄H₁₀ · butane");
    press(endOf(4));
    expect(await board()).toHaveTextContent("C₃H₈ · propane");
  });

  it("shows the missing ones one by one, and says when that is all", async () => {
    renderWithProviders(<IsomersPage />);
    await board();
    for (let k = 0; k < 5; k += 1) press(P.reveal);
    expect(status()).toBe(
      say(P.status.shown, { name: "2,3-dimethylbutane" }) + say(P.status.all, { formula: "C₆H₁₄", found: 5 }),
    );
    expect(button(P.reveal)).toBeDisabled();
    press("Start again");
    expect(album()).toHaveTextContent(X.album.empty);
  });

  it("goes on with a drawing that fits another formula, and lays a chain where none does", async () => {
    renderWithProviders(<IsomersPage />);
    await board();
    choose("C₈H₁₈");
    expect(await board()).toHaveTextContent("pentane");
    choose("C₄H₁₀");
    expect(await board()).toHaveTextContent("propane");
    press(armOf(2, "down"));
    press(P.reveal);
    expect(status()).toContain(say(P.status.all, { formula: "C₄H₁₀", found: 2 }));
  });

  it("wipes the paper down to one atom, and joins by the keyboard", async () => {
    renderWithProviders(<IsomersPage />);
    await board();
    press(P.wipe);
    expect(await board()).toHaveTextContent("CH₄ · methane");
    act(() => {
      fireEvent.keyDown(button(armOf(1, "right")), { key: "a" });
      fireEvent.keyDown(button(armOf(1, "right")), { key: "Enter" });
    });
    expect(await board()).toHaveTextContent("C₂H₆ · ethane");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<IsomersPage />);
    await board();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain(say(P.status.shown, { name: "2,2-dimethylpropane" })));
    expect(album()).toHaveTextContent("9.5 °C");
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain(say(P.status.building, { atoms: 7, carbons: 8 })));
  });

  it("previews a molecule, no controls", () => {
    renderWithProviders(<IsomersPreview paused />);
    expect(screen.getByRole("img", { name: X.view_board })).toHaveTextContent("C₆H₁₄ · hexane");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
