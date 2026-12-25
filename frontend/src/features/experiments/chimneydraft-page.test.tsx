/**
 * The page of the chimney that draws against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the house's chimney in winter and the best heat;
 * hotter than that, less gets through; in summer the air comes down, at one temperature nothing moves; the solar tower;
 * a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChimneydraftPage, ChimneydraftPreview } from "./chimneydraft-page";

const X = E.chimneydraft;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number, whose name carries its unit. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the chimney that draws", () => {
  it("draws the columns and the charts, every equation explained, and draws in winter", async () => {
    renderWithProviders(<ChimneydraftPage />);
    await scene();
    for (const name of [X.view_chart, X.view_heat]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.up, { pa: "34.1", v: "2.34", kg: "3.68" }));
    expect(status()).toContain(fill(S.best, { best: "283", share: "95" }));
    expect(screen.getByText(fill(X.play.weight, { kg: "10.2" }))).toBeInTheDocument();
  });

  it("lets less through beyond the best heat, though it pulls harder", async () => {
    renderWithProviders(<ChimneydraftPage />);
    await scene();
    typeIn(`${X.play.inside} (°C)`, "800");
    expect(status()).toContain(fill(S.up, { pa: "73.8", v: "5.48", kg: "3.40" }));
    expect(status()).toContain(fill(S.best, { best: "283", share: "88" }));
  });

  it("turns round in summer, stands still at one temperature, and draws again in winter", async () => {
    renderWithProviders(<ChimneydraftPage />);
    await scene();
    press(X.play.summer);
    expect(status()).toContain(fill(S.down, { pa: "3.12", v: "0.59", kg: "1.34" }));
    typeIn(`${X.play.outside} (°C)`, "20");
    expect(status()).toContain(S.still);
    press(X.play.winter);
    expect(status()).toContain(fill(S.up, { pa: "34.1", v: "2.34", kg: "3.68" }));
  });

  it("sets the solar tower, and the boiler maker's stack from the check cases", async () => {
    renderWithProviders(<ChimneydraftPage />);
    await scene();
    press(X.play.tower);
    expect(sliderText(X.play.height)).toMatch(/^194\.6\b/);
    expect(screen.getByRole("radio", { name: X.play.sheet })).toBeChecked();
    expect(status()).toContain("12.7 m/s");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.height)).toMatch(/^30\.5\b/);
    expect(screen.getByRole("radio", { name: X.play.soot })).toBeChecked();
    expect(status()).toContain("168 Pa");
  });

  it("previews a fire that warms the chimney, no controls", async () => {
    renderWithProviders(<ChimneydraftPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
