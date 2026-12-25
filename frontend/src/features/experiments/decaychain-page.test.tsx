/**
 * The page of uranium's chain against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; two daughters in step after a year, all after two million, half the uranium lead after
 * its half-life; a fresh sample of each beginning, radon that has gone, lead that is left; the check cases' "Set it up"; the
 * slider's unit that follows the age; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DecaychainPage, DecaychainPreview } from "./decaychain-page";

const X = E.decaychain;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into the age's number, which stands in `unit` just now. */
const typeAge = (value: string, unit: string) => {
  const box = screen.getByRole("textbox", { name: `${X.play.age} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const chain = () => screen.findByRole("img", { name: X.view_chain });

beforeEach(() => {
  mockExperiments();
});

describe("the fourteen steps to lead", () => {
  it("draws the chain, its course and the trick, every equation explained, two daughters in step after a year", async () => {
    renderWithProviders(<DecaychainPage />);
    await chain();
    for (const name of [X.view_course, X.view_gram]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(filled(S.untouched, { name: "U-238" }));
    expect(status()).toContain(filled(S.some, { name: "U-238", k: "2", n: "13" }));
  });

  it("brings all thirteen into step after two million years, and half the uranium to lead after its half-life", async () => {
    renderWithProviders(<DecaychainPage />);
    await chain();
    typeAge("2000000", X.units.years);
    expect(status()).toContain(filled(S.all, { name: "U-238", n: "13" }));
    typeAge("4463", X.units.myr);
    expect(status()).toContain(filled(S.left, { name: "U-238", p: "50" }));
  });

  it("begins afresh with another station, and tells when it has gone and what is left", async () => {
    renderWithProviders(<DecaychainPage />);
    await chain();
    pick("Rn-222");
    expect(status()).toContain(filled(S.some, { name: "Rn-222", k: "0", n: "7" }));
    typeAge("31557600", "s");
    expect(status()).toContain(filled(S.gone, { name: "Rn-222" }));
    expect(status()).toContain(filled(S.most, { most: "Pb-210" }));
    typeAge("1000", X.units.years);
    expect(status()).toContain(S.lead);
  });

  it("sets up a month beside radium", async () => {
    renderWithProviders(<DecaychainPage />);
    await chain();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("radio", { name: "Ra-226" })).toBeChecked();
    expect(status()).toContain(filled(S.some, { name: "Ra-226", k: "5", n: "8" }));
  });

  it("previews the chain, no controls", async () => {
    renderWithProviders(<DecaychainPreview paused />);
    expect(await chain()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
