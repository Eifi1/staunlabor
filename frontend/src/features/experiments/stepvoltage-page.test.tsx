/**
 * The page of the lightning in the ground against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the page's stride, the feet together and the cow; the
 * step turned onto the circle; rocky ground; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StepvoltagePage, StepvoltagePreview } from "./stepvoltage-page";

const X = E.stepvoltage;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const scene = () => screen.findByRole("img", { name: X.view_ground });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  mockExperiments();
});

describe("the lightning in the ground", () => {
  it("draws ground, chart and funnel, every equation explained, and begins with 716 volts", async () => {
    renderWithProviders(<StepvoltagePage />);
    const view = within(await scene());
    expect(view.getByText("U = 716 V")).toBeInTheDocument();
    expect(view.getByText(fill(X.scene.strike, { distance: "20" }))).toBeInTheDocument();
    expect(view.getByText(fill(X.scene.lines, { apart: "200 V" }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_funnel })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(fill(P.status.person, { step: "716 V", together: "119 V" }))).toBeInTheDocument();
  });

  it("has less between feet held together and more between a cow's hooves", async () => {
    renderWithProviders(<StepvoltagePage />);
    await scene();
    pick(P.whos.together);
    expect(await screen.findByText(fill(P.status.together, { step: "119 V" }))).toBeInTheDocument();
    pick(P.whos.cow);
    expect(await screen.findByText(fill(P.status.cow, { step: "1.79 kV", together: "119 V" }))).toBeInTheDocument();
  });

  it("has nothing between the feet once the stride lies on the circle", async () => {
    renderWithProviders(<StepvoltagePage />);
    const view = within(await scene());
    setSlider(P.angle, "90");
    expect(await screen.findByText(plain(P.status.circle))).toBeInTheDocument();
    expect(view.getByText("U = 0 V")).toBeInTheDocument();
  });

  it("has twenty times as much on rock", async () => {
    renderWithProviders(<StepvoltagePage />);
    const view = within(await scene());
    pick(P.soils.rock);
    expect(await view.findByText("U = 14.3 kV")).toBeInTheDocument();
  });

  it("sets up the example of rock 100 m away", async () => {
    renderWithProviders(<StepvoltagePage />);
    const view = within(await scene());
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(await view.findByText("U = 573 V")).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.distance)).toMatch(/^100\b/));
    expect(screen.getByRole("radio", { name: P.soils.rock })).toBeChecked();
  });

  it("previews the stride, no controls", async () => {
    renderWithProviders(<StepvoltagePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
