"""The can on its edge's engine against the statics its page states.

Every figure in the page's sentences is asserted here: 8.5 mm between the feet at a tilt of 38.9°; the empty 330 ml can's
centre 8.4 mm beside the edge, the full one's 7.5 mm; 26 to 219 ml and 59 % of the contents; nearest to the inner foot at
about 100 ml; the 500 ml can's 55 to 204 ml and no amount from 34 g on; 31 to 218 ml for the 355 ml can beside Shakerin's 40
to 210; the two demonstrations' 150 and 165 ml. The water's volume and centre are held to sums over small upright strips, the
tilt to the lowest points of the two corners, the range to the centre just inside and just outside its ends.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import can_on_edge as e
from staunlabor.domain.experiments import canedge_figures

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/canedge"
#: What sources measured or did: Shakerin's range, the demonstrations in Maryland and Iowa, ml.
SHAKERIN = (40, 210)
DEMONSTRATIONS = (150, 165)


def beside(can: str, water: float, shell: float = 14.0) -> float:
    """How far the centre is beyond the outer foot, mm."""
    f = canedge_figures(e.Setup(can, water, shell))
    return f.centre_mm - f.contact_mm


def test_the_can_leans_38_9_degrees_on_two_feet_8_5_mm_apart():
    f = canedge_figures(e.Setup())
    assert f"{f.lean_deg:.1f}" == "38.9" and f"{f.contact_mm:.1f}" == "8.5"
    assert e.Setup() == e.Setup("330", 330.0, 14.0)


@pytest.mark.parametrize("can", list(e.CANS))
def test_no_part_of_the_can_is_lower_than_its_two_feet(can: str):
    tilt = math.radians(canedge_figures(e.Setup(can, 0)).lean_deg)
    height = e.CANS[can][1]
    lows = {}
    for i in range(int(height * 200)):
        z = i / 200
        lows[z] = z * math.cos(tilt) - e._outer(z, height) * math.sin(tilt)
    ring = min(low for z, low in lows.items() if z < 1.5)
    shoulder = min(low for z, low in lows.items() if z >= 4)
    between = min(low for z, low in lows.items() if 1.5 <= z < 4)
    assert ring == pytest.approx(shoulder, abs=1e-3)
    assert between > ring + 0.1


def test_empty_and_full_the_330_ml_can_s_centre_is_beside_the_edge():
    assert f"{beside('330', 0):.1f}" == "8.4" and f"{beside('330', 330):.1f}" == "7.5"
    assert not canedge_figures(e.Setup("330", 0)).stands and not canedge_figures(e.Setup("330", 330)).stands
    assert canedge_figures(e.Setup("330", 110)).stands


def test_the_330_ml_can_stands_with_26_to_219_ml_59_per_cent_of_its_contents():
    f = canedge_figures(e.Setup())
    assert f"{f.lowest_ml:.0f}" == "26" and f"{f.highest_ml:.0f}" == "219"
    assert f"{100 * f.share:.0f}" == "59"
    nearest = min(range(0, 331, 5), key=lambda ml: canedge_figures(e.Setup("330", ml)).centre_mm)
    assert 95 <= nearest <= 105 and nearest / 330 < 1 / 3


def test_tall_cans_have_less_room_and_heavy_ones_none():
    f = canedge_figures(e.Setup("500", 0))
    assert f"{f.lowest_ml:.0f}" == "55" and f"{f.highest_ml:.0f}" == "204"
    assert canedge_figures(e.Setup("500", 0, 33)).lowest_ml is not None
    heavy = canedge_figures(e.Setup("500", 130, 34))
    assert heavy.lowest_ml is None and heavy.highest_ml is None and heavy.share == 0 and not heavy.stands


def test_the_355_ml_can_s_range_holds_shakerin_s_and_the_demonstrations():
    f = canedge_figures(e.Setup("355", 0))
    assert f"{f.lowest_ml:.0f}" == "31" and f"{f.highest_ml:.0f}" == "218"
    assert f.lowest_ml < SHAKERIN[0] < min(DEMONSTRATIONS)
    assert max(DEMONSTRATIONS) < SHAKERIN[1] < f.highest_ml
    assert f"{f.brim_ml:.1f}" == "386.7"


@pytest.mark.parametrize("can", list(e.CANS))
@pytest.mark.parametrize("shell", [10.0, 14.0, 30.0])
def test_the_range_s_ends_are_where_the_can_begins_and_ceases_to_stand(can: str, shell: float):
    f = canedge_figures(e.Setup(can, 0, shell))
    assert f.lowest_ml and f.highest_ml
    for ml, stands in (
        (f.lowest_ml - 0.01, False),
        (f.lowest_ml + 0.01, True),
        (f.highest_ml - 0.01, True),
        (f.highest_ml + 0.01, False),
    ):
        assert canedge_figures(e.Setup(can, ml, shell)).stands == stands


def test_the_can_never_falls_back_onto_its_ring():
    for can in e.CANS:
        for shell in e.SHELL_G:
            assert min(canedge_figures(e.Setup(can, ml, shell)).centre_mm for ml in range(0, 331, 10)) > 2


@pytest.mark.parametrize("water", [30.0, 150.0, 300.0])
@pytest.mark.parametrize("lean", [38.8602, 65.0, 90.0])
def test_the_water_is_what_small_strips_across_the_can_add_up_to(water: float, lean: float):
    """Strips 0.4 by 0.4 mm thick in the plane of the tilt, as long as the can is wide there, less the dome."""
    pose = e.pose(e.Setup("330", water), lean)
    cos, sin = math.cos(math.radians(lean)), math.sin(math.radians(lean))
    step, height = 0.4, e.CANS["330"][1]
    volume = aside = along = 0.0
    for i in range(int(height / step)):
        z = (i + 0.5) * step
        wide, dome = e._outer(z, height), e._inner(z)
        for k in range(-83, 84):
            x = k * step
            if abs(x) >= wide or z * cos - x * sin > pose.level_mm:
                continue
            length = 2 * math.sqrt(wide**2 - x**2) - 2 * math.sqrt(max(0.0, dome**2 - x**2))
            volume += length
            aside += length * x
            along += length * z
    grams = volume * step**2 / 1000
    assert grams == pytest.approx(water, rel=0.02)
    whole = 14 + grams
    assert pose.aside_mm == pytest.approx(aside * step**2 / 1000 / whole, abs=0.25)
    assert pose.along_mm == pytest.approx((14 * height / 2 + along * step**2 / 1000) / whole, abs=0.25)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"can": "250"}, "330, 355 or 500"),
        ({"water_ml": -1}, "printed on the can"),
        ({"water_ml": 331}, "printed on the can"),
        ({"water_ml": math.nan}, "printed on the can"),
        ({"shell_g": 9}, "10 to 60 g"),
        ({"shell_g": 61}, "10 to 60 g"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_have(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_a_tilt_that_is_not_the_edge_s_or_more_is_refused():
    for lean in (30.0, 91.0, math.nan):
        with pytest.raises(ValueError, match="to 90 degrees"):
            e.pose(e.Setup(), lean)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("canedge")}
    assert list(found) == ["contact", "lowest", "highest", "tilt", "empty", "brim"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert r.derived == (r.key in ("tilt", "empty", "brim"))
    assert (found["lowest"].expected, found["highest"].expected) == SHAKERIN
    assert f"{found['tilt'].expected:.1f}" == "38.9" and f"{found['empty'].expected:.1f}" == "16.9"
    assert f"{found['brim'].expected:.1f}" == "384.6"


def test_the_german_words_carry_these_figures():
    text = (LOCALES / "de-CH.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    model = json.loads(text)["experiments"]["canedge"]["model"]
    assert "8.5 mm" in model["step"] and "38.9°" in model["step"]
    assert "8.4 mm" in model["numbers"] and "7.5 mm" in model["numbers"] and "26 bis 219 ml" in model["numbers"]
    assert "55 bis 204 ml" in model["tall"] and "34 g" in model["tall"] and "59 %" in model["chance"]
    assert f"{SHAKERIN[0]} und {SHAKERIN[1]} ml" in model["real"] and "31 bis 218 ml" in model["real"]
    assert "{} und {} ml".format(*DEMONSTRATIONS) in model["real"]
