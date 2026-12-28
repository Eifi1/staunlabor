/**
 * The page about blood groups against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the couple with A
 * and B, the one whose children have neither's group, AA with AA; plasma, which flips the table; other shares; "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BloodtypePage, BloodtypePreview } from "./bloodtype-page";

const X = E.bloodtype;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (text: string) =>
  expect(
    screen
      .getAllByRole("status")
      .map((element) => plain(element.textContent))
      .join("|"),
  ).toContain(text);
const family = () => screen.findByRole("img", { name: X.view_family });
const words = (name: string) => plain(screen.getByRole("img", { name }).textContent);
const choose = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));
const pairs = (name: string) => screen.getByRole("img", { name }).querySelectorAll('[data-pair="suits"]').length;

beforeEach(() => {
  mockExperiments();
});

describe("who can give blood to whom", () => {
  it("opens with A and B, whose child can have O, every equation explained", async () => {
    renderWithProviders(<BloodtypePage />);
    expect(await family()).toBeInTheDocument();
    // One in the model, two in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    says(fill(X.play.status.children, { chances: "O (25 %), A (25 %), B (25 %), AB (25 %)" }));
    says(fill(X.play.status.foreign, { groups: "O, AB" }));
    says(fill(X.play.status.cells, { receiver: "O", donors: "O", share: "40.8 %" }));
    expect(words(X.view_family)).toContain("group O");
    expect(words(X.view_people)).toContain(fill(X.people.counted, { share: "40.9 %" }));
  });

  it("finds the couple whose children never have a parent's group, and one whose children always do", async () => {
    renderWithProviders(<BloodtypePage />);
    await family();
    choose(X.play.mother, "AB");
    choose(X.play.father, "OO");
    says(fill(X.play.status.children, { chances: "A (50 %), B (50 %)" }));
    says(fill(X.play.status.foreign, { groups: "A, B" }));
    choose(X.play.mother, "OO");
    says(fill(X.play.status.children, { chances: "O (100 %)" }));
    says(plain(X.play.status.familiar));
  });

  it("flips the table from red cells to plasma", async () => {
    renderWithProviders(<BloodtypePage />);
    await family();
    expect(pairs(X.view_giving_cells)).toBe(9);
    choose(X.play.receiver, "AB");
    says(fill(X.play.status.cells, { receiver: "AB", donors: "O, A, B, AB", share: "100.0 %" }));
    choose(X.play.product, X.play.products.plasma);
    expect(pairs(X.view_giving_plasma)).toBe(9);
    says(fill(X.play.status.plasma, { receiver: "AB", donors: "AB", share: "4.2 %" }));
    expect(words(X.view_giving_plasma)).toContain(X.giving.none);
  });

  it("reckons the shares anew for another population", async () => {
    renderWithProviders(<BloodtypePage />);
    await family();
    act(() => void setSlider(X.play.a, 1));
    act(() => void setSlider(X.play.b, 1));
    // 0.98² of the people.
    says(fill(X.play.status.cells, { receiver: "O", donors: "O", share: "96.0 %" }));
  });

  it("sets up the plasma for B", async () => {
    renderWithProviders(<BloodtypePage />);
    await family();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    says(fill(X.play.status.plasma, { receiver: "B", donors: "B, AB", share: "14.1 %" }));
  });

  it("previews a couple, no controls", async () => {
    renderWithProviders(<BloodtypePreview paused />);
    expect(await family()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
