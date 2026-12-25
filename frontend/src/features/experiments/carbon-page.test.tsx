/**
 * The page "How old is Ötzi?" against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the clock, the calendar and the tree rings
 * drawn, every equation explained; a count begun and stopped; the ETH's value and its
 * years; coal, atoms and the reader's own sample; the check cases' "Set it up"; the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import type { Words } from "@/test/catalogue";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CarbonPage, CarbonPreview } from "./carbon-page";

const M = E.carbon;
const P = M.play;
const CASES = E.checks.cases.carbon;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line above the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const clock = () => screen.findByRole("img", { name: M.view_clock });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** A figure's value and unit, or its dash. */
function tile(label: string) {
  let node: HTMLElement | null = screen.getByText(label);
  const value = () => node?.textContent?.replace(label, "") ?? "";
  while (node && !value().trim()) node = node.parentElement;
  return value();
}

/** A check case's "Set it up", by the case's title. */
async function setUp(title: string) {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  const at = Object.values<Words>(CASES).findIndex((c) => c.title === title);
  act(() => fireEvent.click(buttons[at]));
}

beforeEach(() => mockExperiments());

describe("how old Ötzi is", () => {
  it("draws the clock, the calendar and the tree rings, every equation explained", async () => {
    renderWithProviders(<CarbonPage />);
    await clock();
    for (const name of [M.view_calendar, M.view_trees]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(P.status.ready);
    expect(screen.queryByRole("slider", { name: P.age })).not.toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("counts on Start, and stopped it says the age with its error", async () => {
    renderWithProviders(<CarbonPage />);
    await clock();
    press("Start");
    expect(status()).toBe(P.status.counting_decays);
    await waitFor(() => expect(Number(tile(P.counts_tile).replace(/\D/g, ""))).toBeGreaterThan(4_000), {
      timeout: 60_000,
    });
    press("Pause");
    expect(status()).toMatch(/^57 % is still left\. .* 4,\d+ ± \d+ years\./);
    press("Start again");
    expect(status()).toBe(P.status.ready);
  }, 180_000);

  it("shows the ETH's value and its years at once", async () => {
    renderWithProviders(<CarbonPage />);
    await clock();
    press(P.lab);
    const lab = fill(P.status.lab, { age: "4,550", error: "27" });
    expect(status()).toBe(`${lab} ${fill(P.status.calendar, { from: "3360", to: "3110" })}`);
  });

  it("coal is only older than", async () => {
    renderWithProviders(<CarbonPage />);
    await clock();
    await setUp(CASES.limit.title);
    await waitFor(() => expect(status()).toBe(fill(P.status.older, { age: "52,400" })));
    expect(tile(P.limit_tile)).toContain("52,158");
    expect(screen.queryByRole("button", { name: P.lab })).not.toBeInTheDocument();
    // Atoms take no grams, and another way to count begins again.
    pick(P.method_atoms);
    expect(status()).toBe(P.status.ready);
    expect(screen.queryByRole("slider", { name: P.grams })).not.toBeInTheDocument();
  });

  it("the reader's own sample looks younger with fresh carbon in it", async () => {
    renderWithProviders(<CarbonPage />);
    await clock();
    await setUp(CASES.contamination.title);
    await waitFor(() => expect(tile(P.young_tile)).toContain("4,162"));
    expect(status()).toContain(P.status.no_calendar);
    setSlider(P.fresh, "0");
    await waitFor(() => expect(screen.queryByText(P.young_tile)).not.toBeInTheDocument());
    expect(status()).toBe(P.status.ready);
  });

  it("a fresh sample is modern", async () => {
    renderWithProviders(<CarbonPage />);
    await clock();
    await setUp(CASES.scatter.title);
    await waitFor(() => expect(status()).toBe(P.status.modern));
    expect(tile(P.error_tile)).toContain("17");
    expect(tile(P.atoms_tile)).toContain("58.6");
  });

  it("previews the clock, no controls", async () => {
    renderWithProviders(<CarbonPreview paused />);
    expect(await clock()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
