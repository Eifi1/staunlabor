/**
 * The page "Why the table has such gaps" against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the seats, the table and the energies, every equation
 * explained; electrons put in one by one, by the row, by the clock and by a tap on the table; a
 * true sentence for a full row, a lone electron and the exceptions; the levels that fill and make no
 * noble gas; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PeriodicPage, PeriodicPreview } from "./periodic-page";
import { useTried } from "./tried";

const M = E.periodic;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(statuses()).toContain(lines.join(" ")));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const seats = () => screen.findByRole("img", { name: M.view_seats });
/** The figure tile with this label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const put = (n: number) => act(() => setSlider(M.play.electrons, n));
const at = (name: string, line: string, free = "") => fill(line, { name, free });
const NEON = [at("Neon", S.full), fill(S.most, { ev: "21.56" })];
const SODIUM = [at("Sodium", S.opens), fill(S.least, { ev: "5.14" })];

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the gaps in the table", () => {
  it("begins at neon, draws its four views and explains every equation", async () => {
    renderWithProviders(<PeriodicPage />);
    await seats();
    for (const name of [M.view_table, M.view_chart, M.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(...NEON);
    expect(tile(M.play.free_row)).toContain(fill(M.play.free_note, { n: "8" }));
    expect(tile(M.play.energy)).toContain(fill(M.play.energy_note, { ev: "16.0" }));
    expect(tile(M.play.felt)).toContain("5.85");
  });

  it("puts one more in, takes one out, fills the row and starts again at hydrogen", async () => {
    renderWithProviders(<PeriodicPage />);
    await seats();
    press(M.play.more);
    await says(...SODIUM);
    expect(tile(M.play.felt)).toContain("2.20");
    press(M.play.fill);
    await says(at("Argon", S.full), fill(S.most, { ev: "15.76" }));
    press(M.play.less);
    await says(at("Chlorine", S.open_one), fill(S.costs, { ev: "12.97" }));
    press("Start again");
    await says(at("Hydrogen", S.opens), fill(S.least, { ev: "13.60" }));
    expect(screen.getByRole("button", { name: M.play.less })).toBeDisabled();
    expect(tile(M.play.energy)).toContain(M.play.bracketed);
  });

  it("says where NIST's table and the rule part, on both sides", async () => {
    renderWithProviders(<PeriodicPage />);
    await seats();
    put(24);
    const chromium = [at("Chromium", S.open, "12"), fill(S.costs, { ev: "6.77" })];
    await says(...chromium, fill(S.by_nist, { seating: "[Ar] 4s¹ 3d⁵" }));
    choose(M.play.orders.measured);
    await says(...chromium, fill(S.by_rule, { seating: "[Ar] 4s² 3d⁴" }));
    expect(screen.getByText(M.play.captions.measured)).toBeInTheDocument();
  });

  it("shows that a full level makes no noble gas, and an open one can", async () => {
    renderWithProviders(<PeriodicPage />);
    await seats();
    choose(M.play.orders.levels);
    await says(fill(S.level_noble, { name: "Neon", n: "2" }));
    put(18);
    await says(fill(S.level_open_noble, { name: "Argon", n: "3", free: "10" }));
    press(M.play.fill);
    await says(fill(S.level_metal, { name: "Nickel", n: "3" }));
    put(27);
    await says(fill(S.level_open_one, { name: "Cobalt", n: "3" }));
    put(26);
    await says(fill(S.level_open, { name: "Iron", n: "3", free: "2" }));
    expect(screen.getByText(M.chart.captions.levels)).toBeInTheDocument();
    expect(screen.getByText(M.play.table_captions.levels)).toBeInTheDocument();
  });

  it("goes to 118 by the rule and to 108 where only NIST's elements are known", async () => {
    renderWithProviders(<PeriodicPage />);
    await seats();
    put(118);
    await says(at("Oganesson", S.full), S.unknown);
    expect(screen.getByRole("button", { name: M.play.more })).toBeDisabled();
    choose(M.play.orders.measured);
    await waitFor(() => expect(sliderText(M.play.electrons)).toMatch(/^108/));
  });

  it("has a finished sentence for every element", async () => {
    renderWithProviders(<PeriodicPage />);
    await seats();
    const names = Object.values<string>(M.elements);
    expect(names).toHaveLength(118);
    names.forEach((name, i) => {
      put(i + 1);
      const said = statuses().find((line) => line?.startsWith(`${name}: `));
      expect(said, name).toBeDefined();
      expect(said).not.toMatch(/\{\{|experiments\.|undefined|NaN/);
    });
  });

  it("fills up to an element tapped in the table, and not at a tap beside them", async () => {
    renderWithProviders(<PeriodicPage />);
    await seats();
    const table = screen.getByRole("img", { name: M.view_table });
    const [, , wide, high] = (table.getAttribute("viewBox") ?? "").split(" ").map(Number);
    vi.spyOn(table, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, wide, high));
    const box = [...table.querySelectorAll("text")].find((text) => text.textContent === "Fe");
    const [clientX, clientY] = ["x", "y"].map((name) => Number(box?.getAttribute(name)));
    act(() => fireEvent.click(table, { clientX, clientY: clientY - 4 }));
    await says(at("Iron", S.open, "10"), fill(S.costs, { ev: "7.90" }));
    act(() => fireEvent.click(table, { clientX: wide / 2, clientY: 3 }));
    await says(at("Iron", S.open, "10"), fill(S.costs, { ev: "7.90" }));
  });

  it("sets up its check cases", async () => {
    renderWithProviders(<PeriodicPage />);
    await seats();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(fill(S.level_metal, { name: "Nickel", n: "3" }));
    act(() => fireEvent.click(buttons[1]));
    await says(at("Radon", S.full), fill(S.most, { ev: "10.75" }));
    act(() => fireEvent.click(buttons[5]));
    await says(...SODIUM);
  });

  it("previews the seats alone, no controls", async () => {
    renderWithProviders(<PeriodicPreview paused />);
    expect(await seats()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
