/**
 * The page "A football that is a wave" against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the film,
 * the count, the setup and the trick, every equation explained; molecules sent and counted; every line of the status with a setting that
 * gives it; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BuckywavePage, BuckywavePreview } from "./buckywave-page";

const X = E.buckywave;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const film = () => screen.findByRole("img", { name: X.view_film });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(line));

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion: nothing runs by itself.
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

afterEach(() => vi.unstubAllGlobals());

describe("a football that is a wave", () => {
  it("draws the film, the count, the setup and the trick, every equation explained", async () => {
    renderWithProviders(<BuckywavePage />);
    await film();
    for (const name of [X.view_chart, X.view_setup, X.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    says(`${S.none} ${fill(S.more, { um: "55" })}`);
  });

  it("sends one or a hundred, and counts them", async () => {
    renderWithProviders(<BuckywavePage />);
    await film();
    press(P.one);
    says(`${S.single} ${fill(S.more, { um: "55" })}`);
    press(P.hundred);
    says(`${fill(S.many, { n: "101" })} ${fill(S.more, { um: "55" })}`);
  });

  it("blurs the second stripe when the speeds differ, and says so", async () => {
    renderWithProviders(<BuckywavePage />);
    await film();
    setSlider(P.spread, 60);
    says(`${S.none} ${fill(S.one, { um: "55" })}`);
    setSlider(P.spread, 0);
    says(`${S.none} ${fill(S.more, { um: "55" })}`);
    expect(screen.getByText(P.reach_endless)).toBeInTheDocument();
  });

  it("closes the stripes of heavier things into one blot, on a film with as many dots", async () => {
    renderWithProviders(<BuckywavePage />);
    await film();
    press(P.hundred);
    pick(X.things.giant);
    says(`${fill(S.many, { n: "100" })} ${fill(S.blot, { um: "1.6", beam: "10.5" })}`);
    pick(X.things.clump);
    says(`${fill(S.many, { n: "100" })} ${fill(S.blot, { um: "0.2", beam: "10.5" })}`);
    pick(X.things.dye);
    says(`${fill(S.many, { n: "100" })} ${fill(S.more, { um: "31" })}`);
  });

  it("names the unequal speeds where the beam alone would leave a gap", async () => {
    renderWithProviders(<BuckywavePage />);
    await film();
    pick(X.things.dye);
    setSlider(P.speed, 250);
    setSlider(P.spread, 60);
    says(`${S.none} ${fill(S.smeared, { um: "15", beam: "10.5" })}`);
  });

  it("sets up the slow C₇₀ from their check case, on a full film", async () => {
    renderWithProviders(<BuckywavePage />);
    await film();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("radio", { name: X.things.c70 })).toBeChecked();
    expect(sliderText(P.speed)).toMatch(/^80\b/);
    says(`${fill(S.many, { n: "5,000" })} ${fill(S.more, { um: "71" })}`);
    expect(screen.getByRole("button", { name: P.one })).toBeDisabled();
  });

  it("previews the film alone, no controls", async () => {
    renderWithProviders(<BuckywavePreview paused />);
    expect(await film()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
