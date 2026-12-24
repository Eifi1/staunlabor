/**
 * The page of the Moon that brakes the day against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the scene, the
 * chart and the trick, every equation explained; today at first, the clock
 * standing; the rocks of 620 million years ago; turn and month equally long;
 * the friction that would have had the Moon at the earth; the check cases'
 * "Set it up"; time running; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoonbrakePage, MoonbrakePreview } from "./moonbrake-page";

const P = E.moonbrake;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the Moon that brakes the day", () => {
  it("draws the scene, the chart and the trick, every equation explained, today at first", async () => {
    renderWithProviders(<MoonbrakePage />);
    await scene();
    const chart = screen.getByRole("img", { name: P.view_chart });
    // One curve: the friction set is today's.
    expect(chart.querySelectorAll("polyline")).toHaveLength(1);
    expect(screen.getByRole("img", { name: P.view_meetings }).querySelectorAll("polyline")).toHaveLength(2);
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await said(S.today, { turn: "23.93 h", km: "384,399" });
    expect(screen.getByText(P.model.rocks)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("goes to the rocks of 620 million years ago, at a little more than half of today's friction", async () => {
    renderWithProviders(<MoonbrakePage />);
    const view = await scene();
    press(P.play.rocks);
    await said(S.past, { ga: "0.62", share: "51.5", turn: "22.04 h", km: "370,900" });
    expect(view).toHaveTextContent(fill(P.play.when.ago, { ga: "0.62" }));
    expect(screen.getByRole("img", { name: P.view_chart }).querySelectorAll("polyline")).toHaveLength(2);
  });

  it("goes to where one turn is as long as one month, with nothing left to pull", async () => {
    renderWithProviders(<MoonbrakePage />);
    const view = await scene();
    expect(view.querySelectorAll("[marker-end]")).toHaveLength(2);
    press(P.play.meeting);
    await said(S.locked, { ga: "15.10", share: "100.0", turn: `47.2 ${P.play.days}` });
    expect(view.querySelectorAll("[marker-end]")).toHaveLength(0);
  });

  it("says that today's friction cannot always have been, and when the sun is a red giant", async () => {
    renderWithProviders(<MoonbrakePage />);
    await scene();
    setSlider(P.play.time, "-4.42");
    await said(S.contact, { ga: "1.54", share: "100.0" });
    setSlider(P.play.friction, "30");
    await waitFor(() => expect(screen.queryByText(fill(S.contact, { ga: "1.54", share: "100.0" }))).toBeNull());
    setSlider(P.play.friction, "100");
    setSlider(P.play.time, "5");
    await waitFor(() => expect(screen.getByText((text) => text.endsWith(S.sun))).toBeInTheDocument());
  });

  it("says that 35 % of today's friction just fits the Moon's age", async () => {
    renderWithProviders(<MoonbrakePage />);
    await scene();
    setSlider(P.play.friction, "35");
    setSlider(P.play.time, "-4.42");
    await said(S.just, { ga: "4.41", share: "35.0" });
    setSlider(P.play.friction, "36");
    await said(S.contact, { ga: "4.29", share: "36.0" });
  });

  it("sets up the check case of the close approach", async () => {
    renderWithProviders(<MoonbrakePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await said(S.contact, { ga: "1.54", share: "100.0" });
  });

  it("lets time run once asked, and turns the earth", { timeout: 180_000 }, async () => {
    renderWithProviders(<MoonbrakePage />);
    await scene();
    press("Run");
    await waitFor(() => expect(screen.queryByText(fill(S.today, { turn: "23.93 h", km: "384,399" }))).toBeNull(), {
      timeout: 60_000,
    });
  });

  it("previews the Moon moving out, no controls", async () => {
    renderWithProviders(<MoonbrakePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
