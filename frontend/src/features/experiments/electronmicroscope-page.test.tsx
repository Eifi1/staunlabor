/**
 * The two microscopes' page against the engine's defaults (`src/test/experiments.ts`): the drawings, every
 * equation explained; the virus that light loses and electrons show; the lens open too wide, too narrow and
 * best; the two atoms only the corrected lens separates; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ElectronmicroscopePage, ElectronmicroscopePreview } from "./electronmicroscope-page";
import { useTried } from "./tried";

const M = E.electronmicroscope;
const S = M.play.status;
const line = (text: string, detail: string, seen: string) =>
  text.replace("{{detail}}", detail).replace("{{seen}}", seen);
const says = (light: string, electrons: string, limit: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(
      `${light} ${electrons} ${limit}`,
    ),
  );
const scenes = () => screen.findByRole("img", { name: M.view_scenes });
const pick = (value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: M.play.thing }), { target: { value } }));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

const NO_LIGHT = line(S.light, "240", S.seen.hidden);

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("seeing without light", () => {
  it("draws both pictures, the sizes and the opening, every equation explained", async () => {
    renderWithProviders(<ElectronmicroscopePage />);
    expect(await scenes()).toBeInTheDocument();
    const sizes = screen.getByRole("img", { name: M.view_sizes });
    expect(screen.getByRole("img", { name: M.view_opening })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(NO_LIGHT, line(S.electrons, "0.34", S.seen.shape), S.best);
    // Hair, blood cell and bacterium in light; both viruses and the DNA with electrons only; the atoms not at all.
    expect(sizes.querySelectorAll('[data-by="light"]')).toHaveLength(3);
    expect(sizes.querySelectorAll('[data-by="electrons"]')).toHaveLength(3);
    expect(sizes.querySelectorAll('[data-by="none"]')).toHaveLength(1);
  });

  it("shows a bacterium in light, and no virus even in violet", async () => {
    renderWithProviders(<ElectronmicroscopePage />);
    await scenes();
    setSlider(M.play.colour, "380");
    const electrons = line(S.electrons, "0.34", S.seen.shape);
    await says(line(S.light, "166", S.seen.hidden), electrons, S.best);
    pick("bacterium");
    await says(line(S.light, "166", S.seen.shape), electrons, S.best);
  });

  it("separates two atoms only with the corrector and the lens opened for it", async () => {
    renderWithProviders(<ElectronmicroscopePage />);
    await scenes();
    pick("atoms");
    await says(NO_LIGHT, line(S.electrons, "0.34", S.seen.hidden), S.best);
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.lens_corrected })));
    await says(NO_LIGHT, line(S.electrons, "0.34", S.seen.hidden), S.narrow);
    press(M.play.set_best);
    await says(NO_LIGHT, line(S.electrons, "0.09", S.seen.blurred), S.best);
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.lens_round })));
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((element) => element.textContent?.endsWith(` ${S.wide}`))).toBe(true),
    );
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<ElectronmicroscopePage />);
    await scenes();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(M.play.voltage)).toMatch(/^75\b/));
    expect(sliderText(M.play.opening)).toMatch(/^20\.0/);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByRole("combobox", { name: M.play.thing })).toHaveValue("dna"));
  });

  it("previews both pictures, no controls", async () => {
    renderWithProviders(<ElectronmicroscopePreview paused />);
    expect(await scenes()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
