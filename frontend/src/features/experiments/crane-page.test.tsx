/**
 * The page of the crane that leans back when empty against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; empty it is pulled back, full forward, at half the
 * load by nothing; too much at the jib's end tips it, and so does no counterweight, and too much of it; a check case's
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CranePage, CranePreview } from "./crane-page";

const X = E.crane;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number; the field's name carries the unit. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the crane that leans back when empty", () => {
  it("draws the crane, the load chart and the trick, every equation explained, empty and pulled back", async () => {
    renderWithProviders(<CranePage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.back, { tm: "30.5", x: "0.75" }));
  });

  it("is pulled forwards when full and by nothing at half the load moment", async () => {
    renderWithProviders(<CranePage />);
    await scene();
    typeIn(X.play.reach, "m", "50");
    press(X.play.hang_full);
    expect(sliderText(X.play.load)).toMatch(/^1\.30\b/);
    expect(status()).toContain(fill(S.front, { tm: "42.7", x: "1.02" }));
    expect(status()).not.toContain(fill(S.over, { allowed: "1.30" }));
    press(X.play.hang_even);
    expect(status()).toContain(S.even);
    press(X.play.hang_none);
    expect(status()).toContain(fill(S.back, { tm: "22.3", x: "0.55" }));
  });

  it("tips forwards over its load curve, stands with ballast, and says the load is too much either way", async () => {
    renderWithProviders(<CranePage />);
    await scene();
    typeIn(X.play.reach, "m", "50");
    typeIn(X.play.load, "t", "2.5");
    expect(status()).toContain(S.falls_front.split("{{x}}")[0]);
    expect(status()).toContain(fill(S.over, { allowed: "1.30" }));
    typeIn(X.play.ballast, "t", "40");
    expect(status()).toContain(S.front.split("{{tm}}")[0]);
    expect(status()).toContain(fill(S.over, { allowed: "1.30" }));
  });

  it("falls forwards without its counterweight and backwards with too much of it", async () => {
    renderWithProviders(<CranePage />);
    await scene();
    typeIn(X.play.counter, "t", "0");
    expect(status()).toContain(S.falls_front.split("{{x}}")[0]);
    expect(screen.getByText(X.play.tips_bare)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.hang_even })).toBeDisabled();
    typeIn(X.play.counter, "t", "20");
    expect(status()).toContain(S.falls_back.split("{{x}}")[0]);
  });

  it("sets up the load that tips it", async () => {
    renderWithProviders(<CranePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.load)).toMatch(/^2\.07\b/);
    expect(status()).toContain("1.90");
  });

  it("previews the trolley on its way, no controls", async () => {
    renderWithProviders(<CranePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
