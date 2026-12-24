/**
 * The page of the wind that makes the day longer against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the scene, the two
 * charts, every equation explained; 1 January at first, the year standing; the
 * shortest and the longest day; no wind; the El Niño of 2016; a check case's
 * "Set it up"; the year running; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DaylengthPage, DaylengthPreview } from "./daylength-page";

const P = E.daylength;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const chart = () => screen.getByRole("img", { name: P.view_chart });
const FIRST = { date: "1 January", ms: "0.19", cm: "9" };

beforeEach(() => {
  mockExperiments();
});

describe("the wind that makes the day longer", () => {
  it("draws the scene and the charts, every equation explained, 1 January at first", async () => {
    renderWithProviders(<DaylengthPage />);
    const view = await scene();
    // The eight streaks of air, each with its head.
    expect(view.querySelectorAll("[marker-end]")).toHaveLength(8);
    // One curve: the wind set is the ordinary year's.
    expect(chart().querySelectorAll("polyline")).toHaveLength(1);
    expect(screen.getByRole("img", { name: P.view_causes }).querySelectorAll("rect")).toHaveLength(6);
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await said(S.longer, FIRST);
    expect(screen.getByText(P.model.leap)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("has its shortest day on 7 August and its longest on 24 November", async () => {
    renderWithProviders(<DaylengthPage />);
    await scene();
    setSlider(P.play.day, "219");
    await said(S.shorter, { date: "7 August", ms: "0.63", cm: "29" });
    setSlider(P.play.day, "328");
    await said(S.longer, { date: "24 November", ms: "0.36", cm: "17" });
  });

  it("gives the ground all the spin when the wind is off", async () => {
    renderWithProviders(<DaylengthPage />);
    const view = await scene();
    press(P.play.calm);
    await said(S.calm, { ms: "2.36" });
    expect(view.querySelectorAll("[marker-end]")).toHaveLength(0);
    // The ordinary year stands beside it, dashed.
    expect(chart().querySelectorAll("polyline")).toHaveLength(2);
  });

  it("goes to the El Niño of January 2016", async () => {
    renderWithProviders(<DaylengthPage />);
    await scene();
    press(P.play.nino);
    await said(S.longer, { date: "6 January", ms: "0.96", cm: "45" });
  });

  it("sets up the check case of the shortest day", async () => {
    renderWithProviders(<DaylengthPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await said(S.shorter, { date: "7 August", ms: "0.63", cm: "29" });
  });

  it("lets the year run once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<DaylengthPage />);
    await scene();
    press("Run");
    await waitFor(() => expect(screen.queryByText(fill(S.longer, FIRST))).toBeNull(), { timeout: 60_000 });
  });

  it("previews the year, no controls", async () => {
    renderWithProviders(<DaylengthPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
