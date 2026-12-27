/**
 * The page on where the air has gone against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; nitrogen, helium and hydrogen on the Moon, nitrogen on the Earth, on Titan cold and
 * hot; a check case's "Set it up"; the preview; and how very large numbers and times are written.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AirlessPage, AirlessPreview } from "./airless-page";
import { amount, duration } from "./airless-views";

const X = E.airless;
const P = X.play;
/** A sentence of the page or of the locale, its spaces as plain ones. */
const plain = (text: string) => text.replaceAll(/\s/g, " ");
/** The page's own line: the kit has status regions of its own. */
const status = () =>
  plain(screen.getAllByRole("status").find((element) => element.matches("p.text-primary"))?.textContent ?? "");
const few = (count: string) => plain(P.share.few.replace("{{count}}", count));
const fate = (kind: keyof typeof P.kind, time: string, unit: keyof typeof P.units) =>
  plain(P.kind[kind].replace("{{time}}", `${time} ${P.units[unit]}`));
/** Types a value into a slider's field: on a logarithmic track the slider's own place is no temperature. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("where the air has gone", () => {
  it("draws the world and both charts, every equation explained, nitrogen on the Moon at noon", async () => {
    renderWithProviders(<AirlessPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_speeds })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_times })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(few("7.4 · 10⁹"));
    expect(status()).toContain(plain(P.kind.leaves).split("{{time}}")[0]);
    expect(status()).toContain(P.units.years);
  });

  it("lets the Moon's helium go in hours and its hydrogen as a whole", async () => {
    renderWithProviders(<AirlessPage />);
    await scene();
    press(P.gases.helium);
    expect(status()).toBe(`${plain(P.share.many.replace("{{percent}}", "7"))} ${fate("leaves", "2.8", "hours")}`);
    press(P.gases.hydrogen);
    expect(status()).toContain(plain(P.share.many.replace("{{percent}}", "62")));
    expect(status()).toContain(plain(P.kind.flow).split("{{time}}")[1]);
  });

  it("keeps nitrogen on the Earth, and on Titan while it is cold", async () => {
    renderWithProviders(<AirlessPage />);
    await scene();
    press(P.places.earth);
    expect(status()).toContain(few("1.4 · 10⁸⁴"));
    expect(status()).toContain(plain(P.kind.stays).split("{{time}}")[1]);
    press(P.places.titan);
    expect(status()).toContain(plain(P.kind.stays).split("{{time}}")[1]);
    type(P.kelvin, "K", "390");
    expect(status()).toContain(fate("leaves", "470", "years"));
  });

  it("sets a check case up: hydrogen at the top of the Earth's air", async () => {
    renderWithProviders(<AirlessPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(few("370"));
  });

  it("previews the Moon's helium, no controls", async () => {
    renderWithProviders(<AirlessPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

describe("very large numbers and times", () => {
  it("writes a number out below a million and with a power of ten from there", () => {
    expect(amount(Math.log10(13.9))).toEqual({ value: 14, digits: 0, times: "" });
    expect(amount(Math.log10(1.6))).toEqual({ value: 1.6, digits: 1, times: "" });
    expect(amount(9 + Math.log10(7.43))).toEqual({ value: 7.4, digits: 1, times: "· 10⁹" });
    expect(amount(9 + Math.log10(9.97))).toEqual({ value: 1, digits: 1, times: "· 10¹⁰" });
  });

  it("says a time in hours, days or years", () => {
    expect(duration(Math.log10(3 / 8766))).toMatchObject({ value: 3, unit: "hours" });
    expect(duration(Math.log10(10 / 365.25))).toMatchObject({ value: 10, unit: "days" });
    expect(duration(3)).toMatchObject({ value: 1000, unit: "years" });
  });
});
