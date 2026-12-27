/**
 * The page of the molecules' doorman against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the demon's work to the end and its bill; the visitor's door; the door left open; the
 * check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the molecules stand still until a button moves them on.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MaxwelldemonPage, MaxwelldemonPreview } from "./maxwelldemon-page";

const X = E.maxwelldemon;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const account = () => screen.getByRole("img", { name: X.view_account });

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

describe("the molecules' doorman", () => {
  it("draws the boxes, the accounts and the course, and explains every equation", async () => {
    renderWithProviders(<MaxwelldemonPage />);
    const drawing = await scene();
    expect(drawing).toHaveTextContent(fill(X.scene.left, { t: "300" }));
    expect(drawing).toHaveTextContent(fill(X.scene.right, { t: "300" }));
    expect(account()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_course })).toBeInTheDocument();
    // Three in the model, six check cases.
    expect(legends()).toHaveLength(9);
    expect(screen.getByText(new RegExp(P.status.demon.split("{{")[0]))).toBeInTheDocument();
  }, 60_000);

  it("sorts to the end: one side hot, the other cold, and the notes dearer than what they bought", async () => {
    renderWithProviders(<MaxwelldemonPage />);
    const drawing = await scene();
    press(P.finish);
    expect(await screen.findByText(P.status.sorted)).toBeInTheDocument();
    expect(drawing).toHaveTextContent(fill(X.scene.left, { t: "127" }));
    expect(drawing).toHaveTextContent(fill(X.scene.right, { t: "599" }));
    expect(account()).toHaveTextContent(fill(X.account.worth, { e: "81" }));
    expect(account().textContent).toMatch(/1.?183/);
    expect(screen.getByRole("button", { name: P.finish })).toBeDisabled();
  }, 60_000);

  it("keeps the gas and its notes when only the temperature is changed, and begins again when fast is", async () => {
    renderWithProviders(<MaxwelldemonPage />);
    const drawing = await scene();
    press(P.finish);
    setSlider(P.temperature, 600);
    expect(drawing).toHaveTextContent(fill(X.scene.left, { t: "254" }));
    expect(screen.getByText(P.status.sorted)).toBeInTheDocument();
    setSlider(P.threshold, 2);
    expect(drawing).toHaveTextContent(fill(X.scene.left, { t: "600" }));
    expect(account()).toHaveTextContent(fill(X.account.price, { e: "0" }));
  }, 60_000);

  it("gives the visitor a door to open and shut, and says when nobody keeps it", async () => {
    renderWithProviders(<MaxwelldemonPage />);
    await scene();
    pick(P.keepers.you);
    expect(screen.queryByRole("button", { name: P.finish })).not.toBeInTheDocument();
    press(P.open_door);
    press(P.shut_door);
    expect(screen.getByRole("button", { name: P.open_door })).toBeInTheDocument();
    pick(P.keepers.open);
    expect(screen.getByText(P.status.open)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: P.open_door })).not.toBeInTheDocument();
  }, 60_000);

  it("sets the check cases up", async () => {
    renderWithProviders(<MaxwelldemonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(P.status.sorted)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[0]));
    expect(screen.queryByText(P.status.sorted)).not.toBeInTheDocument();
    expect(sliderText(P.temperature)).toMatch(/^300/);
  }, 60_000);

  it("previews the boxes, no controls", async () => {
    renderWithProviders(<MaxwelldemonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
