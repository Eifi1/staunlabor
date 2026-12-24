/**
 * The page "Light gives the element away" against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the spectra, the steps and the
 * trick's line, every equation explained; hydrogen's four lines at the start; the
 * claims and what they leave unexplained; the riddle lamps; the sun; the jump that
 * can only go down; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BalmerPage, BalmerPreview } from "./balmer-page";
import { useTried } from "./tried";

const M = E.balmer;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const there = (element: string, count: string, all: string) => fill(S.there, { element, there: count, all });
/** What the play says of the lines, whichever of the page's status lines it is. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const card = () => within(screen.getByRole("group", { name: M.play.card }));
const claim = (element: string) => act(() => fireEvent.click(card().getByRole("button", { name: element })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const spectrum = () => screen.findByRole("img", { name: M.view_spectrum });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("light gives the element away", () => {
  it("draws the spectra, the steps and the trick, every equation explained, hydrogen's four lines first", async () => {
    renderWithProviders(<BalmerPage />);
    await spectrum();
    expect(screen.getByRole("img", { name: M.view_ladder })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.seen, { n: "4" }));
    expect(screen.getByText(M.model.air_numbers)).toBeInTheDocument();
  });

  it("explains hydrogen's tube with hydrogen, and says what helium leaves over", async () => {
    renderWithProviders(<BalmerPage />);
    await spectrum();
    claim(M.elements.helium);
    await says(`${there("Helium", "0", "5")} ${fill(S.left, { rest: "4", n: "4" })}`);
    claim(M.elements.hydrogen);
    await says(`${there("Hydrogen", "4", "4")} ${there("Helium", "0", "5")} ${S.short}`);
    claim(M.elements.helium);
    await says(`${there("Hydrogen", "4", "4")} ${S.fits}`);
  });

  it("goes through the riddle lamps, each with nothing claimed yet", async () => {
    renderWithProviders(<BalmerPage />);
    await spectrum();
    claim(M.elements.hydrogen);
    act(() => fireEvent.click(screen.getByRole("button", { name: M.play.first })));
    await says(fill(S.seen, { n: "9" }));
    claim(M.elements.hydrogen);
    claim(M.elements.helium);
    await says(`${there("Hydrogen", "4", "4")} ${there("Helium", "5", "5")} ${S.fits}`);
    act(() => fireEvent.click(screen.getByRole("button", { name: M.play.next })));
    await waitFor(() => expect(screen.getByText(fill(M.play.caption_riddle, { k: "2", n: "8" }))).toBeInTheDocument());
    expect(card().getByRole("button", { name: M.elements.hydrogen })).toHaveAttribute("aria-pressed", "false");
  });

  it("finds hydrogen and sodium among the sun's dark lines, and no helium", async () => {
    renderWithProviders(<BalmerPage />);
    await spectrum();
    pick(M.play.light_sun);
    await says(fill(S.seen_sun, { n: "17" }));
    claim(M.elements.hydrogen);
    claim(M.elements.sodium);
    await says(`${there("Hydrogen", "4", "4")} ${there("Sodium", "2", "2")} ${fill(S.sun, { k: "6", n: "17" })}`);
    claim(M.elements.helium);
    await waitFor(() => expect(screen.getByText(fill(M.play.of, { there: "0", all: "5" }))).toBeInTheDocument());
  });

  it("lets a jump only go down: moving one end past the other takes the other along", async () => {
    renderWithProviders(<BalmerPage />);
    await spectrum();
    setSlider(M.play.lower, "4");
    await waitFor(() => expect(sliderText(M.play.upper)).toMatch(/^5\b/));
    setSlider(M.play.upper, "2");
    await waitFor(() => expect(sliderText(M.play.lower)).toMatch(/^1\b/));
    expect(screen.getByText(`${M.play.ultraviolet}, ${M.play.in_vacuum}`)).toBeInTheDocument();
  });

  it("sets up sodium in the sun and the coarse spectroscope", async () => {
    renderWithProviders(<BalmerPage />);
    await spectrum();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(`${there("Sodium", "2", "2")} ${fill(S.sun, { k: "2", n: "17" })}`);
    act(() => fireEvent.click(buttons[5]));
    await says(`${there("Helium", "5", "5")} ${S.fits}`);
  });

  it("previews a lamp and the card, no controls", async () => {
    renderWithProviders(<BalmerPreview paused />);
    expect(await spectrum()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
