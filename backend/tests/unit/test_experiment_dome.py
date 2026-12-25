"""The stone dome: every figure the page's prose states, and the model against what it was derived from.

The words themselves are read here too: the numbers in the seven catalogues are the ones asserted below.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import masonry_dome as engine
from staunlabor.domain.experiments.masonry_dome import Dome, figures, forces

PAGE = Dome()
FLAT = replace(PAGE, foot_deg=45.0)
HOLED = replace(PAGE, hole_deg=15.0, top_m=0.25, base_m=1.0)
G = 9.80665
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales"
#: English Wikipedia, "Pantheon, Rome": "The height to the oculus and the diameter of the interior circle are the same,
#: 43.3 metres"; "The thickness of the dome varies from 6.4 metres at the base of the dome to 1.2 metres around the
#: oculus."
PANTHEON_M = ("43.3", "6.4", "1.2")
#: Masi, Stefanou and Vannucci, "On the origin of the cracks in the dome of the Pantheon in Rome" (2018), hal-01719997:
#: "Such cracks have an almost meridional direction and stop at a latitude of approximately 57°". Their table counts the
#: latitude "above the springing".
CRACKS_UP_TO_DEG = 57


def test_an_even_half_sphere_is_pressed_down_to_51_8_degrees_whatever_its_size_and_stone():
    for dome in (
        PAGE,
        replace(PAGE, radius_m=30.0),
        replace(PAGE, top_m=2.0, base_m=2.0),
        replace(PAGE, density=1000.0),
    ):
        assert figures(dome).change_deg == pytest.approx(51.83, abs=0.005)
    # The pull reaches 38° up from the foot, less far than the Pantheon's cracks.
    assert 90 - figures(PAGE).change_deg == pytest.approx(38, abs=0.5)
    assert 90 - figures(PAGE).change_deg < CRACKS_UP_TO_DEG


def test_the_rings_are_pressed_above_the_change_and_pulled_below_it_never_back_again():
    for hole in (0.0, 15.0, 60.0):
        for top, base in ((0.5, 0.5), (0.1, 2.0), (2.0, 0.1)):
            dome = replace(PAGE, hole_deg=hole, top_m=top, base_m=base)
            change = figures(dome).change_deg
            for k in range(1, 100):
                deg = hole + (90 - hole) * k / 100
                if abs(deg - change) > 0.01:
                    assert (forces(dome, deg).hoop_kpa > 0) == (deg > change)


def test_the_foot_is_pulled_with_196_kpa_however_thick_and_twice_as_hard_at_twice_the_size():
    foot = figures(PAGE).foot_kpa
    assert foot == pytest.approx(196, abs=0.5)
    assert figures(replace(PAGE, top_m=1.0, base_m=1.0)).foot_kpa == pytest.approx(foot)
    assert figures(replace(PAGE, radius_m=20.0)).foot_kpa == pytest.approx(2 * foot)
    # 100 kPa are the weight of about 10 t on a square metre.
    assert pytest.approx(10, abs=0.25) == 100_000 / G / 1000


def test_iron_holds_294_kn_and_twice_as_much_at_twice_the_thickness():
    shown = figures(PAGE)
    assert shown.iron_kn == pytest.approx(294, abs=0.5)
    assert shown.iron_t == pytest.approx(30.0, abs=0.05)
    assert shown.foot_kn == pytest.approx(0, abs=1e-9)
    assert figures(replace(PAGE, top_m=1.0, base_m=1.0)).iron_kn == pytest.approx(589, abs=0.5)


def test_a_thin_top_a_heavy_foot_and_a_hole_leave_131_kpa():
    assert figures(HOLED).foot_kpa == pytest.approx(131, abs=0.5)
    assert figures(HOLED).change_deg == pytest.approx(62.2, abs=0.05)


def test_a_hole_or_a_thin_top_moves_the_change_down():
    even = figures(PAGE).change_deg
    assert figures(replace(PAGE, hole_deg=15.0)).change_deg > even + 1
    assert figures(replace(PAGE, top_m=0.25)).change_deg > even + 1


def test_a_flat_cap_cracks_nowhere_and_its_edge_needs_almost_the_same_ring():
    shown = figures(FLAT)
    assert shown.change_deg is None
    assert shown.foot_kpa < 0
    assert shown.iron_kn == shown.foot_kn == pytest.approx(287, abs=0.5)
    assert figures(replace(PAGE, foot_deg=51.8)).change_deg is None
    assert figures(replace(PAGE, foot_deg=52.0)).change_deg == pytest.approx(51.83, abs=0.005)


def test_the_topmost_ring_is_pressed_around_a_hole_too():
    assert figures(PAGE).top_kpa == pytest.approx(-98.07, abs=0.005)
    for hole in (1.0, 15.0, 60.0):
        # Nothing lies above it: it bears its own weight across the shell, rho·g·a·cos.
        assert figures(replace(PAGE, hole_deg=hole)).top_kpa == pytest.approx(-196.133 * math.cos(math.radians(hole)))


@pytest.mark.parametrize("dome", [PAGE, FLAT, HOLED, replace(PAGE, top_m=2.0, base_m=0.1)])
def test_the_rings_force_is_the_slope_of_the_push_outwards(dome):
    # The balance outwards, which the engine does not use: dR/dphi = −a·H.
    for k in range(1, 20):
        deg = dome.hole_deg + (dome.foot_deg - dome.hole_deg) * k / 20
        step = 1e-3
        slope = (forces(dome, deg + step).outward_kn - forces(dome, deg - step).outward_kn) / math.radians(2 * step)
        assert slope == pytest.approx(-dome.radius_m * forces(dome, deg).hoop_kn_m, abs=1e-4)


@pytest.mark.parametrize("dome", [PAGE, FLAT, HOLED])
def test_the_weight_is_the_sum_of_the_rings(dome):
    n = 4000
    edge, foot = math.radians(dome.hole_deg), math.radians(dome.foot_deg)
    width = (foot - edge) / n
    total = 0.0
    for k in range(n):
        phi = edge + (k + 0.5) * width
        thick = dome.top_m + (dome.base_m - dome.top_m) * (phi - edge) / (foot - edge)
        total += 2 * math.pi * dome.radius_m**2 * math.sin(phi) * thick * dome.density * width
    assert figures(dome).weight_t == pytest.approx(total / 1000, rel=1e-6)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"radius_m": 5.0}, "6 to 30 m"),
        ({"foot_deg": 91.0}, "20 to 90 degrees"),
        ({"hole_deg": -1.0}, "0 to 60 degrees"),
        ({"top_m": 0.05}, "0.1 to 2 m"),
        ({"base_m": math.nan}, "0.1 to 2 m"),
        ({"density": 3001.0}, "1000 to 3000"),
        ({"foot_deg": 40.0, "hole_deg": 35.0}, "10 degrees below the hole"),
    ],
)
def test_it_refuses_what_is_no_dome(change, words):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_it_refuses_a_ring_beside_the_dome():
    with pytest.raises(ValueError, match="between the hole and the foot"):
        forces(FLAT, 46.0)


def test_the_checks_hold_and_are_what_their_words_say():
    held = {result.key: result for result in results("dome")}
    assert all(result.deviation <= result.tolerance for result in held.values())
    assert [key for key, result in held.items() if result.derived] == ["hole", "iron"]
    assert held["foot"].measured == pytest.approx(196, abs=0.5)
    assert held["iron"].measured == pytest.approx(294, abs=0.5)
    concrete = Dome(foot_deg=60.0, top_m=0.3, base_m=0.3, density=25000 / G)
    assert concrete.density == pytest.approx(2549, abs=0.5)
    assert figures(concrete).foot_kpa == pytest.approx(42, abs=0.5)
    assert math.degrees(math.acos(7 / 8)) == pytest.approx(29.0, abs=0.05)
    assert engine.HALVINGS == 60


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_these_figures_in_every_language(code):
    own = json.loads((LOCALES / f"exhibits/dome/{code}.json").read_text(encoding="utf-8"))["experiments"]["dome"]
    card = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["dome"]
    mark = "." if code in ("de-CH", "en", "zh") else ","
    assert "52" in card["summary"]
    assert f"51{mark}8" in own["sweet"]["steep"]
    for figure in ("10", "196", "589", "294", "25", "15", "131", "45", "287"):
        assert figure in own["sweet"]["thick"]
    for figure in (*(m.replace(".", mark) for m in PANTHEON_M), str(CRACKS_UP_TO_DEG), "38", "2018"):
        assert figure in own["model"]["pantheon"]
    assert "100 kPa" in own["model"]["foot"]
    assert "60" in own["computed"]["solved"]
