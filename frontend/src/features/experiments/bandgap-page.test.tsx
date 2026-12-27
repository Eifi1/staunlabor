/**
 * The band gap's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained; the
 * second electron that fills the band, the bands pushed together until they meet, atoms too far apart and a single one; the solids,
 * their warmth and light; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BandgapPage, BandgapPreview } from "./bandgap-page";

const B = E.bandgap;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line on the row: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(plain(line)));
const solidSays = (...parts: string[]) =>
  waitFor(() => expect(plain(screen.getByTestId("solid").textContent)).toBe(parts.join(" ")));
const chain = () => screen.findByRole("img", { name: B.view.chain });
const press = (element: HTMLElement) => act(() => fireEvent.click(element));
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

beforeEach(() => {
  mockExperiments();
  // Whoever wants no motion: what is read here does not wait for a frame.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the band gap", () => {
  it("draws the row, the gap and the chart, every equation explained, and half fills the band", async () => {
    renderWithProviders(<BandgapPage />);
    await chain();
    expect(screen.getByRole("img", { name: B.view.gap })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view.chart })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getAllByTestId("atom")).toHaveLength(8);
    expect(screen.getAllByTestId("occupied")).toHaveLength(4);
    await says(B.status.half);
  });

  it("fills the band with a second electron, until the bands meet", async () => {
    renderWithProviders(<BandgapPage />);
    await chain();
    press(screen.getByRole("radio", { name: B.play.electrons_2 }));
    await says(fill(B.status.full, { gap: "2.36" }));
    expect(screen.getAllByTestId("occupied")).toHaveLength(8);
    setSlider(B.play.spacing, "0.2");
    await says(B.status.overlap);
  });

  it("tells atoms too far apart and a single one from a band", async () => {
    renderWithProviders(<BandgapPage />);
    await chain();
    setSlider(B.play.spacing, "0.8");
    await says(B.status.loose);
    setSlider(B.play.atoms, "1");
    await says(B.status.one);
    expect(screen.getAllByTestId("atom")).toHaveLength(1);
  });

  it("lets visible light through fused quartz and not through silicon", async () => {
    renderWithProviders(<BandgapPage />);
    await chain();
    await solidSays(fill(B.solid.none, { n: "6.9·10⁻⁵⁷" }), fill(B.solid.passes, { ev: "2.25" }));
    expect(screen.queryByTestId("dot")).not.toBeInTheDocument();
    press(screen.getByRole("button", { name: B.solid.silicon }));
    await solidSays(fill(B.solid.some, { n: "9.9·10⁹" }), fill(B.solid.taken, { ev: "2.25" }));
    expect(screen.getAllByTestId("dot")).toHaveLength(9);
    type(B.solid.light, "nm", "2000");
    await solidSays(fill(B.solid.some, { n: "9.9·10⁹" }), fill(B.solid.passes, { ev: "0.62" }));
  });

  it("sets up a case", async () => {
    renderWithProviders(<BandgapPage />);
    await chain();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    press(buttons[0]);
    await waitFor(() => expect(screen.getAllByTestId("atom")).toHaveLength(6));
    press(buttons[2]);
    await says(fill(B.status.full, { gap: "2.36" }));
  });

  it("previews the row, no controls", async () => {
    renderWithProviders(<BandgapPreview paused />);
    expect(await chain()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
