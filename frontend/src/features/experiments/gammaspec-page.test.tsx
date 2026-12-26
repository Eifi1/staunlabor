/**
 * The gamma spectrum's page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the drawings and every equation explained; the mark on a line, between two, and where the sample sends nothing; the
 * crystals; the pulses' run; a check case's "Set it up"; the unknown sample; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GammaspecPage, GammaspecPreview } from "./gammaspec-page";
import { useTried } from "./tried";

const T = E.gammaspec;
const S = T.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
/** The play's line under the sliders: the kit's tiles have empty status regions of their own. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => plain(element.textContent ?? ""))
    .find((text) => text.length > 20);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const view = () => screen.findByRole("img", { name: T.view_spectrum });
const CAESIUM = `${T.nuclei["Cs-137"]} (Cs-137)`;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the gamma spectrum", () => {
  it("draws the mushroom's spectrum with the mark on caesium, every equation explained", async () => {
    renderWithProviders(<GammaspecPage />);
    const drawing = await view();
    expect(screen.getByRole("img", { name: T.view_close })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_twin })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(fill(S.one, { kev: "661.7", names: CAESIUM }));
    expect(within(drawing).getByTestId("mark")).toBeInTheDocument();
    expect(within(drawing).getByTestId("edge")).toBeInTheDocument();
    expect(drawing.innerHTML).not.toContain("NaN");
  });

  it("goes on to the sample's next line, potassium's", async () => {
    renderWithProviders(<GammaspecPage />);
    await view();
    press(T.play.next);
    await waitFor(() => expect(status()).toContain("(K-40)"));
  });

  it("finds two nuclei between two lines of the granite in iodide, and none there in germanium", async () => {
    renderWithProviders(<GammaspecPage />);
    await view();
    choose(T.play.granite);
    setSlider(T.play.mark, "596");
    await waitFor(() => expect(status()).toMatch(/Tl-208.*Bi-214/));
    choose(T.play.germanium);
    await waitFor(() => expect(status()).toBe(fill(S.none, { kev: "596.0" })));
  });

  it("says that a banana sends nothing where the table has caesium", async () => {
    renderWithProviders(<GammaspecPage />);
    await view();
    choose(T.play.banana);
    setSlider(T.play.mark, "661.7");
    await waitFor(() => expect(status()).toBe(fill(S.absent, { kev: "661.7", names: CAESIUM })));
  });

  it("has nothing to say before the first pulse", async () => {
    renderWithProviders(<GammaspecPage />);
    await view();
    setSlider(T.play.counts, "0");
    await waitFor(() => expect(status()).toBe(plain(S.empty)));
  });

  it("sets up germanium's check: cobalt, its blur and its mark", async () => {
    renderWithProviders(<GammaspecPage />);
    await view();
    const setups = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(setups).toHaveLength(6);
    act(() => fireEvent.click(setups[3]));
    await waitFor(() => expect(status()).toContain("(Co-60)"));
    expect(sliderText(T.play.blur)).toContain("0.21");
  });

  it("shows an unknown sample and says why it is granite, or that the guess does not fit", async () => {
    renderWithProviders(<GammaspecPage />);
    await view();
    expect(screen.getByRole("img", { name: T.guess.view })).toBeInTheDocument();
    expect(screen.getByText(T.guess.ask)).toBeInTheDocument();
    press(T.play.banana);
    expect(screen.getByText(T.guess.wrong)).toBeInTheDocument();
    press(T.play.granite);
    expect(screen.getByText(plain(T.guess.because.granite))).toBeInTheDocument();
    press(T.guess.other);
    expect(screen.getByText(T.guess.ask)).toBeInTheDocument();
  });

  it("previews the granite's spectrum", async () => {
    renderWithProviders(<GammaspecPreview paused />);
    expect(await view()).toBeInTheDocument();
  });
});
