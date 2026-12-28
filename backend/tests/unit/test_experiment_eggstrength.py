"""Standing on eggs (the page ``eggstrength``): the figures its texts state, the shell's equation and its load's balance against the pulls
the engine gives, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import egg_shell_load as e

pytestmark = pytest.mark.unit

STAND = e.Egg()
PRESS = e.Egg(way="press")
PECK = e.Egg(way="peck")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/eggstrength"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: What Liu and others (2024) measured, N: the page and its chart name both.
MEASURED_OUT, MEASURED_IN = 49.0, 2.6
#: Křivánek and others (2016), table IV: the mean breaking force of four breeds, pressed crosswise and at the sharp end, N.
SIDE_AND_TIP = ((39.17, 46.53), (42.43, 48.37), (45.02, 56.54), (37.96, 43.81))

#: The same, table II: the mean radii of five kinds of hens' eggs at the pointed end, at the blunt end and at the side, mm.
RADII = (
    (15.068, 14.673, 14.707, 14.813, 13.030),
    (18.489, 17.716, 17.480, 17.965, 16.488),
    (35.972, 38.167, 36.411, 35.180, 39.157),
)
#: Liu and others (2024), 3.1: the greatest pull on the inner face at 49.0 N from outside, by their finite elements, MPa.
INNER_MPA = 480.0


def words(code: str) -> dict:
    """The page's own words, their hard spaces as plain ones."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def test_one_egg_breaks_at_64_n_from_outside_and_at_2_3_from_inside():
    out, inside = e.figures(PRESS), e.figures(PECK)
    assert (PRESS.thickness_mm, PRESS.radius_mm, PRESS.spot_mm) == (0.38, 18, 1)
    assert f"{out.break_n:.1f}" == "63.7" and f"{out.break_n:.0f}" == "64" and f"{out.break_n / e.G:.1f}" == "6.5"
    assert f"{inside.break_n:.2f}" == "2.31" and round(1000 * inside.break_n / e.G, -1) == 240
    assert f"{out.crack_n:.1f}" == "3.4" and inside.crack_n == inside.break_n
    # c, the pull for one newton times t².
    c_out, c_in = (e.STRENGTH_MPA / f.break_n * 0.38**2 for f in (out, inside))
    assert f"{c_out:.4f}" == "0.0451" and f"{c_in:.2f}" == "1.24" and 27 < c_in / c_out < 28
    assert f"{out.ring_mm:.1f}" == "5.4"


def test_the_model_misses_the_measured_forces_by_30_and_11_percent():
    assert f"{100 * (e.figures(PRESS).break_n / MEASURED_OUT - 1):.0f}" == "30"
    assert f"{100 * (1 - e.figures(PECK).break_n / MEASURED_IN):.0f}" == "11"
    assert 4.9 < MEASURED_OUT / e.G < 5.0
    assert f"{100 * 2.5 / e.STRENGTH_MPA:.0f}" == "13"


def test_the_first_crack_would_begin_at_2_n_by_the_finer_calculation_where_the_model_says_3_4():
    f = e.figures(replace(PRESS, force_n=MEASURED_OUT))
    assert f"{f.inner_mpa:.0f}" == "288" and f"{f.crack_n:.1f}" == "3.4"
    assert f"{MEASURED_OUT * e.STRENGTH_MPA / INNER_MPA:.1f}" == "2.0"


def test_the_pull_in_the_ring_acts_round_it_so_the_crack_runs_away_from_the_load():
    egg = replace(PRESS, force_n=MEASURED_OUT)
    f, long = e.figures(egg), e._bending_mm(egg)
    x = f.ring_mm / long
    re, im, re1, im1 = e._field(x, egg.spot_mm / 2 / long)
    push, skin = -(re1 + 1 / x**2), math.sqrt(12 * (1 - e.POISSON**2))
    scale = MEASURED_OUT / (2 * math.pi * egg.thickness_mm**2)
    along = scale * (skin * push - 6 * (re - im1 + e.POISSON * im1))
    round_ = scale * (skin * (im - push) - 6 * (im1 + e.POISSON * (re - im1)))
    assert round_ == pytest.approx(f.outer_mpa) and along < round_ / 6


