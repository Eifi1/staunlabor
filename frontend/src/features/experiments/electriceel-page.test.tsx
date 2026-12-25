/**
 * The page of the battery made of cells against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the large eel in fresh water; the sea, and the
 * cells stacked anew for it; the small eel's leap at an arm; a check case's "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the current waits, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ElectriceelPage, ElectriceelPreview } from "./electriceel-page";
import { useTried } from "./tried";

const X = E.electriceel;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The status as the page writes it, its spaces plain: a number and its unit stand on one line there. */
const status = () => screen.getAllByRole("status").map((element) => element.textContent?.replaceAll("\u00a0", " "));
const says = (...lines: string[]) => waitFor(() => expect(status()).toContain(lines.join(" ")));
const scene = (contact: keyof typeof X.view_scene = "water") =>
  screen.findByRole("img", { name: X.view_scene[contact] });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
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

describe("a battery made of cells", () => {
  it("starts with 600 volts in fresh water, every equation explained", async () => {
    renderWithProviders(<ElectriceelPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_chart, X.view_cell]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByRole("radio", { name: P.fishes.large })).toBeChecked();
    await says(
      fill(S.row, { cells: "4,000", open: "600 V" }),
      fill(S.water, { current: "638 mA", left: "255 V" }),
      fill(S.share, { power: "163 W", share: "98" }),
    );
  });

  it("loses its volts in the sea, and gets its power back with the cells stacked anew", async () => {
    renderWithProviders(<ElectriceelPage />);
    await scene();
    choose(P.kinds.sea);
    await says(
      fill(S.row, { cells: "4,000", open: "600 V" }),
      fill(S.water, { current: "1.11 A", left: "888 mV" }),
      fill(S.share, { power: "985 mW", share: "0.6" }),
    );
    act(() => fireEvent.click(screen.getByRole("button", { name: P.restack })));
    await waitFor(() => expect(sliderText(P.cells)).toMatch(/^154\b/));
    expect(sliderText(P.columns)).toMatch(/^1,?818\b/);
    expect(screen.getByRole("button", { name: P.restack })).toBeDisabled();
    expect(screen.getByRole("radio", { name: P.fishes.large })).not.toBeChecked();
  });

  it("sends the small eel's current through an arm", async () => {
    renderWithProviders(<ElectriceelPage />);
    await scene();
    choose(P.fishes.small);
    choose(P.contacts.leap);
    expect(await scene("leap")).toBeInTheDocument();
    choose(P.contacts.arm);
    expect(await scene("arm")).toBeInTheDocument();
    await says(
      fill(S.row, { cells: "1,320", open: "198 V" }),
      fill(S.arm, { current: "79.8 mA", target: "42.6 mA" }),
      fill(S.share, { power: "9.69 W", share: "95" }),
    );
  });

  it("sets up a check case, its stack and its water", async () => {
    renderWithProviders(<ElectriceelPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(P.cells)).toMatch(/^2\b/));
    expect(sliderText(P.cell_ohm)).toMatch(/^906/);
    act(() => fireEvent.click(buttons[4]));
    expect(await scene("arm")).toBeInTheDocument();
  });

  it("previews the current running, no controls", async () => {
    renderWithProviders(<ElectriceelPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
