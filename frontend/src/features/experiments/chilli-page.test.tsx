/**
 * The chilli page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the five mouths of the buttons and what each opens; the line for temperatures nobody measured; the check
 * cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChilliPage, ChilliPreview } from "./chilli-page";

const X = E.chilli;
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

describe("the chilli that opens the heat sensor", () => {
  it("draws the thermometer, the channels and the charts, and explains every equation", async () => {
    renderWithProviders(<ChilliPage />);
    const drawing = await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toContain(fill(S.chilli, { t: "37", open: "49", like: "43" }));
    expect(drawing).toHaveTextContent(fill(X.scene.open, { n: "10", all: "20" }).replace(/\s/g, " "));
  });

  it("opens as many channels with hot soup as with chilli, more with both, and few in a cold mouth", async () => {
    renderWithProviders(<ChilliPage />);
    await scene();
    press(X.play.choice.plain);
    expect(status()).toContain(fill(S.plain, { t: "37", open: "20" }));
    press(X.play.choice.soup);
    expect(status()).toContain(fill(S.plain, { t: "43", open: "50" }));
    press(X.play.choice.both);
    expect(status()).toContain(fill(S.chilli, { t: "43", open: "79", like: "49" }));
    press(X.play.choice.cold);
    expect(status()).toContain(fill(S.cooled, { t: "20", open: "1", usual: "20" }));
    press(X.play.choice.chilli);
    expect(status()).toContain(fill(S.chilli, { t: "37", open: "49", like: "43" }));
  });

  it("says when the chilli stands for a temperature nobody measured", async () => {
    renderWithProviders(<ChilliPage />);
    await scene();
    expect(document.body.textContent).not.toContain(X.play.beyond);
    setSlider(X.play.capsaicin_nm, 100);
    expect(status()).toContain(fill(S.chilli, { t: "37", open: "94", like: "56" }));
    expect(document.body.textContent).toContain(X.play.beyond);
  });

  it("changes the shares, not the temperature, with the nerve cell's voltage", async () => {
    renderWithProviders(<ChilliPage />);
    await scene();
    setSlider(X.play.voltage_mv, -100);
    expect(status()).toContain(fill(S.chilli, { t: "37", open: "25", like: "43" }));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<ChilliPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.capsaicin_nm)).toMatch(/^100/);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.temperature_c)).toMatch(/^31/);
    expect(status()).toContain(fill(S.cooled, { t: "31", open: "19", usual: "20" }));
  });

  it("previews the channels, no controls", async () => {
    renderWithProviders(<ChilliPreview />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
