/**
 * The page of the blood in the centrifuge against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; what the status says freshly mixed, after ten minutes and a day, and with the rotor at
 * rest; that other blood is mixed afresh while another speed is not; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CentrifugePage, CentrifugePreview } from "./centrifuge-page";

const X = E.centrifuge;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the blood in the centrifuge", () => {
  it("draws the tubes and both charts, every equation explained, the blood freshly mixed", async () => {
    renderWithProviders(<CentrifugePage />);
    const view = await scene();
    for (const name of [X.view_clear, X.view_half]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(S.mixed);
    expect(view.textContent).toContain(fill(X.scene.speed, { rpm: "3,000", rcf: "1,409" }));
  });

  it("has the spun blood largely separated after ten minutes, the other after days", async () => {
    renderWithProviders(<CentrifugePage />);
    const view = await scene();
    press(X.play.ten_minutes.replace("\u00a0", " "));
    expect(status()).toContain(fill(S.separated, { spun: "81", rack: "0.2" }));
    expect(view.textContent).toContain(fill(X.scene.clear, { p: "81" }));
    press(X.play.one_day.replace("\u00a0", " "));
    expect(status()).toContain(fill(S.separated, { spun: "96", rack: "34" }));
  });

  it("goes on at another speed and mixes other blood afresh", async () => {
    renderWithProviders(<CentrifugePage />);
    await scene();
    setSlider(X.play.rpm, 0);
    press(X.play.ten_minutes.replace("\u00a0", " "));
    expect(status()).toContain(fill(S.standing, { spun: "0.2", rack: "0.2" }));
    setSlider(X.play.rpm, 1000);
    expect(status()).toContain(fill(S.spinning, { spun: "0.2", rack: "0.2" }));
    setSlider(X.play.haematocrit_pct, 40);
    expect(status()).toContain(S.mixed);
  });

  it("sets the check cases up, the rotor at rest for the lone cell", async () => {
    renderWithProviders(<CentrifugePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.cells)).toMatch(/^1(\D|$)/);
    expect(status()).toContain(fill(S.standing, { spun: "0.0", rack: "0.0" }));
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.cells)).toMatch(/^15/);
    expect(status()).toContain(fill(S.separated, { spun: "81", rack: "0.2" }));
  });

  it("previews the two tubes, no controls", async () => {
    renderWithProviders(<CentrifugePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
