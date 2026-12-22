/**
 * The simplest motor's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene and the trick's drawing, every
 * equation explained; the page's wire running steadily at 5620 rpm, 90 % of it
 * after 2.34 s; Härtel's 5 mm ring and a worn cell, and it stands; the long thin
 * magnet's "Set it up"; and the preview.
 */
import { describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HomopolarPage, HomopolarPreview } from "./homopolar-page";

const H = E.homopolar;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: whether the wire spins or stands. */
const status = () =>
  screen.getAllByRole("status").find((element) => (element.textContent ?? "").startsWith("The wire"))?.textContent;
const scene = () => screen.findByRole("img", { name: H.view_scene });
/** The spinning status after its first, moving number: the steady speed and the rise. */
const steady = (rpm: string, rise: string) => fill(H.play.status.spins, { rpm: "", steady: rpm, rise }).split(". ")[1];

describe("the simplest motor", () => {
  it("draws the motor and the trick, every equation explained, the wire steady at 5620 rpm", async () => {
    mockExperiments();
    renderWithProviders(<HomopolarPage />);
    await scene();
    expect(screen.getByRole("img", { name: H.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await waitFor(() => expect(status()).toContain(steady("5,620", "2.34")));
    expect(screen.getByText(H.model.drag_numbers)).toBeInTheDocument();
    expect(screen.getByText(H.sweet.numbers)).toBeInTheDocument();
  });

  it("stands with Härtel's 5 mm ring, and with a worn cell", async () => {
    mockExperiments();
    renderWithProviders(<HomopolarPage />);
    await scene();
    setSlider(H.play.ring, "5");
    await waitFor(() => expect(status()).toBe(fill(H.play.status.stands, { push: "32.6", friction: "46.8" })));
    setSlider(H.play.ring, "1");
    await waitFor(() => expect(status()).toContain(steady("3,870", "3.11")));
    setSlider(H.play.ring, "0");
    setSlider(H.play.cell, "1");
    await waitFor(() => expect(status()).toBe(fill(H.play.status.stands, { push: "21.7", friction: "28.7" })));
  });

  it("sets up the long thin magnet and the page's own", async () => {
    mockExperiments();
    renderWithProviders(<HomopolarPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain(steady("1,309", "10.38")));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain(steady("5,620", "2.34")));
  });

  it("previews the wire spinning up, no controls", async () => {
    mockExperiments();
    renderWithProviders(<HomopolarPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
