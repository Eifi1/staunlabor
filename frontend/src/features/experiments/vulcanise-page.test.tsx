/**
 * The tyre's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; raw rubber, small pieces, a loose net, a soft and a stiff one; the bridges coming
 * by themselves; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { VulcanisePage, VulcanisePreview } from "./vulcanise-page";

const V = E.vulcanise;
const P = V.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: V.view_scene });

beforeEach(() => mockExperiments());

describe("sulphur makes the tyre", () => {
  it("draws the net, the charts and the bars, every equation explained, raw at first", async () => {
    renderWithProviders(<VulcanisePage />);
    await scene();
    for (const name of [V.view_chart, V.view_bars]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // In a folded part, where jsdom gives a drawing no role.
    expect(screen.getByLabelText(V.view_wood)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(await screen.findByText(P.status.raw)).toBeInTheDocument();
    expect(screen.getByText(V.scene.flows)).toBeInTheDocument();
  });

  it("makes small pieces first, then a loose net", async () => {
    renderWithProviders(<VulcanisePage />);
    await scene();
    typeIn(P.bridges, "0.4");
    expect(await screen.findByText(fill(P.status.pieces, { bridges: "0.40" }))).toBeInTheDocument();
    typeIn(P.bridges, "1");
    expect(await screen.findByText(fill(P.status.loose, { bridges: "1.0", share: "80" }))).toBeInTheDocument();
  });

  it("carries the kilogram as soft rubber, and is short of stretch with very many bridges", async () => {
    renderWithProviders(<VulcanisePage />);
    await scene();
    press(P.soft);
    expect(
      await screen.findByText(fill(P.status.holds, { bridges: "14.0", share: "100", times: "1.12", limit: "6.8" })),
    ).toBeInTheDocument();
    expect(screen.getByText(fill(V.scene.piece, { count: "40", all: "40" }))).toBeInTheDocument();
    press(P.dense);
    expect(await screen.findByText(fill(P.status.short, { bridges: "168", limit: "2.0" }))).toBeInTheDocument();
    press(P.raw);
    expect(await screen.findByText(P.status.raw)).toBeInTheDocument();
  });

  it("stops the bridges that come by themselves when another rubber is chosen", async () => {
    renderWithProviders(<VulcanisePage />);
    await scene();
    press("Start");
    expect(await screen.findByRole("button", { name: "Pause" })).toBeInTheDocument();
    press(P.soft);
    expect(await screen.findByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("sets a check case up, its whole rubber", async () => {
    renderWithProviders(<VulcanisePage />);
    await scene();
    setSlider(P.mass, 500);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.bridges)).toMatch(/^33\.50?\b/);
    expect(sliderText(P.mass)).toMatch(/^193\b/);
  });

  it("previews the net, without a control", async () => {
    renderWithProviders(<VulcanisePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
