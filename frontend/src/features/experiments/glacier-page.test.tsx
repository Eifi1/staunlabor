/**
 * The page "The glacier flows" against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the ice cut open and from above, the
 * trick's two charts, every equation explained; the years run by; half the
 * thickness, a sixteenth of the speed; the frozen bed; the wide field; the check
 * cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import type { Words } from "@/test/catalogue";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GlacierPage, GlacierPreview } from "./glacier-page";

const M = E.glacier;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line above the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const ice = () => screen.findByRole("img", { name: M.view_side });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** A check case's "Set it up", by the case's title. */
async function setUp(title: string) {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  const at = Object.values<Words>(E.checks.cases.glacier).findIndex((c) => c.title === title);
  act(() => fireEvent.click(buttons[at]));
}

beforeEach(() => mockExperiments());

describe("the glacier flows", () => {
  it("draws the ice from the side and from above and the charts, every equation explained", async () => {
    renderWithProviders(<GlacierPage />);
    await ice();
    for (const name of [M.view_top, M.view_profile, M.view_thickness]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(P.status.running);
    expect(screen.getByText(M.model.sixteen_numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("the Aletsch as measured: five years, a kilometre at the surface, less at the rock", async () => {
    renderWithProviders(<GlacierPage />);
    await ice();
    await setUp(E.checks.cases.glacier.aletsch.title);
    await waitFor(() => expect(status()).toBe(fill(P.status.moved, { years: "5.0", top: "1,020", foot: "287" })));
  });

  it("half as thick is a sixteenth as fast, until the ice is too thin to halve", async () => {
    renderWithProviders(<GlacierPage />);
    await ice();
    press(P.halve);
    await waitFor(() => expect(status()).toContain(fill(P.status.half, { before: "205", now: "12.8" })));
    for (let i = 0; i < 3; i++) press(P.halve);
    expect(screen.getByRole("button", { name: P.halve })).toBeDisabled();
    setSlider(P.thickness, "800");
    await waitFor(() => expect(status()).not.toContain("a sixteenth"));
  });

  it("ice below its melting point is frozen to the rock and does not slide", async () => {
    renderWithProviders(<GlacierPage />);
    await ice();
    const slide = screen.getByRole("slider", { name: P.slide });
    expect(slide).toBeEnabled();
    setSlider(P.temperature, "-5");
    await waitFor(() => expect(status()).toContain(P.status.frozen));
    expect(slide).toBeDisabled();
  });

  it("on a wide field the ice leaves the picture and pushes harder than any real glacier", async () => {
    renderWithProviders(<GlacierPage />);
    await ice();
    pick(P.ground_wide);
    await waitFor(() => expect(status()).toContain(fill(P.status.steep, { kpa: "339" })));
    expect(screen.getByText(P.caption_wide)).toBeInTheDocument();
  });

  it("watches a slow glacier longer when a case sets it up", async () => {
    renderWithProviders(<GlacierPage />);
    await ice();
    await setUp(E.checks.cases.glacier.slab.title);
    await waitFor(() => expect(status()).toContain("After 50 years the ice at the surface is 105 m further"));
    pick(fill(P.watch_years, { years: "500" }));
    await waitFor(() => expect(status()).toBe(`${P.status.start} ${P.status.frozen}`));
  });

  it("previews the ice, no controls", async () => {
    renderWithProviders(<GlacierPreview paused />);
    expect(await ice()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
