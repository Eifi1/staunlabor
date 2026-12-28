/**
 * The sheet one atom thick, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the windows,
 * the steps and the trick's chart, every equation explained; the sheet found, missed and shown, each with its line; hidden anew; more
 * layers; a check case by "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GraphenePage, GraphenePreview } from "./graphene-page";

const G = E.graphene;
const P = G.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const windows = () => screen.findByRole("group", { name: G.view_windows });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (window: number) => press(fill(G.windows.name, { window: String(window) }));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, missing: string, window = "") =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(
    plain(fill(line, { missing, window })),
  );

beforeEach(() => {
  mockExperiments();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the sheet one atom thick", () => {
  it("draws the windows, the steps and the trick, every equation explained", async () => {
    renderWithProviders(<GraphenePage />);
    await windows();
    expect(screen.getByRole("img", { name: G.view_steps })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: G.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.hidden, "2.3");
  });

  it("says when the sheet is found, and takes no second answer", async () => {
    renderWithProviders(<GraphenePage />);
    await windows();
    pick(3);
    says(P.status.found, "2.3", "3");
    expect(screen.getByRole("button", { name: P.show })).toBeDisabled();
    pick(1);
    says(P.status.found, "2.3", "3");
  });

  it("says where the sheet lies when another window is tapped, by the keyboard too", async () => {
    renderWithProviders(<GraphenePage />);
    await windows();
    const first = screen.getByRole("button", { name: fill(G.windows.name, { window: "1" }) });
    act(() => void fireEvent.keyDown(first, { key: "Enter" }));
    says(P.status.missed, "2.3", "3");
  });

  it("shows the edge when asked, and hides the sheet anew", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    renderWithProviders(<GraphenePage />);
    await windows();
    press(P.show);
    says(P.status.shown, "2.3", "3");
    press(P.again);
    says(P.status.hidden, "2.3");
    pick(2);
    says(P.status.found, "2.3", "2");
  });

  it("lets less light through with more layers, up to none", async () => {
    renderWithProviders(<GraphenePage />);
    await windows();
    // Typed: the slider's own track is logarithmic.
    const field = screen.getByRole("textbox", { name: P.layers });
    act(() => void fireEvent.change(field, { target: { value: "1000" } }));
    act(() => void fireEvent.blur(field));
    says(P.status.hidden, ">99.9");
  });

  it("sets up five layers", async () => {
    renderWithProviders(<GraphenePage />);
    await windows();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.layers)).toMatch(/^5\b/);
    says(P.status.hidden, "10.5");
  });

  it("previews the steps, no controls", async () => {
    renderWithProviders(<GraphenePreview />);
    expect(await screen.findByRole("img", { name: G.view_steps })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
