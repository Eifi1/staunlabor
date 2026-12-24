/**
 * The blue glow's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the two views, every equation explained; the cone of a fast electron and
 * none of a slow one; another substance; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CherenkovPage, CherenkovPreview } from "./cherenkov-page";
import { useTried } from "./tried";

const C = E.cherenkov;
const S = C.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const cone = () => screen.findByRole("img", { name: C.view_cone });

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

describe("the blue glow in the water", () => {
  it("draws the cone and the spectrum, every equation explained, whole for whoever wants no motion", async () => {
    renderWithProviders(<CherenkovPage />);
    expect(await cone()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_spectrum })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.fast, { electron: "94.1", light: "75.2" }));
    expect(screen.getByText(fill(C.scene.angle, { deg: "37.0" }))).toBeInTheDocument();
    expect(screen.getByTestId("cone")).toBeInTheDocument();
    expect(screen.getByText(C.scene.water)).toBeInTheDocument();
  });

  it("has no cone for an electron slower than light in water", async () => {
    renderWithProviders(<CherenkovPage />);
    await cone();
    typeIn(`${C.play.energy} (MeV)`, "0.2");
    await says(fill(S.slow, { electron: "69.5", light: "75.2" }));
    expect(screen.getByText(C.scene.none)).toBeInTheDocument();
    expect(screen.queryByTestId("cone")).not.toBeInTheDocument();
    expect(screen.getAllByText(C.play.none)).toHaveLength(2);
  });

  it("lets the same electron outrun light where light is slower", async () => {
    renderWithProviders(<CherenkovPage />);
    await cone();
    typeIn(`${C.play.energy} (MeV)`, "0.2");
    setSlider(C.play.index, "1.5");
    await says(fill(S.fast, { electron: "69.5", light: "66.7" }));
    expect(screen.getByText(C.scene.substance)).toBeInTheDocument();
  });

  it("sets up the check cases, the electron at the end of its way", async () => {
    renderWithProviders(<CherenkovPage />);
    await cone();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(C.play.energy)).toMatch(/^5\.00/));
    expect(screen.getByText(fill(C.scene.angle, { deg: "41.0" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(C.play.energy)).toMatch(/^0\.52/));
    expect(screen.getByText(fill(C.scene.angle, { deg: "30.6" }))).toBeInTheDocument();
  });

  it("previews the flight, no controls", async () => {
    renderWithProviders(<CherenkovPreview paused />);
    expect(await cone()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
