"""The web that swallows an impact (the page ``spidersilk``): the figures its texts state, the silk's curve, the catch against a stepped one,
the tear, and where the energy goes."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import orb_web as e

PAGE = e.Setup()
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/spidersilk"
CORNERS = [
    e.Setup(*c) for c in itertools.product((5.0, 750.0), (0.5, 4.0), (1, 4), (1.0, 3.93, 6.0), (5.0, 50.0, 70.0))
]


def shown(**change: float) -> e.Figures:
    return e.figures(e.flight(replace(PAGE, **change)))


def test_the_page_s_catch() -> None:
    f = shown()
    assert (f"{f.energy_uj:.0f}", f"{f.capacity_uj:.0f}", f.needed, f.holds) == ("182", "371", 1, True)
    assert (f"{f.strain_pct:.1f}", f"{100 * f.reach_m:.1f}", f"{1000 * f.stop_s:.0f}") == ("19.4", "5.9", "38")
    assert (f"{f.force_mn:.1f}", f"{f.weights:.0f}") == ("13.7", "15")
    assert (f"{f.after_m_s:.2f}", f"{f.heat_uj:.0f}", f.pulls) == ("1.41", "91", 7)


def test_a_heavy_insect_tears_one_thread_and_not_two() -> None:
    one, two = shown(mass_mg=300), shown(mass_mg=300, threads=2)
    assert not one.holds and one.needed == 2 and two.holds
    assert (f"{one.energy_uj:.0f}", f"{100 * one.reach_m:.1f}", f"{one.after_m_s:.2f}") == ("600", "7.1", "1.24")
    # The tear comes between 185 and 186 mg at 2 m/s.
    assert shown(mass_mg=185).holds and not shown(mass_mg=186).holds


def test_a_thread_like_rubber_flings_it_back_and_takes_ninety_pulls() -> None:
    f = shown(loss_pct=5)
    assert f.pulls == 90 and f"{f.after_m_s:.2f}" == "1.95"
    assert f.reach_m == shown().reach_m


def test_the_curve_joins_and_ends_as_its_source_has_it() -> None:
    for bend in (e.YIELD, e.BEND):
        assert e.stress_mpa(bend - 1e-12) == pytest.approx(e.stress_mpa(bend), rel=1e-6)
    assert [round(e.stress_mpa(at)) for at in (e.YIELD, e.BEND, e.BREAK)] == [200, 991, 1200]
    # The constants the page's equation prints.
    assert e.stress_mpa(0.1) == pytest.approx(math.exp(43.1 * 0.08) + 1000 * 0.08 + 199)
    assert e.stress_mpa(0.2) == pytest.approx(2087.4 * 0.03 + 991, abs=0.5)
    assert round(e.work_mj_m3(e.BREAK)) == 168


def test_the_work_is_the_area_under_the_curve() -> None:
    step = 1e-5
    for upto in (0.01, 0.1, 0.17, 0.25, 0.27):
        area = sum(e.stress_mpa((i + 0.5) * step) for i in range(round(upto / step))) * step
        assert e.work_mj_m3(upto) == pytest.approx(area, rel=1e-6)


def test_the_web_at_rest_is_hardly_stretched() -> None:
    assert 0.002 < e.TAUT < e.YIELD
    assert e.stress_mpa(e.TAUT) * math.pi / 4 * 3.93**2 * 1e-6 == pytest.approx(0.33e-3)


def _stepped(s: e.Setup) -> tuple[float, float]:
    """The way out alone, step by step from the pull: how far, and how long until it stands still or tears."""
    mass, area = s.mass_mg * 1e-6, s.threads * math.pi / 4 * (s.diameter_um * 1e-6) ** 2
    step = 2e-6

    def slows(y: float) -> float:
        slant = math.hypot(e.LENGTH_M / 2, y)
        strain = (1 + e.TAUT) * slant / (e.LENGTH_M / 2) - 1
        return 2 * area * 1e6 * e.stress_mpa(strain) * y / slant / mass

    y, v, t = 0.0, s.speed_m_s, 0.0
    farthest = e.LENGTH_M / 2 * math.sqrt((1.27 / (1 + e.TAUT)) ** 2 - 1)
    while v > 0 and y < farthest:
        half = v - slows(y) * step / 2
        y += half * step
        v = half - slows(y) * step / 2
        t += step
    return y, t


@pytest.mark.parametrize(
    "change",
    [{}, {"mass_mg": 300}, {"mass_mg": 300, "threads": 2}, {"mass_mg": 5, "speed_m_s": 0.5}, {"diameter_um": 1}],
)
def test_the_way_out_is_the_stepped_one(change: dict[str, float]) -> None:
    s = replace(PAGE, **change)
    y, t = _stepped(s)
    f = shown(**change)
    assert f.reach_m == pytest.approx(y, abs=2e-5)
    assert f.stop_s == pytest.approx(t, rel=2e-3)


def test_the_energy_is_all_there_and_the_heat_never_shrinks() -> None:
    for s in CORNERS:
        caught = e.flight(s)
        f = e.figures(caught)
        run = [e.moment(caught, caught.end_s * i / 300) for i in range(301)]
        for m in run:
            assert m.motion_uj + m.stretch_uj + m.heat_uj == pytest.approx(f.energy_uj), s
            assert min(m.motion_uj, m.stretch_uj, m.heat_uj) >= -1e-9 * f.energy_uj, s
            assert m.speed_m_s**2 * s.mass_mg / 2 == pytest.approx(m.motion_uj, abs=1e-9 * f.energy_uj), s
        assert all(b.heat_uj >= a.heat_uj - 1e-9 * f.energy_uj for a, b in itertools.pairwise(run)), s
        most = 1.02 * s.speed_m_s * caught.end_s / 300
        # The last step ends the catch: the insect is stood still in the web.
        assert all(abs(b.offset_m - a.offset_m) <= most for a, b in itertools.pairwise(run[:-1])), s


def test_the_pulls_change_sides_and_grow_shorter() -> None:
    caught = e.flight(PAGE)
    ways = [p.reach_m for p in caught.pulls]
    assert ways == sorted(ways, reverse=True) and len(ways) == 7
    sides = [e.moment(caught, p.start_s + p.times_s[-1]).offset_m for p in caught.pulls]
    assert [side > 0 for side in sides] == [True, False] * 3 + [True]
    assert [abs(side) for side in sides] == pytest.approx(ways)


def test_before_the_touch_after_a_tear_and_after_the_end() -> None:
    caught = e.flight(PAGE)
    before = e.moment(caught, -0.02)
    assert (before.offset_m, before.speed_m_s, before.heat_uj) == (-0.04, 2.0, 0.0)
    rest = e.moment(caught, caught.end_s + 1)
    assert (rest.offset_m, rest.speed_m_s, rest.motion_uj) == (0, 0, 0)
    torn = e.flight(replace(PAGE, mass_mg=300))
    on = e.moment(torn, torn.end_s)
    assert on.torn and on.offset_m > e.figures(torn).reach_m and on.speed_m_s == e.figures(torn).after_m_s


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"mass_mg": 4}, "mass_mg must be 5 to 750"),
        ({"speed_m_s": 4.1}, "speed_m_s must be 0.5 to 4"),
        ({"threads": 5}, "threads must be 1 to 4"),
        ({"threads": 1.5}, "whole number"),
        ({"diameter_um": math.nan}, "diameter_um must be 1 to 6"),
        ({"loss_pct": 0}, "loss_pct must be 5 to 70"),
    ],
)
def test_it_refuses_what_no_slider_gives(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_time_that_is_none() -> None:
    with pytest.raises(ValueError, match="must be a number"):
        e.moment(e.flight(PAGE), math.nan)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("spidersilk")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["reach", "back", "rubber"]
    said = {
        "strength": "1200.0",
        "toughness": "167.5",
        "impact": "1500.0",
        "reach": "0.1",
        "back": "1.4",
        "rubber": "90.0",
    }
    assert {key: f"{r.measured:.1f}" for key, r in held.items()} == said
    assert f"{held['reach'].measured:.4f}" == "0.0591"
    assert f"{math.log(0.01) / math.log(0.95):.1f}" == "89.8"


#: What the sources measured or assumed, as the texts give it: Harmer's insects, mg and m/s, and Sensenig's shares, %.
MEASURED = {"mass": 91.2, "speed": 1.3, "silk": 70, "assumed": 50, "rubber": 5, "spiral": 30, "air": 10}


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    file = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]
    words, cases = file["spidersilk"], file["checks"]["cases"]["spidersilk"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: object) -> None:
        for figure in map(str, figures_):
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    model, computed, play = words["model"], words["computed"], words["play"]
    has(model["numbers"], round(MEASURED["mass"]), 2, 182, "19.4", "5.9", 38, "13.7", 15)
    has(model["back"], "1.41", 2)
    has(model["glue"], 7, MEASURED["rubber"], 90)
    has(model["tear"], 300, 600, 371, "7.1", "1.24")
    has(computed["curve"], *(round(100 * at) for at in (e.YIELD, e.BEND, e.BREAK)))
    has(computed["steps"], e.PIECES)
    has(computed["chosen"], f"{100 * e.LENGTH_M:.1f}", MEASURED["assumed"], MEASURED["silk"])
    has(computed["left_out"], MEASURED["spiral"], MEASURED["air"])
    has(words["symbols"]["x"] + words["symbols"]["z"], e.YIELD, e.BEND)
    has(play["mass_mg_hint"], round(MEASURED["mass"]))
    has(play["speed_m_s_hint"], MEASURED["speed"])
    has(play["loss_pct_hint"], MEASURED["silk"], MEASURED["rubber"])
    has(words["trick"]["caption"], MEASURED["rubber"])
    has(cases["toughness"]["title"], 168)
    has(cases["reach"]["step"], 182, "5.9")
    has(cases["rubber"]["step"], "0.95", "89.8", 90)
