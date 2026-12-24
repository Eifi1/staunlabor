/**
 * The page of the picture made of echoes against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the two views, every equation explained; what the status says of the wires at a low,
 * a middling and a high pitch, and with air at the skin; the picture begun anew, by hand and click by click; the
 * check cases' "Set it up"; and the preview. The picture itself needs a canvas, which the tests' browser lacks.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { UltrasoundPage, UltrasoundPreview } from "./ultrasound-page";

const U = E.ultrasound;
const S = U.play.status;
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const picture = () => screen.findByRole("img", { name: U.view_scan });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const apart = (gap: string) => S.apart.replace("{{gap}}", gap);

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the picture made of echoes", () => {
  it("draws the picture and the trade, every equation explained, and says which wires stand apart", async () => {
    renderWithProviders(<UltrasoundPage />);
    expect(await picture()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: U.view_trade })).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
    await says(`${apart("0.5")} ${S.deep}`);
  });

  it("separates finer pairs with a higher click and loses the deep ones", async () => {
    renderWithProviders(<UltrasoundPage />);
    await picture();
    setSlider(U.play.mhz, "1");
    await says(`${S.none} ${S.deep}`);
    setSlider(U.play.mhz, "10.5");
    await says(`${apart("0.15")} ${S.lost}`);
  });

  it("hears nothing through a gap of air", async () => {
    renderWithProviders(<UltrasoundPage />);
    await picture();
    act(() => fireEvent.click(screen.getByText(U.play.contacts.air)));
    await says(S.air.replace("{{db}}", "117"));
  });

  it("begins the picture anew, and one click adds the next line and stops the probe", async () => {
    renderWithProviders(<UltrasoundPage />);
    await picture();
    expect(sliderText(U.play.line)).toMatch(/^14/);
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await says(S.growing);
    press(U.play.click);
    const stands = sliderText(U.play.line);
    expect(stands).not.toMatch(/^(0\.0|14)/);
    expect(screen.getByRole("button", { name: "Run" })).toBeInTheDocument();
    setSlider(U.play.line, "59.5");
    await says(`${apart("0.5")} ${S.deep}`);
  });

  it("cuts the block open", async () => {
    renderWithProviders(<UltrasoundPage />);
    await picture();
    expect(screen.queryByText(U.scene.bone)).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(U.play.open) })));
    expect(await screen.findByText(U.scene.bone)).toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<UltrasoundPage />);
    await picture();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(S.air.replace("{{db}}", "117"));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(U.play.line)).toMatch(/^33/));
    await says(`${apart("0.5")} ${S.deep}`);
  });

  it("previews the picture, no controls", async () => {
    renderWithProviders(<UltrasoundPreview paused />);
    expect(await picture()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