def test_the_measured_radii_are_those_of_the_sliders_hint():
    assert [(round(min(kind)), round(max(kind))) for kind in RADII] == [(13, 15), (16, 18), (35, 39)]


def test_the_spot_matters_from_inside_and_hardly_from_outside():
    ends = [[e.figures(replace(egg, spot_mm=spot)).break_n for spot in (0.5, 3.0)] for egg in (PECK, PRESS)]
    assert [f"{n:.1f}" for n in ends[0]] == ["1.7", "5.0"]
    assert [f"{n:.0f}" for n in ends[1]] == ["63", "70"]


def test_24_eggs_bear_75_kg_with_30_6_n_each_and_12_would_do():
    f = e.figures(STAND)
    assert f"{f.force_n:.1f}" == "30.6" and f.state == "cracked" and f.fewest == 12
    assert (
        e.figures(replace(STAND, eggs=12)).state == "cracked" and e.figures(replace(STAND, eggs=11)).state == "broken"
    )
    weight = 75 * e.G
    assert weight / 16 < MEASURED_OUT < weight / 15
    # The slider's sixty eggs always suffice.
    assert e.figures(replace(STAND, person_kg=120.0, thickness_mm=0.25)).fewest <= 60


def test_the_curve_changes_one_percent_from_outside_where_the_side_of_real_eggs_is_12_to_20_weaker():
    breaks = [e.figures(replace(PRESS, radius_mm=r)).break_n for r in (14.0, 15.0, 18.0, 36.0, 40.0)]
    assert max(breaks) / min(breaks) < 1.0105
    less = [round(100 * (1 - side / tip)) for side, tip in SIDE_AND_TIP]
    assert min(less) == 12 and max(less) == 20


def test_twice_as_thick_bears_four_times_from_outside_and_a_brooded_shell_opens_12_percent_easier_from_inside():
    thin, thick = (e.figures(replace(PRESS, thickness_mm=t)).break_n for t in (0.25, 0.5))
    assert thick / thin == pytest.approx(4, rel=0.01)
    brooded = e.figures(replace(PECK, thickness_mm=0.38 * (1 - 0.073))).break_n
    assert f"{100 * (1 - brooded / e.figures(PECK).break_n):.0f}" == "12"


def test_the_dent_at_49_n_is_0_08_mm_and_the_shell_bends_over_1_4():
    f = e.figures(replace(PRESS, force_n=49.0))
    assert f"{f.dent_mm:.2f}" == "0.08" and f.dent_mm < 0.25 * PRESS.thickness_mm
    long = math.sqrt(18 * 0.38) / (12 * (1 - 0.3**2)) ** 0.25
    assert f"{long:.1f}" == "1.4"


def test_the_first_crack_never_comes_after_the_break_and_the_limits_fit_the_sliders():
    for t in (0.25, 0.38, 0.5):
        for r in (14.0, 40.0):
            for b in (0.5, 3.0):
                out, inside = (e.figures(e.Egg(way, t, r, b)) for way in ("press", "peck"))
                assert out.crack_n < out.break_n <= 122, (t, r, b)
                assert inside.crack_n == inside.break_n <= 9, (t, r, b)
                assert inside.break_n < out.break_n / 10


def test_the_pushes_along_the_shell_carry_the_load():
    # Far beyond the load the mean of the two faces is the push alone; the ring's cut must hold the force: N·sin(slope)·2πr = F, but for
    # the shear, which has died away.
    egg = replace(PRESS, radius_mm=14.0, thickness_mm=0.25)
    long = e._bending_mm(egg)
    x, m = 7.5, 0.25 / long
    re1 = e._field(x, m)[2]
    push = -(re1 + 1 / x**2)
    assert push * x**2 == pytest.approx(-1, abs=0.02)


def test_the_pull_is_the_same_on_both_sides_of_the_spots_edge():
    for egg in (PRESS, replace(PECK, spot_mm=3.0)):
        edge = egg.spot_mm / 2
        before, after = (e.pulls_mpa(egg, 10.0, edge * (1 + d)) for d in (-1e-9, 1e-9))
        assert before == pytest.approx(after, rel=1e-6)
        assert e.pulls_mpa(egg, 10.0, 0.0) == pytest.approx(e.pulls_mpa(egg, 10.0, 1e-5), rel=1e-6)


