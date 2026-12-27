/**
 * The page of the numbers of the elements, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained; a place too few, right and one too many; nickel and cobalt; all five spots right; a check case's "Set it
 * up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoseleyPage, MoseleyPreview } from "./moseley-page";

const X = E.moseley;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((all, [key, value]) => all.replace(`{{${key}}}`, value), text));
/** The page's own line of words, among the kit's empty status regions. */
const says = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ladder = () => screen.findByRole("img", { name: X.view_ladder });

beforeEach(() => {
  mockExperiments();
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

describe("the numbers of the elements", () => {
  it("draws the film, the count and the strides, every equation explained, ruthenium still number 43", async () => {
    renderWithProviders(<MoseleyPage />);
    const film = await ladder();
    expect(screen.getByRole("img", { name: X.view_drift })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_strides })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(film).toHaveTextContent("43 Ru");
    expect(says()).toContain(fill(S.few, { pair: S.pairs["43"], jump: "1.96", counted: "1" }));
  });

  it("says when the empty places are right and when there is one too many", async () => {
    renderWithProviders(<MoseleyPage />);
    const film = await ladder();
    pick("1");
    expect(film).toHaveTextContent("43 ?");
    expect(film).toHaveTextContent("44 Ru");
    const right = fill(S.right, { pair: S.pairs["43"], jump: "1.96", counted: "2" });
    expect(says()).toContain(`${right} ${plain(S.found["43"])}`);
    pick("2");
    expect(says()).toContain(fill(S.many, { pair: S.pairs["43"], jump: "1.96", counted: "3" }));
  });

  it("puts nickel and cobalt in the order of their lines", async () => {
    renderWithProviders(<MoseleyPage />);
    const film = await ladder();
    pick("Co, Ni");
    expect(film).toHaveTextContent("27 Ni");
    expect(says()).toContain(fill(S.back, { jump: "1.04" }));
    pick(P.orders.xray);
    expect(film).toHaveTextContent("27 Co");
    expect(says()).toContain(fill(S.forward, { jump: "1.04" }));
  });

  it("gives gold the number 79 once all five spots are right", async () => {
    renderWithProviders(<MoseleyPage />);
    const film = await ladder();
    pick("Co, Ni");
    pick(P.orders.xray);
    for (const spot of ["Mo–Ru", "Nd–Sm", "Er–Ta", "W–Os"]) {
      pick(spot);
      pick("1");
    }
    expect(film).toHaveTextContent("79 Au");
    expect(says().some((line) => line.endsWith(plain(S.all)))).toBe(true);
  });

  it("sets up the check of hafnium's wave", async () => {
    renderWithProviders(<MoseleyPage />);
    const film = await ladder();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[5]));
    expect(screen.getByRole("radio", { name: "Er–Ta" })).toBeChecked();
    expect(film).toHaveTextContent("72 ?");
    expect(film).toHaveTextContent(X.ladder.unmeasured);
    expect(says().some((line) => line.endsWith(plain(S.all)))).toBe(true);
  });

  it("shows only the film in the preview", async () => {
    renderWithProviders(<MoseleyPreview paused />);
    expect(await ladder()).toHaveTextContent("43 Ru");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
  });
});
