/**
 * The page of the moon too close to its planet against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the scene, the
 * charts, every equation explained; the heap that holds at first; torn by the
 * slider; the firm moon within the heap's limit and nearer still; the three
 * examples; the check cases' "Set it up"; the moon drawn inwards; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RochePage, RochePreview } from "./roche-page";

const P = E.roche;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const START = { km: "186,300", limit: "129,800", long: "1.13" };

beforeEach(() => {
  mockExperiments();
});

describe("the moon too close to its planet", () => {
  it("draws the scene, the chart and the trick, every equation explained, a heap that holds at first", async () => {
    renderWithProviders(<RochePage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_shape })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await said(S.whole, START);
    expect(screen.getByText(P.model.origin)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("tears the heap nearer than its limit, and leaves the firm body whole there", async () => {
    renderWithProviders(<RochePage />);
    await scene();
    setSlider(P.play.distance, "2.2");
    await said(S.torn, { km: "128,100", limit: "129,800" });
    choose(P.play.firm);
    await said(S.firm_within, { km: "128,100", limit: "129,800" });
    setSlider(P.play.distance, "1.1");
    await said(S.lifting, { km: "64,100", strength: "1.6 MPa" });
    setSlider(P.play.distance, "3.2");
    await said(S.firm, { km: "186,300" });
  });

  it("sets Pan, Mimas and the comet of 1992", async () => {
    renderWithProviders(<RochePage />);
    await scene();
    press(P.play.examples.pan);
    await said(S.firm_within, { km: "133,600", limit: "168,500" });
    press(P.play.examples.mimas);
    await said(S.whole, { km: "185,500", limit: "120,400", long: "1.10" });
    press(P.play.examples.comet);
    await said(S.torn, { km: "111,500", limit: "237,600" });
  });

  it("sets up the check case of the earth's limit", async () => {
    renderWithProviders(<RochePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.play.planets.earth })).toBeChecked());
  });

  it("draws the moon inwards once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<RochePage />);
    await scene();
    press("Run");
    await waitFor(() => expect(screen.queryByText(fill(S.whole, START))).toBeNull(), { timeout: 60_000 });
  });

  it("previews the moon that comes too close, no controls", async () => {
    renderWithProviders(<RochePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
