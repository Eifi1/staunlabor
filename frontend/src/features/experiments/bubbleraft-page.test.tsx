/**
 * The page of the soap bubbles as metal against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; a gap that runs and one that stays; the perfect
 * row that leans; the foreign bubble that stops the gap; copper's numbers; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the raft waits for Run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BubbleraftPage, BubbleraftPreview } from "./bubbleraft-page";

const X = E.bubbleraft;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
/** With plain blanks: the page sets a number and its unit with one that does not break. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ")
    .replaceAll("\u00a0", " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_raft });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("the soap bubbles as metal", () => {
  it("draws the raft with its gap and both charts, every equation explained", async () => {
    renderWithProviders(<BubbleraftPage />);
    expect(await scene()).toHaveTextContent(X.scene.gap);
    for (const name of [X.view_push, X.view_copper]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toContain(fill(S.runs, { push: "6.0", needed: "5.44" }));
  });

  it("keeps the gap where it is under a weaker push, and pushes just enough at a press", async () => {
    renderWithProviders(<BubbleraftPage />);
    await scene();
    typeIn(X.play.push, "%", "5");
    expect(status()).toContain(fill(S.stays, { push: "5.0", starts: "5.44" }));
    press(X.play.enough);
    expect(sliderText(X.play.push)).toMatch(/^5\.6\b/);
    expect(status()).toContain(fill(S.runs, { push: "5.6", needed: "5.44" }));
  });

  it("holds without a gap up to the full push, and gives way all at once beyond it", async () => {
    renderWithProviders(<BubbleraftPage />);
    await scene();
    choose(X.play.perfect);
    expect(await scene()).not.toHaveTextContent(X.scene.gap);
    typeIn(X.play.push, "%", "50");
    expect(status()).toContain(fill(S.leans, { push: "50.0", lean: "0.08" }));
    typeIn(X.play.push, "%", "105");
    expect(status()).toContain(fill(S.all, { push: "105.0" }));
  });

  it("stops the gap at a foreign bubble", async () => {
    renderWithProviders(<BubbleraftPage />);
    await scene();
    expect(screen.queryByRole("slider", { name: X.play.surplus })).not.toBeInTheDocument();
    choose(X.play.foreign);
    expect(screen.getByRole("slider", { name: X.play.surplus })).toBeInTheDocument();
    expect(await scene()).toHaveTextContent(X.scene.foreign);
    expect(status()).toContain(fill(S.stuck, { push: "6.0", needed: "23.35" }));
    // Past the full push all climb by themselves but the one held 50 % more firmly.
    typeIn(X.play.push, "%", "105");
    expect(status()).toContain(fill(S.all_foreign, { push: "105.0" }));
    typeIn(X.play.surplus, "%", "5");
    typeIn(X.play.push, "%", "106");
    expect(status()).toContain(fill(S.all, { push: "106.0" }));
  });

  it("sets up the check cases, each with its row, its push and its copper", async () => {
    renderWithProviders(<BubbleraftPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: X.play.perfect })).toBeChecked();
    expect(status()).toContain(fill(S.leans, { push: "100.0", lean: "0.25" }));
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: X.play.foreign })).toBeChecked();
    expect(screen.getByRole("img", { name: X.view_copper }).textContent?.replaceAll("\u00a0", " ")).toContain("41 MPa");
  });

  it("previews the raft, no controls", async () => {
    renderWithProviders(<BubbleraftPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
