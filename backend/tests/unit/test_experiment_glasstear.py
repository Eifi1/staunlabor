"""The drop that defies the hammer: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: the squeeze and the pull left in the page's drop and with the cooling's other values,
when skin and middle freeze, how deep the squeezed skin is in head and tail, what the skin bears, how long the break takes, the share that the
melt's extra shrinking has in it, the slow quench's formula; that the stresses balance; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
import re
from functools import cache
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import glasstear_figures as figures
from staunlabor.domain.experiments import prince_rupert
from staunlabor.domain.experiments.prince_rupert import (
    BENDING_MPA,
    COOLING,
    CRACK_M_S,
    DEPTH,
    EXPANSION,
    FREEZE_C,
    HEAD,
    HOT_C,
    LENGTH_MM,
    MELT_SHRINKS,
    POISSON,
    ROD_SHARE,
    SHELLS,
    STEPS,
    TAIL,
    WATER_C,
    YOUNG_MPA,
    DropFigures,
    Quench,
    Setup,
    quench,
)

pytestmark = pytest.mark.unit

PAGE = Setup()
#: Aben and others 2016, abstract: the squeeze at real heads, MPa, and the load one bore, N; phys.org on it: the skin's share.
MEASURED_MPA = (400, 700)
MEASURED_LOAD_N = 15_000
#: The same abstract: how thick real tails are, mm.
MEASURED_TAIL_MM = (0.5, 3)
#: Wikipedia, "Heat transfer coefficient": water's and air's typical ranges, W/(m²·K).
TYPICAL_WATER, TYPICAL_AIR = (500, 10_000), (10, 100)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/glasstear"
MEASURED_SHARE = 0.10
#: Kooij and others 2021: the pieces per m² of a pane 5 mm thick with a pull of 50 MPa, by their formula and as seen.
PANE_MM, PANE_PIECES = 5, (50_000, 40_000)
#: The page shows the break in so many seconds (``BREAK_S`` in ``glasstear-page.tsx``).
SHOWN_S = 1.6


@cache
def cooled(head_mm: float = 10.0, cooling: float = 700.0) -> Quench:
    return quench(head_mm, cooling)


def shown(s: Setup) -> DropFigures:
    return figures(s, cooled(s.head_mm, s.cooling))


def slow_formula(s: Setup) -> float:
    drop = s.cooling * s.head_mm / 2000 / 2 * (FREEZE_C - WATER_C)
    return MELT_SHRINKS * 2 / 5 * EXPANSION * YOUNG_MPA / (1 - POISSON) * drop


def test_the_pages_drop_is_squeezed_outside_and_pulled_inside():
    drop = shown(PAGE)
    assert (round(drop.squeeze_mpa), round(drop.pull_mpa)) == (642, 556)
    assert MEASURED_MPA[0] < drop.squeeze_mpa < MEASURED_MPA[1]
    assert round(drop.bears_mpa) == 687
    assert 15 < drop.bears_mpa / BENDING_MPA < 15.5


def test_the_skin_freezes_after_a_good_second_and_the_middle_much_later():
    moments = cooled().moments
    first = next(m for m in moments if m.temps_c[-1] <= FREEZE_C)
    assert 1.0 < first.seconds < 1.3
    assert shown(PAGE).frozen_s == pytest.approx(8.7, abs=0.05)
    assert (moments[0].temps_c[0], HOT_C, WATER_C, FREEZE_C, SHELLS, STEPS) == (1000, 1000, 20, 564, 60, 600)


def test_the_squeeze_grows_all_the_while_and_only_hard_cooling_pulls_the_surface_first():
    surface = [m.surface_mpa for m in cooled().moments]
    assert all(after <= before for before, after in itertools.pairwise(surface))
    assert max(surface) == 0
    # The page has a sentence for it: in the thickest head cooled hardest, 15 MPa for a moment.
    assert max(m.surface_mpa for m in cooled(15.0, 3000.0).moments) == pytest.approx(15, abs=0.5)


def test_the_same_crack_stays_in_the_heads_skin_and_goes_through_the_tails():
    drop = shown(PAGE)
    assert PAGE.depth_mm == 0.3
    assert round(drop.head_skin_mm, 2) == 1.41
    assert round(drop.tail_skin_mm, 2) == 0.15
    assert not drop.head_bursts and drop.tail_bursts
    # In the thinner skin that was measured it would stay too.
    assert PAGE.depth_mm < MEASURED_SHARE * PAGE.head_mm


def test_a_deeper_crack_breaks_the_head_and_a_shallower_one_spares_the_tail():
    assert shown(Setup(depth_mm=1.5)).head_bursts
    assert not shown(Setup(depth_mm=0.14)).tail_bursts
    assert not shown(Setup(tail_mm=3.0)).tail_bursts


def test_the_skin_takes_about_a_seventh_of_the_thickness_whatever_the_quench():
    shares = [
        shown(Setup(head_mm=head, cooling=cooling)).head_skin_mm / head
        for head, cooling in itertools.product((5.0, 7.5, 10.0, 15.0), (100.0, 300.0, 700.0, 1500.0, 3000.0))
    ]
    assert (round(100 * min(shares), 1), round(100 * max(shares), 1)) == (14.0, 14.4)
    assert round(ROD_SHARE, 3) == 0.146
    assert pytest.approx(7, abs=0.2) == 1 / ROD_SHARE


def test_stronger_cooling_leaves_more():
    squeezes = [round(shown(Setup(cooling=cooling)).squeeze_mpa) for cooling in (100.0, 1000.0, 3000.0)]
    assert squeezes == [135, 734, 904]


def test_the_slow_quenchs_formula_holds_when_it_is_slow_and_gives_too_much_when_fast():
    slow = Setup(head_mm=5.0, cooling=100.0)
    assert slow_formula(slow) == pytest.approx(64.3, abs=0.05)
    assert shown(slow).squeeze_mpa == pytest.approx(slow_formula(slow), rel=0.01)
    assert round(slow_formula(PAGE)) == 900
    # The step in the check's words: 68 K, 0.7875 MPa per kelvin, 21.4 MPa.
    assert pytest.approx(68) == 100 * 0.0025 / 2 * 544
    assert pytest.approx(0.7875) == EXPANSION * YOUNG_MPA / (1 - POISSON)
    assert pytest.approx(21.4, abs=0.05) == 0.4 * 0.7875 * 68


def test_a_melt_that_shrank_like_the_glass_would_leave_a_third(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(prince_rupert, "MELT_SHRINKS", 1.0)
    weaker = -quench(10.0, 700.0).moments[-1].surface_mpa
    assert round(weaker) == 214
    assert weaker / shown(PAGE).squeeze_mpa == pytest.approx(1 / 3, abs=0.005)


def test_the_cold_drops_stresses_balance():
    # Over a cut through the middle, the stress along the surface adds up to nothing: ∫ σ·2πr dr = 0.
    for head, cooling in itertools.product(HEAD, COOLING):
        stress = cooled(head, cooling).moments[-1].stress_mpa
        rings = [(i + 0.5) / SHELLS * mpa for i, mpa in enumerate(stress)]
        assert abs(sum(rings)) < 0.01 * sum(abs(ring) for ring in rings)


def test_the_break_takes_forty_eight_millionths_of_a_second():
    drop = shown(PAGE)
    assert (CRACK_M_S, LENGTH_MM) == (2084, 100)
    assert drop.burst_us == pytest.approx(48, abs=0.05)
    assert 30_000 < SHOWN_S / (drop.burst_us * 1e-6) < 35_000
    assert pytest.approx(0.05, abs=0.002) == 107 / CRACK_M_S


def test_a_pane_falls_into_crumbs_as_large_as_it_is_thick():
    sizes = [1000 / math.sqrt(pieces) for pieces in PANE_PIECES]
    assert sizes == pytest.approx([4.5, 5.0], abs=0.05)
    assert sizes[1] == pytest.approx(PANE_MM)


def test_glass_passes_its_temperature_on_as_the_legend_says():
    assert pytest.approx(5.6e-7, abs=5e-9) == prince_rupert.CONDUCTIVITY / (
        prince_rupert.DENSITY * prince_rupert.HEAT_CAPACITY
    )


@pytest.mark.parametrize("corner", list(itertools.product(HEAD, TAIL, COOLING, DEPTH)))
def test_at_the_sliders_ends_the_skin_lies_within_the_glass(corner: tuple[float, float, float, float]):
    s = Setup(*corner)
    drop = shown(s)
    assert 0 < drop.head_skin_mm < s.head_mm / 2 and 0 < drop.tail_skin_mm < s.tail_mm / 2
    assert drop.squeeze_mpa > 0 and drop.pull_mpa > 0 and drop.frozen_s > 0
    last = cooled(s.head_mm, s.cooling).moments[-1]
    assert WATER_C < last.temps_c[0] < WATER_C + 1


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"head_mm": 4.0}, "5 to 15"),
        ({"tail_mm": math.nan}, "0.5 to 3"),
        ({"cooling": 99.0}, "100 to 3000"),
        ({"depth_mm": 0.0}, "0.05 to 3"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_texts_state_what_others_measured(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["glasstear"]
    comma = code in ("es", "fr", "it", "hu")

    def numbers(part: str, key: str) -> list[float]:
        # A hard space parts the thousands; between a number and its unit it stands too, so only three digits join.
        text = re.sub(r"(?<=\d)[\u00a0\u202f ](?=\d{3}\b)", "", words[part][key])
        found = re.findall(r"\d+(?:,\d+)?" if comma else r"\d+(?:\.\d+)?", text)
        return [float(number.replace(",", ".")) for number in found]

    assert numbers("sweet", "hammer") == [MEASURED_LOAD_N]
    assert numbers("play", "tail_hint") == list(MEASURED_TAIL_MM)
    assert numbers("play", "cooling_hint") == [*TYPICAL_WATER, *TYPICAL_AIR]
    assert LENGTH_MM / 10 in numbers("play", "caption") and LENGTH_MM / 10 in numbers("model", "time")


def test_every_check_case_holds():
    held = {r.key: r for r in results("glasstear")}
    assert set(held) == {"squeeze", "skin", "slow", "freezes", "tail", "burst"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert {key for key, r in held.items() if r.derived} == {"slow", "freezes", "tail", "burst"}
    assert f"{0.1 / 2084:.6f}" == "0.000048"
    assert f"{held['squeeze'].expected:.0f} {held['squeeze'].measured:.0f}" == "550 642"
    assert f"{held['skin'].expected:.2f} {held['skin'].measured:.2f}" == "1.00 1.41"
    assert f"{held['slow'].expected:.1f} {held['freezes'].expected:.2f}" == "64.3 8.68"
    assert f"{held['tail'].expected:.2f} {held['burst'].expected:.0f}" == "0.44 48"
