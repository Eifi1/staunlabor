/**
 * The strip of two metals' page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the scene, the coil and the
 * trick's drawing, every equation explained; straight at 20 °C, its contact
 * closing at 70.1 °C; warmed to 120 °C it bends up, brass outside, 5.99 mm and
 * 6.9°, and touches the contact; cooled to −40 °C it bends down; turned over it
 * reaches the contact as it cools, at −30.1 °C; the best thicknesses, 6.14 mm
 * at 120 °C; two equal metals stay straight; the check cases' "Set it up"; the
 * preview.
 *
 * The strip warms only when started, so no frame runs here.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BimetalPage, BimetalPreview } from "./bimetal-page";

const B = E.bimetal;
const S = B.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: which way the strip bends, then the contact. */
const status = () =>
  screen.getAllByRole("status").find((element) => /strip|contact/i.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: B.view_scene });
const degrees = (t: number) => `${formatNumber(t, 0, "en")} °C`;
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  act(() => fireEvent.click(buttons[index]));
};

beforeEach(() => {
  mockExperiments();
});

describe("the strip of two metals", () => {
  it("draws the strip, its coil and the trick, every equation explained, straight at 20 °C", async () => {
    renderWithProviders(<BimetalPage />);
    await scene();
    expect(screen.getByRole("img", { name: B.view_coil })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(`${fill(S.flat, { t: "20 °C" })} ${fill(S.switch, { t: "70.1 °C" })}`);
    expect(sliderText(B.play.temp)).toMatch(/^20\b/);
    expect(screen.getByText(B.model.tip_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.numbers)).toBeInTheDocument();
  });

  it("warmed to 120 °C bends up, brass outside, 5.99 mm and 6.9°, and touches the contact", async () => {
    renderWithProviders(<BimetalPage />);
    await scene();
    setSlider(B.play.temp, "120");
    const up = fill(S.up, { t: "120 °C", outer: B.play.outer.brass, tip: "5.99 mm" });
    await waitFor(() => expect(status()).toBe(`${up} ${S.closed}`));
    expect(screen.getByText("6.9°")).toBeInTheDocument();
    setSlider(B.play.temp, "-40");
    const down = fill(S.down, { t: degrees(-40), outer: B.play.outer.steel, tip: "3.59 mm" });
    await waitFor(() => expect(status()).toBe(`${down} ${fill(S.switch, { t: "70.1 °C" })}`));
  });

  it("turned over reaches the contact as it cools, at −30.1 °C, steel outside", async () => {
    renderWithProviders(<BimetalPage />);
    await scene();
    press(B.play.swap);
    const at = `${formatNumber(-30.06622, 1, "en")} °C`;
    await waitFor(() => expect(status()).toBe(`${fill(S.flat, { t: "20 °C" })} ${fill(S.switch, { t: at })}`));
    setSlider(B.play.temp, "-40");
    const up = fill(S.up, { t: degrees(-40), outer: B.play.outer.steel, tip: "3.59 mm" });
    await waitFor(() => expect(status()).toBe(`${up} ${S.closed}`));
  });

  it("splits the same millimetre best, steel 0.42 mm on brass 0.58 mm: 6.14 mm at 120 °C", async () => {
    renderWithProviders(<BimetalPage />);
    await scene();
    press(B.play.best);
    await waitFor(() => expect(sliderText(B.play.top_thick)).toMatch(/^0\.42\b/));
    expect(sliderText(B.play.bottom_thick)).toMatch(/^0\.58\b/);
    expect(screen.getByRole("button", { name: B.play.best })).toBeDisabled();
    setSlider(B.play.temp, "120");
    await waitFor(() => expect(status()).toContain("6.14 mm"));
  });

  it("two equal metals stay straight and never reach the contact", async () => {
    renderWithProviders(<BimetalPage />);
    await scene();
    const top = screen.getByRole("combobox", { name: B.play.top });
    act(() => fireEvent.change(top, { target: { value: "brass" } }));
    await waitFor(() => expect(status()).toBe(`${S.same} ${S.never}`));
    expect(screen.getByRole("button", { name: B.play.best })).toBeDisabled();
  });

  it("sets up the checks: the contact just closed at 71 °C, and the dial thermometer's 91.2°", async () => {
    renderWithProviders(<BimetalPage />);
    await scene();
    await setUp(4);
    const up = fill(S.up, { t: "71 °C", outer: B.play.outer.brass, tip: "3.06 mm" });
    await waitFor(() => expect(status()).toBe(`${up} ${S.closed}`));
    await setUp(5);
    await waitFor(() => expect(screen.getByText("91.2°")).toBeInTheDocument());
  });

  it("previews the strip warming and cooling, no controls", async () => {
    renderWithProviders(<BimetalPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
