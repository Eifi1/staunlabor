"""The runner on the water: every figure the page's prose states, what the surface can carry, the dimple's shape, the animal grown
larger, soap and wet legs, and what the engine refuses."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import waterstrider as checks
from staunlabor.domain.experiments import surface_walker as e

PAGE = e.Setup()
SOAP = replace(PAGE, tension_mn_m=36.0, contact_deg=0.0)
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/waterstrider"

#: Feng and others (Langmuir 23, 2007): a single leg of Gerris remigis carried 152 dynes, "about 15 times the total body weight".
LEG_DYN = 152.0
LEG_WEIGHTS = 15.0

#: Kim and others' supplement: the males weighed (table S1), and the large species' jumps, all and those that broke the surface (S5).
GIANT_MALES = 16
JUMPS = {"gigas": (57, 57), "tigrina": (23, 21)}


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_page_s_animal_could_carry_fourteen_of_its_kind() -> None:
    shown = e.figures(PAGE)
    assert shown.legs_mm == pytest.approx(45.8)
    assert shown.weight_mn == pytest.approx(0.471, abs=0.0005)
    assert shown.most_mn == pytest.approx(6.67, abs=0.005)
    assert shown.margin == pytest.approx(14.2, abs=0.05)
    assert shown.needed_mm == pytest.approx(3.2, abs=0.05)
    assert shown.depth_mm == pytest.approx(0.19, abs=0.005)
    assert shown.slope_deg == pytest.approx(4.0, abs=0.05)
    assert shown.hollow_mm3 == pytest.approx(48.0)
    # Itself and thirteen more; the fourteenth on its back is one too many.
    assert e.figures(replace(PAGE, riders=13)).floats
    assert not e.figures(replace(PAGE, riders=14)).floats
    assert e.figures(replace(PAGE, riders=13)).depth_mm == pytest.approx(3.55, abs=0.005)


def test_the_surface_breaks_at_the_deepest_dimple() -> None:
    shown = e.figures(PAGE)
    assert shown.break_mn_m == pytest.approx(145.6)
    assert shown.deepest_mm == pytest.approx(3.85, abs=0.005)
    assert shown.deepest_mm == pytest.approx(math.sqrt(2 * 0.0728 / (1000 * 9.80665)) * 1000)
    # The capillary length the page names.
    assert shown.deepest_mm / math.sqrt(2) == pytest.approx(2.72, abs=0.005)


def test_a_larger_animal_of_the_same_shape_sinks() -> None:
    double = e.figures(replace(PAGE, times=2.0))
    assert double.mass_mg == pytest.approx(8 * 48)
    assert double.margin == pytest.approx(e.figures(PAGE).margin / 4)
    assert double.margin == pytest.approx(3.5, abs=0.05)
    limit = e.figures(PAGE).limit_times
    assert limit == pytest.approx(3.76, abs=0.005)
    # Nearly 6 cm of body and 2.6 g.
    assert 15.5 * limit == pytest.approx(58, abs=0.5)
    assert 0.048 * limit**3 == pytest.approx(2.56, abs=0.005)
    assert e.figures(replace(PAGE, times=3.76)).floats
    assert not e.figures(replace(PAGE, times=3.77)).floats
    # Where one stands and the next size sinks, its own limit does not hang on the size chosen.
    assert double.limit_times == pytest.approx(limit)


def test_the_large_ones_have_longer_legs() -> None:
    small, middle, giant = (e.figures(replace(PAGE, animal=animal)) for animal in ("paludum", "tigrina", "gigas"))
    assert middle.margin == pytest.approx(11.1, abs=0.05)
    assert giant.margin == pytest.approx(9.1, abs=0.05)
    assert giant.legs_mm == pytest.approx(254)
    assert giant.mass_mg / small.mass_mg == pytest.approx(8.6, abs=0.05)
    # As heavy as the giant but of the page animal's shape, it would have 3.4 weights in reserve, on 94 mm of leg.
    alike = (giant.mass_mg / small.mass_mg) ** (1 / 3)
    assert small.margin / alike**2 == pytest.approx(3.4, abs=0.05)
    assert small.legs_mm * alike == pytest.approx(94, abs=0.5)


def test_soap_sinks_it_by_wetting_not_by_weakening() -> None:
    weak = e.figures(replace(PAGE, tension_mn_m=36.0))
    assert weak.floats
    assert weak.margin == pytest.approx(7.0, abs=0.05)
    wet = e.figures(SOAP)
    assert (wet.floats, wet.most_mn, wet.needed_mm, wet.margin, wet.limit_times) == (False, 0.0, None, 0.0, 0.0)
    # In clean water it needs no more than 4 degrees, in soapy water 8.2.
    assert e.figures(replace(PAGE, contact_deg=4.1)).floats
    assert not e.figures(replace(PAGE, contact_deg=4.0)).floats
    assert weak.slope_deg == pytest.approx(8.2, abs=0.05)


def test_beyond_a_right_angle_the_contact_angle_changes_nothing() -> None:
    assert e.figures(replace(PAGE, contact_deg=105.0)) == e.figures(PAGE)
    assert e.figures(replace(PAGE, contact_deg=90.0)).most_mn == e.figures(PAGE).most_mn
    assert e.figures(replace(PAGE, contact_deg=30.0)).most_mn == pytest.approx(e.figures(PAGE).most_mn / 2)


@pytest.mark.parametrize("contact", [20.0, 60.0, 90.0, 130.0, 168.0])
def test_the_surface_can_leave_a_thin_round_leg_no_steeper_than_the_contact_angle(contact: float) -> None:
    # The water's edge may lie anywhere round the leg, 0 at the bottom to 180 at the top: there it rises at place + contact − 180.
    slopes = [place / 100 + contact - 180 for place in range(18_001)]
    most = max(math.sin(math.radians(slope)) for slope in slopes)
    shown = e.figures(replace(PAGE, contact_deg=contact))
    assert shown.break_mn_m == pytest.approx(2 * 72.8 * most, rel=1e-6)


def test_the_surface_s_shape_carries_the_load() -> None:
    line = e.surface(PAGE, 60.0, 4000)
    assert line[0] == pytest.approx((0.0, 2 * 2.7247 * 0.5), rel=1e-4)
    assert all(a[0] < b[0] and a[1] > b[1] for a, b in itertools.pairwise(line))
    # Its slope at the leg, and the missing water on one side: the capillary length squared times sin 60°.
    assert math.atan((line[0][1] - line[1][1]) / line[1][0]) == pytest.approx(math.radians(60), rel=2e-3)
    area = sum((a[1] + b[1]) / 2 * (b[0] - a[0]) for a, b in itertools.pairwise(line))
    assert area == pytest.approx(7.4236 * math.sin(math.radians(60)), rel=4e-3)
    assert e.surface(PAGE, 0.0, 9)[0] == (0.0, 0.0)


def test_the_sources_figures_as_the_page_tells_them() -> None:
    # 152 dynes are 1.52 mN; a fifteenth of it is an insect of 10 mg, and 1.52 mN take 10.4 mm of leg in the model.
    assert pytest.approx(1.52) == LEG_DYN / 100
    assert pytest.approx(10, abs=0.5) == LEG_DYN / 100 / LEG_WEIGHTS / 9.80665 * 1000
    assert pytest.approx(10.4, abs=0.05) == LEG_DYN / 100 / 0.1456
    # A person of 70 kg would need 4.7 km of leg.
    assert pytest.approx(4.7, abs=0.05) == 70 * e.G_M_S2 / 0.1456 / 1000


def test_the_large_ones_almost_always_break_the_surface_when_they_jump() -> None:
    assert set(JUMPS) < set(e.ANIMALS)
    assert all(broke / jumps > 0.9 for jumps, broke in JUMPS.values())
    assert [sum(column) for column in zip(*JUMPS.values(), strict=True)] == [80, 78]


def test_it_refuses_what_the_sliders_do_not_offer() -> None:
    for change in (
        {"animal": "ant"},
        {"times": 0.4},
        {"times": math.nan},
        {"riders": 21},
        {"riders": 1.5},
        {"riders": True},
        {"tension_mn_m": 80.0},
        {"contact_deg": -1.0},
    ):
        with pytest.raises(ValueError, match=r"animal|carries|tension|angle"):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="0 to 90"):
        e.surface(PAGE, 91.0, 5)
    with pytest.raises(ValueError, match="two points"):
        e.surface(PAGE, 5.0, 1)


FIGURES = [
    "72.8 mN/m",
    "145.6 mN",
    "144 mN",
    "48 mg",
    "45.8 mm",
    "0.47 mN",
    "6.67 mN",
    "3.2 mm",
    "0.19 mm",
    "48 mm³",
    "3.85 mm",
    "2.72 mm",
    "3.76",
    "58 mm",
    "2.6 g",
    "414 mg",
    "254 mm",
    "94 mm",
    "3.4",
    "9.1",
    "1.52 mN",
    "10 mg",
    "4.7 km",
    "168°",
    "4.0°",
    "8.2°",
    "7.0",
    f"{GIANT_MALES} Männchen",
]


def test_the_german_text_says_these_figures() -> None:
    text = json.dumps(json.loads((LOCALES / "de-CH.json").read_text(encoding="utf8")), ensure_ascii=False)
    for figure in FIGURES:
        assert figure in text.replace("\u00a0", " "), figure
