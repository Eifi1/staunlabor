/**
 * The page "The hill everyone sees differently" against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the stripes without a line at first and every equation
 * explained; the two hills and where their tops stand from near and far, and off the picture; the
 * mark; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ContrastchartPage, ContrastchartPreview } from "./contrastchart-page";

const C = E.contrastchart;
const P = C.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => document.querySelector("p[role=status]")?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const view = () => screen.findByRole("img", { name: C.view });
const lines = (drawing: Element) => drawing.querySelectorAll("path[fill=none]");
/** The distance's track is logarithmic: its number is typed. */
const goTo = (cm: string) => {
  const field = screen.getByRole("textbox", { name: `${P.distance} (cm)` });
  fireEvent.change(field, { target: { value: cm } });
  fireEvent.blur(field);
};

beforeEach(() => {
  mockExperiments();
});

describe("the hill everyone sees differently", () => {
  it("shows the stripes without a line first, every equation explained", async () => {
    renderWithProviders(<ContrastchartPage />);
    const drawing = await view();
    expect(lines(drawing)).toHaveLength(0);
    expect(status()).toBe(P.status.look);
    expect(screen.getByText(fill(P.contrast, { c: "3.2" }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.average, { s: "96" }))).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("lays one hill over the stripes and says where its top is, from near and from far", async () => {
    renderWithProviders(<ContrastchartPage />);
    const drawing = await view();
    pick(P.line_measured);
    expect(lines(drawing)).toHaveLength(2);
    expect(status()).toBe(fill(P.status.measured, { mm: "2.9" }));
    press(P.far);
    expect(status()).toBe(fill(P.status.measured, { mm: "14" }));
    press(P.near);
    pick(P.line_drawn);
    expect(status()).toBe(fill(P.status.drawn, { mm: "3.5" }));
    pick(P.line_none);
    expect(lines(drawing)).toHaveLength(0);
  });

  it("says so when the top is off the picture, on either side", async () => {
    renderWithProviders(<ContrastchartPage />);
    await view();
    pick(P.line_measured);
    setSlider(P.width, 60);
    await waitFor(() => expect(status()).toBe(fill(P.status.right, { mm: "2.9" })));
    setSlider(P.width, 5);
    goTo("600");
    await waitFor(() => expect(status()).toBe(fill(P.status.left, { mm: "29" })));
  });

  it("reads the stripes and the contrast at the mark", async () => {
    renderWithProviders(<ContrastchartPage />);
    await view();
    setSlider(P.up, 100);
    await waitFor(() => expect(screen.getByText(fill(P.contrast, { c: "0.1" }))).toBeInTheDocument());
    setSlider(P.across, 0);
    await waitFor(() => expect(screen.getByText(fill(P.average, { s: "37" }))).toBeInTheDocument());
    // Across a room the finest stripes of a small picture are too fine at any contrast.
    setSlider(P.across, 100);
    setSlider(P.width, 5);
    goTo("600");
    await waitFor(() => expect(screen.getByText(P.unseen)).toBeInTheDocument());
  });

  it("sets up a check case, with the measured hill", async () => {
    renderWithProviders(<ContrastchartPage />);
    const drawing = await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(lines(drawing)).toHaveLength(2);
    expect(sliderText(P.width)).toMatch(/^10/);
    expect(sliderText(P.across)).toMatch(/^0\b/);
  });

  it("previews the stripes with the measured hill, no controls", async () => {
    renderWithProviders(<ContrastchartPreview paused />);
    expect(lines(await view())).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
