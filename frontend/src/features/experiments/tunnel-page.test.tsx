/**
 * The page "Through the wall" against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the scene, the chart and the trick, every
 * equation explained; the share in words, below the wall's top, at it and above;
 * the electrons sent and found; the presets; the check cases' "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { TunnelPage, TunnelPreview } from "./tunnel-page";

const M = E.tunnel;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
/** The figure tile with this label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const dots = async () => (await scene()).querySelectorAll("circle").length - 1;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("through the wall", () => {
  it("draws the wave, the chart and the layers, every equation explained, and says how many get through", async () => {
    renderWithProviders(<TunnelPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(`${fill(S.short, { ev: "1.0" })} ${fill(S.per_thousand, { n: "17" })}`);
    expect(tile(M.play.exact_tile)).toContain("66");
    expect(tile(M.play.tenth_tile)).toContain("2.8");
  });

  it("finds each electron sent whole at one place, counts those behind, and a new wall begins the count anew", async () => {
    renderWithProviders(<TunnelPage />);
    await scene();
    press(M.play.one);
    await waitFor(async () => expect(await dots()).toBe(1));
    expect(tile(M.play.hits_tile)).toContain(fill(M.play.hits_note, { n: "1" }));
    press(M.play.hundred);
    await waitFor(async () => expect(await dots()).toBe(101));
    expect(tile(M.play.hits_tile)).toContain(fill(M.play.hits_note, { n: "101" }));
    setSlider(M.play.width, "0.3");
    await waitFor(async () => expect(await dots()).toBe(0));
  });

  it("has a sentence for every end of the sliders", async () => {
    renderWithProviders(<TunnelPage />);
    await scene();
    press(M.play.presets.microscope);
    await says(`${fill(S.short, { ev: "5.0" })} ${fill(S.one_in, { n: "22,000" })}`);
    press(M.play.presets.enough);
    await says(`${fill(S.over, { ev: "1.5" })} ${fill(S.per_thousand, { n: "933" })}`);
    expect(tile(M.play.tenth_tile)).toContain(M.play.tenth_none);
    setSlider(M.play.energy, "5");
    await says(`${S.level} ${fill(S.per_thousand, { n: "134" })}`);
    setSlider(M.play.energy, "4.9");
    await waitFor(() => expect(screen.getByText(/have enough energy to get over the wall, for/)).toBeInTheDocument());
  });

  it("sets up the microscope's gap from its check case", async () => {
    renderWithProviders(<TunnelPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(M.play.height)).toMatch(/^10\.0/));
    expect(sliderText(M.play.energy)).toMatch(/^5\.0/);
    expect(tile(M.play.tenth_tile)).toContain("9.9");
  });

  it("previews the wave alone, no controls", async () => {
    renderWithProviders(<TunnelPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
