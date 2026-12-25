/**
 * The X-ray tube's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; tungsten's lines at 100 kV, none at 60 and hardly any at 70; copper far above its
 * threshold; the bone's shadow; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { XraytubePage, XraytubePreview } from "./xraytube-page";

const X = E.xraytube;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(status()).toContain(line));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const TUNGSTEN = { metal: X.play.metals.tungsten, edge: "69.5", line: "59.3" };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("where X-rays come from", () => {
  it("starts with tungsten at 100 kV and its lines, every equation explained", async () => {
    renderWithProviders(<XraytubePage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.lines, { ...TUNGSTEN, end: "100" }));
    expect(screen.getByText(fill(X.view.heat, { heat: "992.4" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.view.contrast, { share: "40" }))).toBeInTheDocument();
  });

  it("moves the end with the voltage, and loses the lines below the threshold", async () => {
    renderWithProviders(<XraytubePage />);
    await scene();
    setSlider(X.play.voltage, "60");
    await says(fill(S.none, { ...TUNGSTEN, end: "60" }));
    expect(screen.getByText(fill(X.chart.end, { kev: "60" }))).toBeInTheDocument();
    setSlider(X.play.voltage, "70");
    await says(fill(S.barely, { ...TUNGSTEN, end: "70" }));
  });

  it("gives copper lines of its own, and says that their strength is an estimate", async () => {
    renderWithProviders(<XraytubePage />);
    await scene();
    pick(X.play.metals.copper);
    await says(fill(S.rough, { metal: X.play.metals.copper, end: "100", line: "8.0", edge: "9.0" }));
  });

  it("shows the bone more clearly at 50 kV than at 100", async () => {
    renderWithProviders(<XraytubePage />);
    await scene();
    setSlider(X.play.voltage, "50");
    await waitFor(() => expect(screen.getByText(fill(X.view.contrast, { share: "72" }))).toBeInTheDocument());
  });

  it("sets up the check case of copper at 40 kV without a filter", async () => {
    renderWithProviders(<XraytubePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.rough, { metal: X.play.metals.copper, end: "40", line: "8.0", edge: "9.0" }));
    expect(screen.getByText(fill(X.view.filter, { mm: "0.0" }))).toBeInTheDocument();
  });

  it("previews the tube at work, no controls", async () => {
    renderWithProviders(<XraytubePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
