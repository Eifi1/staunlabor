"""The bent paper clip: the engine against the numbers its page states, Keshevan's bars and the sources' formulas.

Every figure in the page's sentences is asserted here: the bends at each angle, wire and length, what a bend uses up, the share that does not
spring back, how the bars scatter round the formula, Miner's sum in both orders, the Comet's flights; the bend worked out bend by bend; the
refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.metal_fatigue import (
    ANGLE_DEG,
    DUCTILITY,
    E_KSI,
    LENGTH_MM,
    MEASURED,
    SIDES,
    STRENGTH_KSI,
    WIRE_MM,
    Clip,
    Setup,
    bend,
    elastic_at,
    figures,
    left,
    reversals,
    strain,
    strain_at,
)

pytestmark = pytest.mark.unit

PAGE = Setup()
SETUPS = [Setup(*s) for s in itertools.product((*ANGLE_DEG, 33.0), (*WIRE_MM, 1.0), (*LENGTH_MM, 6.0), SIDES)]
#: Waterloo's table of the fitted points: the strain's amplitude and the reversals.
TABLE = (
    (0.28952, 5),
    (0.19437, 10),
    (0.13070, 20),
    (0.07763, 50),
    (0.05254, 100),
    (0.03572, 200),
    (0.02165, 500),
    (0.01496, 1000),
)
#: Wikipedia, "De Havilland Comet": the flights of the hull in the water tank, flown and simulated, till it burst open on 24 June 1954.
COMET_FLOWN, COMET_SIMULATED, COMET_BURST = 1221, 1836, 3057
#: The University of Waterloo's raw file of Keshevan's SAE 1015: "0.143 wt%" of carbon.
CARBON_PCT = 0.143
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/paperclip"


def one_by_one(s: Setup) -> list[Clip]:
    """Every bend to the break, each by itself."""
    clip, way = Clip(), []
    while clip.used < 1:
        clip = bend(s, clip, 1)
        way.append(clip)
    return way


def test_the_page_starts_with_a_millimetre_of_wire_bent_by_ninety_degrees_over_six():
    assert Setup(90.0, 1.0, 6.0, "both") == PAGE


def test_twenty_bends_and_the_twenty_first_breaks_it():
    f = figures(PAGE)
    assert f.bends == 21
    assert bend(PAGE, Clip(), 20).used < 1
    assert left(PAGE, bend(PAGE, Clip(), 20)) == 1
    assert round(100 * f.strain, 1) == 13.1
    assert round(100 * f.share, 1) == 5.0
    assert round(100 * f.plastic) == 98
    assert round(f.radius_mm, 1) == 3.8
    assert round(100 * bend(PAGE, Clip(), 1).used, 1) == 1.5
    # Cut off, as the status line writes it.
    assert math.floor(1000 * bend(PAGE, Clip(), 1).used) == 14
    assert math.floor(1000 * bend(PAGE, Clip(), 20).used) == 967


def test_the_bars_of_the_trick():
    assert [figures(Setup(a)).bends for a in (90.0, 60.0, 45.0, 30.0, 20.0, 10.0)] == [21, 42, 69, 141, 292, 1056]
    # A third of the angle, nearly seven times as many.
    assert 6.5 < 141 / 21 < 7


def test_half_the_strain_lasts_more_than_three_times_as_long():
    assert round(figures(Setup(45.0)).share ** -1 / figures(PAGE).share ** -1, 1) == 3.4
    # Half the wire's thickness, twice the bend's length or half the angle: the same strain.
    assert figures(Setup(wire_mm=0.5)).bends == figures(Setup(length_mm=12.0)).bends == figures(Setup(45.0)).bends == 69


def test_to_one_side_and_straight_again_it_lasts_68_bends():
    assert figures(Setup(sides="one")).bends == 68
    assert [c.at_deg for c in one_by_one(Setup(sides="one"))[:4]] == [90.0, 0.0, 90.0, 0.0]
    assert [c.at_deg for c in one_by_one(PAGE)[:4]] == [90.0, -90.0, 90.0, -90.0]


def test_the_gentlest_bend_lasts_some_730_000_times_and_mostly_springs_back():
    f = figures(Setup(10.0, 0.5, 20.0, "one"))
    assert round(f.bends, -4) == 730_000
    assert round(100 * f.plastic) == 26


def test_large_and_small_bends_add_up():
    begun = bend(PAGE, Clip(), 10)
    assert round(100 * begun.used, 1) == 46.6
    assert left(PAGE, begun) == 11
    assert left(Setup(45.0), begun) == 36
    first = 1 / reversals(strain(PAGE, 90.0))
    assert begun.used == pytest.approx(first + 9 / reversals(strain(PAGE, 180.0)), rel=1e-12)


def test_waterloos_table_of_the_fit():
    for amplitude, count in TABLE:
        assert strain_at(count) == pytest.approx(amplitude, rel=5e-4)
        assert reversals(amplitude) == pytest.approx(count, rel=1e-3)
    assert f"{STRENGTH_KSI / E_KSI:.5f}" == "0.00428"
    assert strain_at(1.0) == pytest.approx(STRENGTH_KSI / E_KSI + DUCTILITY)


def test_the_bars_scatter_by_a_factor_of_two_round_the_formula():
    assert len(MEASURED) == 31
    assert (MEASURED[0], MEASURED[-1]) == ((0.35, 5.0), (0.00085, 16e6))
    ratios = [reversals(amplitude) / count for amplitude, count in MEASURED]
    assert sum(0.5 <= r <= 2 for r in ratios) == 29
    # The bar at the smallest strain lasted some seven times as long as the formula says.
    assert round(1 / ratios[-1]) == 7
    # Two bars at one strain: 28 and 37; at another 1010 and 3300.
    assert [c for a, c in MEASURED if a == 0.1] == [28.0, 37.0]
    assert [c for a, c in MEASURED if a == 0.0125] == [1010.0, 3300.0]


@pytest.mark.parametrize("s", SETUPS)
def test_bends_in_one_go_are_bends_one_by_one(s: Setup):
    f = figures(s)
    assert MEASURED[-1][0] <= strain(s, s.angle_deg) <= f.strain <= MEASURED[0][0]
    assert strain_at(1 / f.share) == pytest.approx(f.strain, rel=1e-12)
    assert f.plastic * f.strain + elastic_at(1 / f.share) == pytest.approx(f.strain, rel=1e-12)
    # No single bend is too much for it.
    assert f.share < 1 and f.bends > 1
    last = bend(s, Clip(), f.bends)
    assert (last.used, last.bends, left(s, last)) == (1.0, f.bends, 0)
    assert bend(s, Clip(), f.bends - 1).used < 1
    assert bend(s, Clip(), 10 * f.bends) == last == bend(s, last, 1)
    if f.bends < 2000:
        way = one_by_one(s)
        assert len(way) == f.bends
        assert way[-1].at_deg == last.at_deg
        half = bend(s, Clip(), f.bends // 2)
        assert way[f.bends // 2 - 1].used == pytest.approx(half.used, rel=1e-9)
        assert way[f.bends // 2 - 1].at_deg == half.at_deg


def test_a_change_of_side_or_angle_on_the_way():
    bent = bend(PAGE, Clip(), 1)
    assert bend(Setup(30.0, sides="one"), bent, 1).at_deg == 0.0
    assert bend(Setup(30.0), bent, 1).at_deg == -30.0
    # From 90° to −30° is a turn of 120°.
    assert bend(Setup(30.0), bent, 1).used == pytest.approx(bent.used + 1 / reversals(strain(PAGE, 120.0)), rel=1e-12)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_texts_state_the_steels_carbon(code: str):
    text = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["paperclip"]
    carbon = f"{CARBON_PCT:.2f}"
    assert carbon == "0.14"
    assert (carbon.replace(".", ",") if code in ("es", "fr", "it", "hu") else carbon) in text["computed"]["data"]


def test_to_one_side_the_layer_swings_half_as_far_and_never_changes_sign():
    one = figures(Setup(sides="one"))
    # Half the swing is what the page shows; the layer itself goes from naught to twice of it.
    assert round(100 * one.strain, 1) == 6.5
    assert 2 * one.strain == pytest.approx(0.5 / one.radius_mm, rel=1e-12)


def test_the_comets_flights():
    assert COMET_FLOWN + COMET_SIMULATED == COMET_BURST


def test_refusals():
    for wrong in ({"angle_deg": 9.0}, {"angle_deg": math.nan}, {"wire_mm": 2.0}, {"length_mm": 3.0}, {"sides": "none"}):
        with pytest.raises(ValueError, match="must be"):
            Setup(**wrong)
    for count in (0, 1.5, True):
        with pytest.raises(ValueError, match="whole number"):
            bend(PAGE, Clip(), count)  # type: ignore[arg-type]
    for clip in (Clip(at_deg=91.0), Clip(at_deg=math.nan), Clip(used=1.1), Clip(bends=-1)):
        with pytest.raises(ValueError, match="no such wire"):
            bend(PAGE, clip, 1)


def test_the_check_cases_hold():
    found = results("paperclip")
    assert [r.key for r in found] == ["twenty", "long", "scatter", "strain", "sum", "one_side"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["scatter", "sum", "one_side"]
    assert [round(r.expected, 2) for r in found] == [20, 200_000, 29, 13.09, 46.61, 68]
    assert round(100 * figures(Setup(14.0, 0.5, 20.0, "one")).strain, 3) == 0.153
