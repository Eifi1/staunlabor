/**
 * The echo tube's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the tube from the side, the echo over
 * time and the spectra, the trick's chart and every equation explained; the
 * clap at the rim coming back as a knock 13 dB under it after 0.291 s and the
 * tube whistling on, nothing of it called in the middle; a tube too narrow to
 * whistle; the whistle sent and a tube twice as long; the check cases' "Set it
 * up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EchoPage, EchoPreview } from "./echo-page";
import { useTried } from "./tried";

const H = E.echo;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls: when the echo is back and what follows. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" s "))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the echo tube", () => {
  it("draws the tube, the echo over time, the spectra and the trick, every equation explained", async () => {
    renderWithProviders(<EchoPage />);
    expect(await screen.findByRole("img", { name: H.view_tube })).toBeInTheDocument();
    expect(screen.getByText(H.trace.caption)).toBeInTheDocument();
    expect(screen.getByText(H.spectrum.caption)).toBeInTheDocument();
    expect(await screen.findByText(H.arrival.caption)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(H.model.sweep)).toBeInTheDocument();
    expect(screen.getByText(H.sweet.numbers)).toBeInTheDocument();
  });

  it("brings the clap back as a dull knock after 0.291 s, and the tube whistles on above 503 Hz", async () => {
    renderWithProviders(<EchoPage />);
    await screen.findByRole("img", { name: H.view_tube });
    const knock = fill(H.play.status.clap, { delay: "0.291", db: "13" });
    expect(status()).toBe(`${knock} ${fill(H.play.status.sweep, { fc: "503" })}`);
    expect(tile(H.play.delay)).toContain("0.291");
    expect(tile(H.play.cutoff)).toContain("503");
    // At 250 Hz: the walls 2.02 dB, the open end 2.89 dB, 4.91 dB together.
    expect(tile(H.play.walls)).toContain("2.02");
    expect(tile(H.play.end)).toContain("2.89");
    expect(tile(H.play.together)).toContain("4.91");
    expect(sliderText(H.play.frequency)).toMatch(/^250\b/);
  });

  it("called in the middle, nothing whistles on; in a tube 5 cm wide the cross mode starts too high", async () => {
    renderWithProviders(<EchoPage />);
    await screen.findByRole("img", { name: H.view_tube });
    pick(H.play.places.middle);
    await waitFor(() => expect(status()).toContain(H.play.status.middle));
    pick(H.play.places.rim);
    setSlider(H.play.diameter, "5");
    await waitFor(() => expect(status()).toContain(fill(H.play.status.narrow, { fc: "4,023" })));
  });

  it("sends the whistle, and twice the tube's length doubles the delay", async () => {
    renderWithProviders(<EchoPage />);
    await screen.findByRole("img", { name: H.view_tube });
    press(H.play.calls.whistle);
    await waitFor(() => expect(status()?.startsWith(H.play.status.tone.split("{{")[0])).toBe(true));
    setSlider(H.play.length, "100");
    await waitFor(() => expect(tile(H.play.delay)).toContain("0.583"));
  });

  it("sets up the hot day's case, the narrow tube's and the cut-off's", async () => {
    renderWithProviders(<EchoPage />);
    await screen.findByRole("img", { name: H.view_tube });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(tile(H.play.delay)).toContain("0.287"));
    expect(sliderText(H.play.air)).toMatch(/^30\b/);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(H.play.diameter)).toMatch(/^5\b/));
    expect(sliderText(H.play.frequency)).toMatch(/^50\b/);
    // The cut-off's case: the page's tube at 600 Hz, where the cross mode is back after 0.534 s.
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(tile(H.play.cross)).toContain("0.534"));
  });

  it("previews the tube with the clap running down it, no controls", async () => {
    renderWithProviders(<EchoPreview paused />);
    expect(await screen.findByRole("img", { name: H.view_tube })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
