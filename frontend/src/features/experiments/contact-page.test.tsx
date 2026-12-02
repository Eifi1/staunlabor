/**
 * Cold or warm?'s page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the fingertip on the aluminium and on
 * the foam, a warmer hand, the two ice cubes held at a minute, and the check
 * cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ContactPage } from "./contact-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const status = (block: string, finger: string, hand = "33.0") =>
  fill(E.contact.touch.status, { block, finger, hand, room: "21" });
const view = (block: string, finger: string) => fill(E.contact.touch.view, { block, finger });

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  fireEvent.click(buttons[index]);
};

describe("cold or warm?", () => {
  it("starts with the finger on the aluminium at 21.5 °C, every equation explained", async () => {
    renderWithProviders(<ContactPage />);
    expect(await screen.findByRole("img", { name: view(E.contact.in_text.aluminium, "21.5") })).toBeInTheDocument();
    expect(screen.getByText(status(E.contact.in_text.aluminium, "21.5"))).toBeInTheDocument();
    expect(screen.getByText(E.contact.ice.ready)).toBeInTheDocument();
    // Six in the model, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("finds the fingertip near its own warmth on the foam, and a warmer hand hardly warmer on the aluminium", async () => {
    renderWithProviders(<ContactPage />);
    await screen.findByRole("img", { name: view(E.contact.in_text.aluminium, "21.5") });
    const blocks = screen.getByRole("radiogroup", { name: E.contact.touch.block });
    fireEvent.click(within(blocks).getByRole("radio", { name: E.contact.blocks.foam }));
    expect(await screen.findByText(status(E.contact.in_text.foam, "32.6"))).toBeInTheDocument();
    fireEvent.click(within(blocks).getByRole("radio", { name: E.contact.blocks.aluminium }));
    setSlider(E.contact.touch.hand, "36");
    expect(await screen.findByText(status(E.contact.in_text.aluminium, "21.6", "36.0"))).toBeInTheDocument();
  });

  it("holds the two cubes at a minute: 14.2 mm off the aluminium's, and the plastic some 1600 times as slow", async () => {
    renderWithProviders(<ContactPage />);
    await screen.findByRole("img", { name: view(E.contact.in_text.aluminium, "21.5") });
    await setUp(3);
    expect(await screen.findByText(fill(E.contact.ice.running, { time: "60" }))).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: fill(E.contact.ice.view, {
          left: E.contact.in_text.aluminium,
          right: E.contact.in_text.plastic,
          leftShare: "47",
          rightShare: "1",
        }),
      }),
    ).toBeInTheDocument();
    expect((await screen.findAllByText(/^14\.2/)).length).toBeGreaterThan(0);
    const [before, after] = E.contact.ice.ratio
      .replace("{{slow}}", E.contact.in_text.plastic)
      .replace("{{fast}}", E.contact.in_text.aluminium)
      .split("{{times}}");
    expect(screen.getByText(new RegExp(`^${before}1\\D?591${after.replace(".", "\\.")}$`))).toBeInTheDocument();
  });

  it("sets the hand back on the aluminium for the contact case, and the same plate twice melts alike", async () => {
    renderWithProviders(<ContactPage />);
    await screen.findByRole("img", { name: view(E.contact.in_text.aluminium, "21.5") });
    const blocks = screen.getByRole("radiogroup", { name: E.contact.touch.block });
    fireEvent.click(within(blocks).getByRole("radio", { name: E.contact.blocks.wood }));
    setSlider(E.contact.touch.hand, "30");
    await setUp(0);
    await waitFor(() => expect(screen.getByText(status(E.contact.in_text.aluminium, "21.5"))).toBeInTheDocument());
    const right = screen.getByRole("radiogroup", { name: E.contact.ice.right });
    fireEvent.click(within(right).getByRole("radio", { name: E.contact.blocks.aluminium }));
    expect(screen.getByText(E.contact.ice.same)).toBeInTheDocument();
  });
});
