"""Rusting to keep warm (``handwarmer``): every figure its page states, the course against a balance of its heat, the bag
shut airtight and opened again, and what the engine refuses."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import cases, results
from staunlabor.domain.experiments import (
    handwarmer_course,
    handwarmer_figures,
    handwarmer_moment,
    heat_pack,
    heatpack_figures,
)
from staunlabor.domain.experiments import iron_handwarmer as e

PAGE = e.Bag()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/handwarmer/en.json"


def _figures(seals: tuple[float, ...] = (), **change: float) -> e.Figures:
    bag = e.Bag(**change)
    return handwarmer_figures(bag, handwarmer_course(bag, seals))


def test_the_iron_holds_155_kj_and_needs_the_oxygen_of_32_litres_of_air() -> None:
    shown = _figures()
    assert round(shown.heat_kj) == 155 and round(shown.air_l) == 32 and f"{shown.oxygen_g:.1f}" == "9.0"
    assert round(1000 * e.KJ_PER_G, -1) == 7380
    assert e.OXIDE_KJ_MOL == 824.2 and e.IRON_G_MOL == 55.845 and e.OXYGEN_G_MOL == 31.998
    assert f"{21 / e.IRON_G_MOL:.3f}" == "0.376" and f"{21 / e.IRON_G_MOL * 0.75:.3f}" == "0.282"
    # 60 % of the 35 g in the patent's bag.
    assert PAGE.iron_g == pytest.approx(0.6 * 35)
    # The heat hangs on the iron alone, not on how fast it goes.
    assert _figures(air_l_h=1.5).heat_kj == _figures(air_l_h=4.0).heat_kj == shown.heat_kj


def test_two_brakes_leave_22_tenths_of_a_watt_at_the_warmest_point() -> None:
    run = handwarmer_course(PAGE)
    shown = handwarmer_figures(PAGE, run)
    assert round(shown.peak_c) == 57 and f"{shown.peak_h:.1f}" == "1.1"
    temp, iron = handwarmer_moment(run, shown.peak_h)
    assert f"{e.air_watts(PAGE):.1f}" == "3.6"
    assert f"{e.iron_watts(temp, iron):.1f}" == "6.0"
    assert f"{e.watts(PAGE, temp, iron):.1f}" == "2.2"
    # Where it is warmest, as much goes out as comes in.
    assert e.watts(PAGE, temp, iron) == pytest.approx(shown.loss_w_k * (temp - PAGE.around_c), rel=1e-3)


def test_iron_at_60_degrees_rusts_27_tenths_as_fast_as_at_30() -> None:
    assert e.ACTIVATION_J_MOL == 28_000 and round(e.GAS_J_MOL_K, 3) == 8.314
    assert f"{e.iron_watts(60.0, 1.0) / e.iron_watts(30.0, 1.0):.1f}" == "2.7"
    # The speed in pure oxygen, by the filling's heat capacity, and air's share of oxygen of it.
    assert e.iron_watts(47.0, 1.0) == pytest.approx(0.2095 * 0.4896 * (0.6 * 0.449 + 0.2 * 4.18 + 0.2 * 0.9) / 0.6)


def test_in_air_buetzers_bag_warmed_a_third_more_slowly_than_the_iron_alone_would() -> None:
    # His figure 9: 31.498 °C + 0.0426 K/s in air, from 15 to 60 s.
    middle = 31.498 + 0.0426 * 37.5
    alone = e.iron_watts(middle, 1.0) / e.FILLING_J_G_K
    assert 1 - 0.0426 / alone == pytest.approx(1 / 3, abs=0.01)


def test_the_patents_first_bag_is_met_and_its_second_gets_too_hot() -> None:
    first, second = _figures(), _figures(air_l_h=3.6)
    assert first.average_c is not None and second.average_c is not None
    assert 18 <= first.warm_h <= 20 and 48 <= first.average_c <= 52 and 55 <= first.peak_c <= 58
    assert PAGE.air_l_h * 8000 / 6000 == pytest.approx(3.6)
    assert round(second.average_c) == 52 and round(second.peak_c) == 65 and round(second.warm_h) == 17
    # Beyond the patent's 60 to 63 °C, almost 4 °C over their middle, and beyond its 14 to 16 h.
    assert 3.5 < second.peak_c - 61.5 < 4 and second.warm_h > 16


def test_less_air_makes_it_cooler_and_longer() -> None:
    little, much = _figures(air_l_h=1.5), _figures(air_l_h=4.0)
    assert round(little.peak_c) == 46 and round(little.warm_h) == 23
    assert round(much.peak_c) == 69 and round(much.warm_h) == 16


def test_in_the_cold_it_does_not_get_going() -> None:
    assert round(_figures(around_c=20.0).peak_c) == 42
    cold = _figures(around_c=0.0)
    assert round(cold.peak_c) == 11 and cold.average_c is None and cold.warm_h == 0


def test_shut_airtight_the_iron_waits_and_the_warm_hours_are_not_lost() -> None:
    run = handwarmer_course(PAGE, (3.0,))
    (at, iron), (later, waits) = handwarmer_moment(run, 3.0), handwarmer_moment(run, 3.0 + 1 / 3)
    assert iron == waits == handwarmer_moment(run, 48.0)[1]
    assert round(100 * (later - 30) / (at - 30)) == 11
    assert f"{later:.1f}" == "32.8" and f"{waits:.1f}" == "17.8"
    # Eight hours' break: as long in all, to a quarter of an hour.
    assert abs(_figures((4.0, 12.0)).warm_h - _figures().warm_h) < 0.25
    # In and out at the same moment changes nothing.
    assert handwarmer_course(PAGE, (5.0, 5.0)) == handwarmer_course(PAGE)


def test_the_heat_that_rusting_gives_is_what_goes_out_and_what_the_bag_holds() -> None:
    run = handwarmer_course(PAGE)
    given = 1000 * e.KJ_PER_G * (run.irons_g[0] - run.irons_g[-1])
    excess = [temp - PAGE.around_c for temp in run.temps_c]
    out = e.loss_w_k(PAGE) * e.STEP_S * (math.fsum(excess) - (excess[0] + excess[-1]) / 2)
    held = PAGE.iron_g * e.FILLING_J_G_K * excess[-1]
    assert given == pytest.approx(out + held, rel=1e-5)


def test_no_setting_of_the_sliders_brings_the_water_to_a_boil() -> None:
    hottest = _figures(iron_g=40.0, air_l_h=4.0, cloth_mm=10.0, around_c=30.0)
    assert hottest.peak_c < 100
    # Little air on much iron: still warm as the clock stops.
    assert handwarmer_course(e.Bag(40.0, 1.0, 9.0, 30.0)).temps_c[-1] > e.WARM_C


def test_the_pad_that_is_charged_again_gives_34_kj() -> None:
    pad = heat_pack.Pad()
    assert pad.mass_kg == 0.15 and round(heatpack_figures(pad).heat_out_j / 1000) == 34


def test_the_page_quotes_its_sources_as_the_checks_have_them() -> None:
    quotes = " ".join(source.quote for case in cases("handwarmer") for source in case.sources)
    for stated in (
        "35 g",
        "60% by weight of iron",
        "20% by weight of water",
        "18-20 hr",
        "48-52° C.",
        "60-63° C.",
        "14-16 hr",
    ):
        assert stated in quotes
    words = WORDS.read_text(encoding="utf-8").replace("\u00a0", " ")
    page = json.loads(words)["experiments"]["handwarmer"]
    # Bützer's scales (222 mg on a bag of 16.6 g) and his own mixture (over 80 °C after some 30 min); the standard's 70 °C.
    assert f"only {222 / 1000:.1f} g" in page["computed"]["scales"] and round(16.628) == 17
    # A bag of that weight with the page's share of iron would bind some 4 g of oxygen.
    assert round(16.628 * e.IRON_SHARE * 0.75 / e.IRON_G_MOL * e.OXYGEN_G_MOL) == 4
    assert "about 4 g heavier" in page["computed"]["scales"]
    assert f"from {e.WARM_C:.0f} °C" in page["computed"]["chosen"]
    assert "over 80 °C" in page["sweet"]["hot"] and "no hotter than 70 °C" in page["model"]["safe"]


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("handwarmer")}
    assert list(found) == ["heat", "oxygen", "hours", "average", "second", "shut"]
    for r in found.values():
        assert abs(r.measured - r.expected) <= r.tolerance * abs(r.expected), r.key
    assert f"{found['heat'].expected:.1f}" == "155.0" and f"{found['oxygen'].expected:.2f}" == "9.02"
    assert f"{found['shut'].expected:.1f}" == "10.9"
    holds = PAGE.iron_g * e.FILLING_J_G_K
    assert f"{holds:.1f}" == "45.0" and f"{e.loss_w_k(PAGE):.3f}" == "0.083"
    assert f"{e.loss_w_k(PAGE) * 1200 / holds:.2f}" == "2.22"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"iron_g": 9.0}, "10 to 40 g"),
        ({"iron_g": math.nan}, "10 to 40 g"),
        ({"air_l_h": 4.1}, "1 to 4 litres"),
        ({"cloth_mm": 3.0}, "4 to 10 mm"),
        ({"around_c": 31.0}, "0 to 30 °C"),
    ],
)
def test_a_bag_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        e.Bag(**change)


def test_a_clock_out_of_bounds_is_refused() -> None:
    for seals in ((-1.0,), (49.0,), (3.0, 2.0), (math.nan,)):
        with pytest.raises(ValueError, match="one after the other"):
            handwarmer_course(PAGE, seals)
    for hours in (-1.0, 48.1, math.nan):
        with pytest.raises(ValueError, match="0 to 48 h"):
            handwarmer_moment(handwarmer_course(PAGE), hours)
    # Nothing left to rust, nothing given.
    assert e.watts(PAGE, 40.0, 0.0) == 0.0
