/**
 * The page of the golden ratio against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the
 * pentagram's three hits at the finest tolerance; the Parthenon's two, gone at 0.4 percent, and its two lengths chosen by hand;
 * another ratio looked for; the sticks, drawn anew, fewer and more; the next hit; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GoldenratioPage, GoldenratioPreview } from "./goldenratio-page";

const G = E.goldenratio;
const P = G.play;
const S = P.status;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replaceAll(`{{${key}}}`, value), text);
const says = (...parts: string[]) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(
      plain(parts.join(" ")),
    ),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const choose = (name: string, place: number) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name }), { target: { value: String(place) } }));
const scene = () => screen.findByRole("img", { name: G.view_pentagram });
const tolerance = (value: string) => {
  const field = screen.getByRole("textbox", { name: `${P.tolerance} (%)` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
const hits = (target: string, about: string, many: string, pairs: string) =>
  fill(S.hits, { target, tolerance: about, hits: many, pairs });

beforeEach(() => mockExperiments());

describe("the golden ratio, measured", () => {
  it("draws the pentagram and the trick, every equation explained, and finds three hits", async () => {
    renderWithProviders(<GoldenratioPage />);
    await scene();
    expect(await screen.findByRole("img", { name: G.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(11));
    const exact = fill(S.exact, { ratio: "1.618", target: "φ" });
    await says(hits("φ", "2.00", "3", "6"), exact, S.counts);
    tolerance("0.01");
    await says(hits("φ", "0.01", "3", "6"), exact, S.counts);
    expect(screen.getAllByTestId("hit")).toHaveLength(3);
    expect(screen.getAllByTestId("tape")).toHaveLength(2);
  });

  it("finds two hits at the Parthenon, none with a finer ruler, and more for another ratio", async () => {
    renderWithProviders(<GoldenratioPage />);
    await scene();
    pick(P.things.parthenon);
    expect(screen.getByRole("img", { name: G.view_parthenon })).toBeInTheDocument();
    const above = fill(S.above, { ratio: "1.625", off: "0.43", target: "φ" });
    await says(hits("φ", "2.00", "2", "91"), above, S.counts);
    press(P.next);
    await says(hits("φ", "2.00", "2", "91"), fill(S.below, { ratio: "1.600", off: "1.11", target: "φ" }), S.counts);
    press(P.next);
    tolerance("0.4");
    await says(hits("φ", "0.40", "0", "91"), above, S.misses);
    expect(screen.queryByTestId("hit")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.next })).toBeDisabled();
    tolerance("2");
    pick("√3");
    await says(hits("√3", "2.00", "4", "91"), fill(S.below, { ratio: "1.625", off: "6.18", target: "√3" }), S.misses);
  });

  it("takes any two lengths, never the same twice", async () => {
    renderWithProviders(<GoldenratioPage />);
    await scene();
    pick(P.things.parthenon);
    choose(P.first, 1);
    choose(P.second, 9);
    await says(hits("φ", "2.00", "2", "91"), fill(S.above, { ratio: "2.247", off: "38.89", target: "φ" }), S.misses);
    const taken = screen.getAllByRole<HTMLOptionElement>("option", { name: G.lengths.top_step });
    expect(taken.map((option) => option.disabled)).toEqual([false, true]);
  });

  it("draws sticks by lot, others at a press, and as many as asked", async () => {
    renderWithProviders(<GoldenratioPage />);
    await scene();
    expect(screen.queryByRole("button", { name: P.draw })).not.toBeInTheDocument();
    pick(P.things.sticks);
    expect(screen.getByRole("img", { name: G.view_sticks })).toBeInTheDocument();
    const line = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
    await waitFor(() => expect(line().join(" ")).toContain(plain(hits("φ", "2.00", "2", "91"))));
    press(P.draw);
    await waitFor(() => expect(line().join(" ")).toContain(plain(hits("φ", "2.00", "5", "91"))));
    setSlider(P.sticks, "20");
    await waitFor(() => expect(line().join(" ")).toMatch(/190/));
    setSlider(P.sticks, "2");
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(4));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<GoldenratioPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(hits("φ", "2.00", "2", "91"), fill(S.above, { ratio: "1.717", off: "6.13", target: "φ" }), S.misses);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByRole("img", { name: G.view_sticks })).toBeInTheDocument();
  });

  it("previews the pentagram, no controls", async () => {
    renderWithProviders(<GoldenratioPreview />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