def test_the_shells_equation_holds_away_from_the_load():
    # w = −Im: ∇⁴w + w = 0 in bending lengths, by differences of the second kind twice over.
    m, h = 0.35, 0.02

    def lap(f, x: float) -> float:
        return (f(x + h) - 2 * f(x) + f(x - h)) / h**2 + (f(x + h) - f(x - h)) / (2 * h * x)

    def sag(x: float) -> float:
        return -e._field(x, m)[1]

    for x in (0.8, 1.5, 3.0):
        assert lap(lambda y: lap(sag, y), x) == pytest.approx(-sag(x), abs=2e-3)


def test_the_states_begin_at_their_forces():
    f = e.figures(PRESS)
    states = [e.figures(replace(PRESS, force_n=n)).state for n in (0.0, 3.0, f.crack_n, 60.0, f.break_n)]
    assert states == ["whole", "whole", "cracked", "cracked", "broken"]
    at = e.figures(PECK).break_n
    assert [e.figures(replace(PECK, force_n=n)).state for n in (at - 0.01, at)] == ["whole", "broken"]
    assert e.figures(PRESS).fewest == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"thickness_mm": 0.24}, "thickness_mm must be 0.25 to 0.5"),
        ({"radius_mm": 41.0}, "radius_mm must be 14 to 40"),
        ({"spot_mm": 0.0}, "spot_mm must be 0.5 to 3"),
        ({"force_n": math.nan}, "force_n must be 0 to 200"),
        ({"person_kg": 121.0}, "person_kg must be 20 to 120"),
        ({"eggs": 5}, "eggs must be 6 to 60"),
        ({"eggs": 24.5}, "eggs come whole"),
        ({"way": "drop"}, "stand, press, peck"),
    ],
)
def test_it_refuses(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(STAND, **change)


def test_the_checks_hold():
    found = {r.key: r for r in results("eggstrength")}
    assert list(found) == ["inside", "outside", "ring", "breaks", "dent", "waves"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert f"{found['dent'].expected:.3f}" == "0.084" and f"{found['waves'].expected:.1f}" == "39.7"


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str):
    comma = code in ("es", "fr", "it", "hu")
    text = words(code)
    page, cases = text["eggstrength"], text["checks"]["cases"]["eggstrength"]
    figures = {
        page["sweet"]["inside"]: ("2.3 N", "240 g"),
        page["sweet"]["outside"]: ("3.4 N", "64 N", "6.5 kg"),
        page["sweet"]["chick"]: ("7.3 %", "12 %"),
        page["chart"]["caption"]: ("2.6 N", "49 N"),
        page["model"]["intro"]: ("19.9 MPa", "2.5 MPa"),
        page["model"]["pull"]: ("1.24", "0.0451", "5.4 mm"),
        page["model"]["first"]: ("49 N", "480 MPa", "288 MPa", "2 N", "3.4 N"),
        page["model"]["breaks"]: ("27",),
        page["model"]["measured"]: (
            "49 N",
            "2.6 N",
            "63.7 N",
            "2.31 N",
            "30 %",
            "11 %",
            "1 mm",
            "1.7",
            "5.0 N",
            "63",
            "70 N",
        ),
        page["model"]["stand"]: ("24", "75 kg", "30.6 N", "12", "49 N", "16"),
        page["model"]["side"]: ("1 %", "12", "20 %"),
        page["computed"]["shell"]: ("49 N", "0.08 mm"),
        page["computed"]["length"]: ("1.4 mm",),
        page["computed"]["search"]: (str(e.TERMS),),
        page["play"]["thickness_mm_hint"]: ("0.38 mm",),
        page["play"]["radius_mm_hint"]: ("13", "15 mm", "16", "18 mm", "35", "39 mm"),
        cases["breaks"]["why"]: ("35 %", "13 %"),
        cases["waves"]["step"]: ("39.7 MPa",),
    }
    for sentence, numbers in figures.items():
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in sentence, (number, sentence)
