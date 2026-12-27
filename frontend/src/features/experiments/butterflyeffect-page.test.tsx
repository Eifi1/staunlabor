/**
 * The butterfly's wing, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained;
 * every sentence of the status with a setting that gives it; the run on faked frames, its end and its new start; the check cases' "Set
 * it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ButterflyeffectPage, ButterflyeffectPreview } from "./butterflyeffect-page";

const X = E.butterflyeffect;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
/** The kit's stat tiles have status regions of their own, so all of them are read; every piece of `line` between its numbers must stand. */
const says = (line: string, ...numbers: string[]) => {
  const pieces = plain(line).split(/{{\w+}}/);
  const said = screen.getAllByRole("status").map((region) => plain(region.textContent));
  const found = said.find((text) => pieces.every((piece) => text.includes(piece)));
  expect(found, `${line} in ${said.join(" | ")}`).toBeDefined();
  for (const number of numbers) expect(found).toContain(number);
};
const wings = () => screen.findByRole("img", { name: X.view_wings });
const slide = (name: string, value: number) => act(() => void setSlider(name, value));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the butterfly's wing", () => {
  it("opens with two weathers a thousandth apart, all drawings and every equation explained", async () => {
    renderWithProviders(<ButterflyeffectPage />);
    expect(await wings()).toBeInTheDocument();
    for (const name of [X.view_time, X.view_precision, X.view_climate]) {
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    }
    // Five in the model, five check cases.
    expect(legends()).toHaveLength(10);
    says(P.status.start, "10⁻³");
  });

  it("shows one weather at first, then a difference, then two that go their own ways", async () => {
    renderWithProviders(<ButterflyeffectPage />);
    await wings();
    expect(screen.getByText(P.parted_not_yet)).toBeInTheDocument();
    slide(P.time, 5);
    says(P.status.alike, "5.00");
    slide(P.time, 8.6);
    says(P.status.opening, "8.60");
    slide(P.time, 30);
    says(P.status.apart, "8.64", "30.00", "21.79");
    // A twin that differs only in the twelfth digit has not parted by then.
    slide(P.digit, 12);
    expect(screen.getByText(P.parted_not_yet)).toBeInTheDocument();
  });

  it("lets the difference die out in calm air", async () => {
    renderWithProviders(<ButterflyeffectPage />);
    await wings();
    pick(P.airs.calm);
    slide(P.time, 50);
    says(P.status.calm, "10⁻¹³");
    expect(screen.getByText(P.parted_never)).toBeInTheDocument();
  });

  it("runs to the end, stands there and starts again from the beginning", async () => {
    renderWithProviders(<ButterflyeffectPage />);
    await wings();
    slide(P.time, 49.9);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const button = () => screen.getByRole("button", { name: /^(Start|Run|Resume|Pause)$/ });
    act(() => fireEvent.click(button()));
    for (let frame = 0; frame < 15; frame++) act(() => void vi.advanceTimersByTime(16));
    says(P.status.apart, "50.00");
    act(() => fireEvent.click(button()));
    for (let frame = 0; frame < 10; frame++) act(() => void vi.advanceTimersByTime(16));
    says(P.status.alike, "0.1");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<ButterflyeffectPage />);
    await wings();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    says(P.status.alike, "0.45");
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: P.airs.calm })).toBeChecked();
    says(P.status.calm, "50.00");
  });

  it("previews both paths, no controls", async () => {
    renderWithProviders(<ButterflyeffectPreview paused />);
    expect(await wings()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
