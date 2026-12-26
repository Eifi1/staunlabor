"""The mug that changes colour: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: the four temperatures, the melting and the
setting, the wall at its warmest, the picture after eight seconds, the colour's return, the pen's ink; the two bodies against a run in
small steps and the share against capsules counted one by one; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import magicmug_figures as figures
from staunlabor.domain.experiments import magicmug_moment as moment
from staunlabor.domain.experiments import thermochromic as engine

pytestmark = pytest.mark.unit

PAGE = engine.Mug()
PEN = engine.Mug(coating="pen")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"

#: Panák et al. 2017, Table 4, sample 100/7/1: melting while warming (TS-L) and setting while cooling (TL-S), °C.
MELTS_C, SETS_C = 37.7, 33.4
#: The same row: where the setting begins (TOC1), °C.
SETTING_STARTS_C = 34.5
#: Figure 3c, read by eye: where that sample's colour changes fastest, °C, and the colour change by 30 °C on warming, of 166 in all.
FASTEST_C = (30, 35)
CHANGED_BY_30_C = 66 / 166
#: Bašnec et al. 2018: the capsules' median diameter, µm (Table 4), and how much lower most of them crystallize, °C (abstract).
CAPSULE_UM, LOWER_C = 9.4, 20.0
#: Wikipedia, "Magic mug", the video's description: "over about 20 seconds most of the mug changes colour to white".
VIDEO_S = 20.0


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads((LOCALES / "exhibits/magicmug/de-CH.json").read_text(encoding="utf-8"))["experiments"]["magicmug"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def test_the_measured_mixture_fades_from_22_to_38_degrees_and_returns_from_36_to_20():
    loop = engine.COATINGS["mixture"]
    assert (loop.fade_c, loop.clear_c, loop.back_c, loop.full_c) == (22, 38, 36, 20)
    assert "bei 22 °C" in said("model.warming") and "bei 38 °C" in said("model.warming")
    assert "ab 36 °C" in said("model.cooling") and "bei 20 °C vollständig" in said("model.cooling")
    assert f"bei {MELTS_C} °C" in said("model.cooling") and f"bei {SETS_C} °C" in said("model.cooling")
    assert f"ab {SETTING_STARTS_C} °C" in said("model.cooling") and SETS_C < SETTING_STARTS_C < loop.back_c


def test_the_measured_curve_is_steepest_below_the_melting_point_and_lies_above_the_models_at_30_degrees():
    assert "zwischen etwa {} und {} °C am raschesten".format(*FASTEST_C) in said("computed.straight")
    assert engine.COATINGS["mixture"].fade_c < FASTEST_C[0] and FASTEST_C[1] < MELTS_C
    assert 1 - CHANGED_BY_30_C > engine.branches(engine.COATINGS["mixture"], 30.0)[0] == 0.5


def test_the_pens_ink_goes_above_60_degrees_and_returns_from_minus_10_to_minus_20():
    loop = engine.COATINGS["pen"]
    assert (loop.fade_c, loop.clear_c, loop.back_c, loop.full_c) == (50, 60, -10, -20)
    for part in ("über 60 °C", "unter −10 °C", "etwa −20 °C"):
        assert part in said("sweet.pen")
    assert "bei 50 °C zu verblassen" in said("computed.assumed")


def test_the_mug_is_the_one_the_page_names():
    assert (engine.DRINK_G, engine.WALL_G, engine.ROOM_W_K, engine.INSIDE_W_K) == (250, 300, 0.5, 500 * 0.025)
    for part in ("250 g Getränk", "300 g Porzellan", "0.5 W/K", "0.025 m² mit 500 W/(m²·K)"):
        assert part in said("computed.assumed")
    assert "250 g" in said("play.drink_hint") and engine.END_S == 4 * 3600 and "vier Stunden" in said("play.hint")


def test_the_wall_is_warmest_after_96_s_at_70_6_degrees():
    assert f"{engine.turning_s():.0f}" == "96" and f"{figures(PAGE).extreme_c:.1f}" == "70.6"
    assert "nach 96 s am wärmsten, mit 70.6 °C" in said("computed.heat")
    assert moment(PAGE, engine.turning_s()).wall_c >= max(moment(PAGE, float(s)).wall_c for s in range(600))


def test_the_whole_picture_is_there_after_8_s_and_the_colour_starts_to_return_after_56_minutes():
    found = figures(PAGE)
    assert found.clear_s is not None and f"{found.clear_s:.0f}" == "8" and found.clear_s < VIDEO_S
    assert "nach 8 s" in said("computed.left_out") and f"rund {VIDEO_S:.0f} s" in said("computed.left_out")
    assert found.back_s is not None and f"{found.back_s / 60:.0f}" == "56" and "56 Minuten" in said("sweet.capsules")
    assert moment(PAGE, found.clear_s - 0.1).share > 0 == moment(PAGE, found.clear_s + 0.1).share
    assert moment(PAGE, found.back_s - 5).share == 0 < moment(PAGE, found.back_s + 5).share
    assert found.final == 1


def test_the_capsules_the_page_tells_of():
    assert f"etwa {CAPSULE_UM:.0f} Tausendstelmillimetern" in said("sweet.capsules")
    assert f"rund {LOWER_C:.0f} °C tiefer" in said("sweet.capsules")


def test_the_colour_goes_at_a_higher_temperature_than_it_returns_for_every_coating():
    for name, loop in engine.COATINGS.items():
        assert figures(engine.Mug(coating=name)).width_c > 0
        for c in range(-30, 91):
            from_cold, from_hot = engine.branches(loop, float(c))
            assert 0 <= from_hot <= from_cold <= 1


def test_in_a_room_the_pens_ink_stays_as_it_was_before():
    assert (moment(PEN, 0).share, moment(replace(PEN, before="hot"), 0).share) == (1, 0)
    assert figures(PEN).final == 0 and figures(PEN).back_s is None
    # A drink too cool to melt it all leaves a part, for good.
    lukewarm = figures(replace(PEN, drink_c=70.0))
    assert 0 < lukewarm.final < 1 and lukewarm.clear_s is None and lukewarm.back_s is None


def test_an_iced_drink_colours_a_mug_that_stood_in_a_warm_room():
    iced = engine.Mug(drink_c=5.0, room_c=30.0)
    assert moment(iced, 0).share == 0.5 and moment(iced, 96).share == 1
    assert figures(iced).extreme_c < 30 and figures(iced).clear_s is None and figures(iced).back_s is None
    assert figures(iced).final == 0.5


def test_a_drink_as_warm_as_the_room_changes_nothing():
    still = engine.Mug(before="hot", drink_c=30.0, room_c=30.0)
    assert {moment(still, s).share for s in (0.0, 60.0, 14400.0)} == {0.375}
    assert figures(still).extreme_c == 30


def _stepped(mug: engine.Mug, end_s: float) -> tuple[float, float, float]:
    """The two bodies in steps of a hundredth of a second, and a thousand capsules melting and setting one by one."""
    drink_j_k, wall_j_k = 250 * 4.184, 300 * 1.07
    loop = engine.COATINGS[mug.coating]
    ranks = [(k + 0.5) / 1000 for k in range(1000)]
    melts = [loop.clear_c - r * (loop.clear_c - loop.fade_c) for r in ranks]
    sets = [loop.back_c - r * (loop.back_c - loop.full_c) for r in ranks]
    drink, wall = mug.drink_c, mug.room_c
    solid = [wall < m if mug.before == "cold" else wall < s for m, s in zip(melts, sets, strict=True)]
    for k in range(round(end_s / 0.01)):
        if k % 100 == 0:
            solid = [wall <= m if was else wall < s for was, m, s in zip(solid, melts, sets, strict=True)]
        inward = 12.5 * (drink - wall)
        drink -= inward / drink_j_k * 0.01
        wall += (inward - 0.5 * (wall - mug.room_c)) / wall_j_k * 0.01
    solid = [wall <= m if was else wall < s for was, m, s in zip(solid, melts, sets, strict=True)]
    return drink, wall, sum(solid) / 1000


@pytest.mark.parametrize(
    ("mug", "s"),
    [
        (PAGE, 5.0),
        (engine.Mug(drink_c=40.0), 1500.0),
        (replace(PEN, drink_c=70.0), 300.0),
        (engine.Mug(drink_c=5.0, room_c=30.0), 600.0),
        (engine.Mug(coating="capsules", before="hot", room_c=0.0, drink_c=5.0), 60.0),
    ],
)
def test_the_share_is_that_of_capsules_counted_one_by_one(mug: engine.Mug, s: float):
    drink, wall, share = _stepped(mug, s)
    now = moment(mug, s)
    assert (now.drink_c, now.wall_c) == pytest.approx((drink, wall), abs=0.02)
    assert now.share == pytest.approx(share, abs=0.003)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"coating": "paint"}, "mixture, capsules or pen"),
        ({"before": "wet"}, "cold or hot before"),
        ({"drink_c": 96.0}, "5 to 95 °C"),
        ({"drink_c": math.nan}, "5 to 95 °C"),
        ({"room_c": -1.0}, "0 to 35 °C"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("s", [-1.0, 14401.0, math.nan])
def test_it_refuses_a_moment_off_the_clock(s: float):
    with pytest.raises(ValueError, match="0 to 14400 s"):
        moment(PAGE, s)


def test_every_check_holds():
    found = {r.key: r for r in results("magicmug")}
    assert list(found) == ["melting", "width", "pen", "warm_day", "evening", "returning"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['evening'].expected:.1f}" == "73.6"


def test_the_check_symbols_name_the_heat_drink_and_wall_take_up():
    assert f"{engine.DRINK_G * engine.WATER_J_GK:.0f} {engine.WALL_G * engine.PORCELAIN_J_GK:.0f}" == "1046 321"
