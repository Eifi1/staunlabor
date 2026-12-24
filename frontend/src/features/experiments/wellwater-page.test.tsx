/**
 * The page of the well that flows by itself against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the tap shut, open and past what comes by itself,
 * until the neighbour's well stops; a well on the hill; the finer sand's end; a place set onto the neighbour's; the check
 * cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WellwaterPage, WellwaterPreview } from "./wellwater-page";

const X = E.wellwater;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_land });

beforeEach(() => {
  mockExperiments();
});

describe("the well that flows by itself", () => {
  it("draws the valley, the neighbour's curve and the hose, every equation explained", async () => {
    renderWithProviders(<WellwaterPage />);
    await scene();
    for (const name of [X.view_chart, X.view_hose]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.self, { q: "10.0", free: "22.4" }));
    expect(status()).toContain(fill(S.next, { q: "3.5", alone: "5.1" }));
    expect(screen.getByRole("button", { name: X.play.to_start })).toBeDisabled();
  });

  it("opens the tap, shuts it, and pumps until the neighbour's well stops", async () => {
    renderWithProviders(<WellwaterPage />);
    await scene();
    press(X.play.to_open);
    expect(status()).toContain(fill(S.self, { q: "22.4", free: "22.4" }));
    expect(status()).toContain(fill(S.next, { q: "1.4", alone: "5.1" }));
    expect(screen.getByRole("button", { name: X.play.to_open })).toBeDisabled();
    typeIn(X.play.take, "l/s", "0");
    expect(status()).toContain(fill(S.shut, { m: "19.2", free: "22.4" }));
    typeIn(X.play.take, "l/s", "35");
    expect(status()).toContain(fill(S.pump, { q: "35.0", m: "10.9" }));
    expect(status()).toContain(fill(S.dry, { alone: "5.1" }));
    press(X.play.to_start);
    expect(status()).toContain(fill(S.self, { q: "10.0", free: "22.4" }));
  });

  it("opens the tap to the slider's end in the coarse sand, where more would come by itself", async () => {
    renderWithProviders(<WellwaterPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.sands.coarse })));
    press(X.play.to_open);
    expect(sliderText(X.play.take)).toMatch(/^60\.0\b/);
    expect(status()).toContain(fill(S.self, { q: "60.0", free: "111.9" }));
  });

  it("gives nothing by itself on the hill, and offers no open tap there", async () => {
    renderWithProviders(<WellwaterPage />);
    await scene();
    typeIn(X.play.take, "l/s", "0");
    typeIn(X.play.place, "km", "1.5");
    expect(status()).toContain(fill(S.low, { m: "5.0" }));
    expect(screen.getByRole("button", { name: X.play.to_open })).toBeDisabled();
  });

  it("gives out in the fine sand, and sets a well beside the neighbour's, never onto it", async () => {
    renderWithProviders(<WellwaterPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.sands.fine })));
    typeIn(X.play.take, "l/s", "60");
    expect(status()).toContain(fill(S.limit, { limit: "22.2" }));
    typeIn(X.play.place, "km", "6.75");
    expect(sliderText(X.play.place)).toMatch(/^6\.8\b/);
  });

  it("sets up a check case's well", async () => {
    renderWithProviders(<WellwaterPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.place)).toMatch(/^6\.5\b/);
    expect(sliderText(X.play.take)).toMatch(/^40\.0\b/);
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(fill(S.dry, { alone: "5.1" }));
  });

  it("previews the valley with both wells, no controls", async () => {
    renderWithProviders(<WellwaterPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
