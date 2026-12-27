/**
 * The page about striking and pressing a nail against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; one blow after the other; both sentences of the status line;
 * a heavier hammer; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the picture stands after three blows.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HammernailPage, HammernailPreview } from "./hammernail-page";

const X = E.hammernail;
const S = X.play.status;
/** A line of the catalogue with its hard spaces plain, as `plain` makes the page's. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** Every status region's words: the kit's tiles have empty ones of their own. */
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
/** By its name, whether its spaces are hard or plain. */
const named = (text: string) => ({ name: (name: string) => plain(name) === plain(text) });
const button = (name: string) => screen.getByRole("button", named(name));
const press = (name: string) => act(() => fireEvent.click(button(name)));
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
const scene = async () => plain((await screen.findByRole("img", { name: X.view_scene })).textContent ?? "");
const count = (n: string, of: string) => fill(X.scene.count, { n, of });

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

describe("striking and pressing a nail", () => {
  it("draws the three nails, the force and the trick, every equation explained", async () => {
    renderWithProviders(<HammernailPage />);
    const drawn = await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", named(name))).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    for (const name of [X.scene.struck, X.scene.pressed, X.scene.leaned]) expect(drawn).toContain(name);
    // After three blows, and what the hand and a whole weight press.
    for (const depth of ["38.5 mm", "0.4 mm", "13.4 mm"]) expect(drawn).toContain(depth);
    expect(drawn).toContain(count("3", "5"));
    expect(status()).toContain(fill(S.more, { n: "5", goal: "2,310", gain: "92", push: "25", pressed: "0.4" }));
  });

  it("strikes one blow after the other until the nail is in, then takes a new one", async () => {
    renderWithProviders(<HammernailPage />);
    await scene();
    press(X.play.once);
    expect(await scene()).toContain("44.8 mm");
    press(X.play.once);
    expect(await scene()).toContain("50.0 mm");
    expect(button(X.play.once)).toBeDisabled();
    press(X.play.fresh);
    expect(await scene()).toContain(count("0", "5"));
    expect(button(X.play.fresh)).toBeDisabled();
  });

  it("needs a single blow with the strongest push over the longest swing", async () => {
    renderWithProviders(<HammernailPage />);
    await scene();
    type(X.play.push, "N", "100");
    type(X.play.path, "cm", "100");
    expect(status()).toContain(fill(S.one, { goal: "2,310", gain: "23", push: "100", pressed: "1.7" }));
    expect(await scene()).toContain(count("1", "1"));
  });

  it("drives the nail no further with a hammer four times as heavy", async () => {
    renderWithProviders(<HammernailPage />);
    await scene();
    type(X.play.hammer, "kg", "2");
    expect(await scene()).toContain(count("3", "5"));
    expect(status()).toContain(fill(S.more, { n: "5", goal: "2,310", gain: "92", push: "25", pressed: "0.4" }));
  });

  it("sets up the textbook's hammer after its second blow", async () => {
    renderWithProviders(<HammernailPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[1]));
    const drawn = await scene();
    expect(drawn).toContain(count("2", "6"));
    expect(drawn).toContain("28.9 mm");
    expect(drawn).toContain("22.5 N");
  });

  it("shows only the three nails in the preview", async () => {
    renderWithProviders(<HammernailPreview paused />);
    expect(await scene()).toContain(count("3", "5"));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
