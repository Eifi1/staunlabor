/**
 * The page of the plastics sorted in a tub, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained; what floats in water, in alcohol and in brine; a flake that hangs; talc that sinks the cap; noted baths
 * that tell the plastics apart; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PlasticsortPage, PlasticsortPreview } from "./plasticsort-page";

const X = E.plasticsort;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The page's own status line; the kit's tiles have empty `status` regions of their own. */
const status = () => {
  const openings = [plain(S.up.split("{{")[0]), plain(S.none_up)];
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
const says = (up: string, down: string, hang?: string) =>
  [
    up ? S.up.replace("{{up}}", up) : S.none_up,
    ...(hang ? [S.hang.replace("{{hang}}", hang)] : []),
    S.down.replace("{{down}}", down),
  ]
    .map(plain)
    .join(" ");
const apart = (groups: string) => plain(P.apart.replace("{{groups}}", groups));
/** Types a share into a slider's field; its name carries the unit. */
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (%)` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const scene = () => screen.findByRole("img", { name: X.view_tub });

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

describe("plastics sorted in a tub", () => {
  it("draws the tub, the line and the four cuts, every equation explained", async () => {
    renderWithProviders(<PlasticsortPage />);
    const drawing = await scene();
    expect(screen.getByRole("img", { name: X.view_line })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_cuts })).toBeInTheDocument();
    // Three in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(drawing).toHaveTextContent("0.910");
    expect(plain(drawing.textContent ?? "")).toContain("0.998 g/cm³");
    expect(status()).toBe(says("PP, PE", "PS, ABS, PET, PVC"));
  });

  it("lets polystyrene float in brine and one flake hang where the bath is as dense as it", async () => {
    renderWithProviders(<PlasticsortPage />);
    await scene();
    type(P.share, "7.9");
    expect(status()).toBe(says("PP, PE, PS", "ABS, PET, PVC"));
    fireEvent.click(screen.getByRole("radio", { name: P.alcohol }));
    type(P.share, "30.4");
    expect(status()).toBe(says("PP", "PS, ABS, PET, PVC", "PE"));
    expect(screen.getByRole("button", { name: P.note })).toBeDisabled();
    type(P.share, "60");
    expect(status()).toBe(says("", "PP, PE, PS, ABS, PET, PVC"));
  });

  it("sinks polypropylene filled with talc", async () => {
    renderWithProviders(<PlasticsortPage />);
    await scene();
    type(P.talc, "20");
    expect(status()).toBe(says("PE", "PP, PS, ABS, PET, PVC"));
  });

  it("tells five groups apart with the baths noted, and forgets them again", async () => {
    renderWithProviders(<PlasticsortPage />);
    await scene();
    const groups = () => plain(document.body.textContent ?? "");
    expect(groups()).toContain(apart("PP, PE | PS, ABS, PET, PVC"));
    click(P.note);
    type(P.share, "7.9");
    click(P.note);
    type(P.share, "14");
    click(P.note);
    fireEvent.click(screen.getByRole("radio", { name: P.alcohol }));
    type(P.share, "40");
    expect(groups()).toContain(apart("PP | PE | PS | ABS | PET, PVC"));
    click(P.forget);
    expect(groups()).toContain(apart("PP | PE, PS, ABS, PET, PVC"));
  });

  it("sets up the check of the weak brine", async () => {
    renderWithProviders(<PlasticsortPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[1]));
    expect(status()).toBe(says("PP, PE, PS", "ABS, PET, PVC"));
    expect(screen.getByRole("textbox", { name: `${P.share} (%)` })).toHaveValue("7.9");
  });

  it("shows only the tub in the preview", async () => {
    renderWithProviders(<PlasticsortPreview paused />);
    expect(await scene()).toHaveTextContent("PET");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
