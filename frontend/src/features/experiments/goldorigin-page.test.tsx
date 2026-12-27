/**
 * The page of gold's origin against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; gold at the start, whatever the density; mercury slowly and platinum fast with one
 * neutron more, and both at once in between; iron that stays iron without neutrons; the check cases' "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GoldoriginPage, GoldoriginPreview } from "./goldorigin-page";

const X = E.goldorigin;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const chart = () => screen.findByRole("img", { name: X.view_chart });

beforeEach(() => {
  mockExperiments();
});

describe("where gold comes from", () => {
  it("draws the chart, its end and the trick, every equation explained, gold at the start", async () => {
    renderWithProviders(<GoldoriginPage />);
    await chart();
    for (const name of [X.view_end, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(S.gold);
    expect(status()).toContain(filled(S.last, { nuclide: "Pt-197", d: "1" }));
  });

  it("makes gold among the neutron stars too, by way of lutetium", async () => {
    renderWithProviders(<GoldoriginPage />);
    await chart();
    pick(X.play.place_merger);
    expect(status()).toContain(S.gold);
    expect(status()).toContain(filled(S.last, { nuclide: "Lu-197", d: "8" }));
  });

  it("makes mercury slowly and platinum fast with one neutron more, and both in between", async () => {
    renderWithProviders(<GoldoriginPage />);
    await chart();
    typeIn(X.play.caught, "142");
    expect(status()).toContain(S.mercury);
    typeIn(X.play.power, "11");
    expect(status()).toContain(filled(S.mixed, { p: "80", name: "Hg-198", q: "20", other: "Pt-198" }));
    pick(X.play.place_merger);
    expect(status()).toContain(S.platinum);
  });

  it("leaves iron as it is without neutrons", async () => {
    renderWithProviders(<GoldoriginPage />);
    await chart();
    typeIn(X.play.caught, "0");
    expect(status()).toContain(S.none);
  });

  it("sets up the fork at platinum-197", async () => {
    renderWithProviders(<GoldoriginPage />);
    await chart();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(filled(S.mixed, { p: "80", name: "Hg-198", q: "20", other: "Pt-198" }));
  });

  it("previews the fast way, no controls", async () => {
    renderWithProviders(<GoldoriginPreview paused />);
    expect(await chart()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
