"""The column that stays up (the page ``ashcloud``): the figures its texts state, the climb against finer steps and against the books of
heat it must keep, the fall's edge, the refusals and the check cases."""

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import ashcloud as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import eruption_column as engine
from staunlabor.domain.experiments.eruption_column import Figures, Vent, air, climb, figures

PAGE = Vent()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/ashcloud/de-CH.json"


def _shown(**change: float) -> Figures:
    vent = replace(PAGE, **change)
    return figures(vent, climb(vent))


def _need(**change: float) -> float:
    need = _shown(**change).needed_m_s
    assert need is not None
    return need


def test_the_page_starts_with_el_chichons_column_almost_thirty_kilometres_high() -> None:
    shown = _shown()
    assert (PAGE.rate_kg_s, PAGE.speed_m_s, PAGE.gas_pct, PAGE.heat_c) == (2e8, 350, 4, 850)
    # Folch and others, section 5.1: 1 to 2.3·10⁸ kg/s, and 28 to 32 km from the ash on the ground; Table 4: 350 m/s, 1123 K, 4 %.
    assert 1e8 < PAGE.rate_kg_s < 2.3e8
    assert 28 < shown.top_m / 1000 < 32
    assert round(shown.top_m / 1000, 1) == 29.5
    assert shown.rises
    # Three minutes; the umbrella spreads at 20 km.
    assert round(shown.top_s / 60, 1) == 3.0
    assert shown.level_m is not None
    assert round(shown.level_m / 1000) == 20
    # The same deposit's range of rates gives 25 to 31 km.
    assert [round(_shown(rate_kg_s=rate).top_m / 1000) for rate in (1e8, 2.3e8)] == [25, 31]


def test_the_jet_alone_would_reach_six_kilometres() -> None:
    shown = _shown()
    assert round(shown.throw_m / 1000, 1) == 6.2
    # Its energy is a twentieth of the heat it brings along.
    n = PAGE.gas_pct / 100
    brought = (n * engine.STEAM_HEAT + (1 - n) * engine.ASH_HEAT) * (PAGE.heat_c - 15)
    assert round(100 * PAGE.speed_m_s**2 / 2 / brought) == 5


def test_the_mixture_starts_four_times_as_heavy_as_air_and_floats_with_a_third_of_its_mass_in_air() -> None:
    shown = _shown()
    assert round(shown.vent_ratio, 1) == 4.0
    assert shown.lift_air is not None
    assert shown.lift_m is not None
    assert round(shown.lift_air, 2) == 0.31
    assert round(shown.lift_m, -1) == 610
    # Up to the top it draws in twelve and a half times what came out.
    assert round(shown.air, 1) == 12.5
    # Steam is 4 % of the mass and nearly all of the room.
    room = 0.04 * engine.STEAM_J_KG_K * (850 + engine.ZERO_C_K) / 101_325
    assert room / (room + 0.96 / engine.ASH_KG_M3) > 0.99


def test_the_vent_draws_in_twice_the_fixed_share_and_the_light_column_a_little_less() -> None:
    moments = climb(PAGE)
    assert round(math.sqrt(moments[0].ratio), 1) == 2.0
    assert 0.7 < math.sqrt(min(moment.ratio for moment in moments)) < 1
    said = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["ashcloud"]["model"]["draws"]
    assert "viermal so dicht" in said
    assert "doppelt so viel" in said


def test_where_it_begins_to_float_it_still_rises_fast() -> None:
    # Why the page needs more air than the reckoning by hand: this motion is not heat yet, and it outweighs the climb.
    first = next(moment for moment in climb(PAGE) if moment.ratio < 1)
    assert round(first.speed_m_s, -1) == 260
    assert first.speed_m_s**2 / 2 > 5 * engine.G_M_S2 * first.height_m


def test_a_slower_jet_of_the_same_rate_falls_back() -> None:
    # In whole metres a second, as the page says it: at 104 it rises, at 103 it does not.
    assert math.ceil(_need()) == 104
    assert not _shown(speed_m_s=103).rises
    fallen = _shown(speed_m_s=90)
    assert not fallen.rises
    assert (fallen.lift_m, fallen.lift_air, fallen.level_m) == (None, None, None)
    assert round(fallen.top_m, -1) == 730
    assert round(100 * fallen.air) == 15
    assert _shown(speed_m_s=104).top_m > 30_000


def test_at_a_hundred_metres_a_second_a_little_more_ash_brings_the_column_down() -> None:
    # The trick's picture: 31 km just before the edge, under 2 km just after it.
    before, after = _shown(speed_m_s=100, rate_kg_s=1.65e8), _shown(speed_m_s=100, rate_kg_s=1.75e8)
    assert round(before.top_m / 1000) == 31
    assert round(after.top_m / 1000, 1) == 1.3
    assert before.rises
    assert not after.rises


def test_more_ash_colder_ash_and_less_steam_need_a_faster_jet() -> None:
    assert _need(rate_kg_s=1e9) > _need() > _need(rate_kg_s=1e7)
    assert round(_need(heat_c=700)) == 119
    assert round(_need(heat_c=1200)) == 80
    assert round(_need(gas_pct=1)) == 125
    assert round(_need(gas_pct=6)) == 89
    # A small eruption rises with the slowest jet the page has.
    assert _shown(rate_kg_s=1e6).needed_m_s is None
    # No column of the page needs more than 200 m/s.
    assert _need(rate_kg_s=1e9, gas_pct=1, heat_c=700) < 200


def test_the_needed_speed_parts_rising_from_falling() -> None:
    need = _need()
    assert _shown(speed_m_s=need + 0.01).rises
    assert not _shown(speed_m_s=need - 0.2).rises


def test_sixteen_times_the_rate_is_about_twice_the_height() -> None:
    small, large = _shown(rate_kg_s=1e5), _shown(rate_kg_s=1.6e6)
    assert round(small.top_m / 1000, 1) == 5.5
    assert round(large.top_m / 1000, 1) == 11.4
    # A two-hundredth of the page's start still reaches ten kilometres.
    assert round(_shown(rate_kg_s=1e6).top_m / 1000) == 10


def test_eruptions_rose_a_little_less_on_average() -> None:
    assert round(_shown().usual_m / 1000) == 26
    ratios = [_shown(rate_kg_s=rate).top_m / _shown(rate_kg_s=rate).usual_m for rate in (1e4, 1e5, 1e6, 1e7, 1e8, 1e9)]
    # The model without wind stands 8 to 29 % above the average.
    assert min(ratios) > 1.05
    assert max(ratios) < 1.30


def test_the_entrainment_the_page_takes_matters(monkeypatch: pytest.MonkeyPatch) -> None:
    tops, needs = [], []
    for alpha in (0.07, 0.13):
        monkeypatch.setattr(engine, "ENTRAINMENT", alpha)
        tops.append(round(_shown().top_m / 1000))
        needs.append(round(_need()))
    assert tops == [35, 26]
    assert needs == [119, 93]


def test_finer_steps_change_nothing_that_shows(monkeypatch: pytest.MonkeyPatch) -> None:
    coarse = _shown()
    monkeypatch.setattr(engine, "LONGEST_STEP_M", 5.0)
    fine = _shown()
    assert coarse.top_m == pytest.approx(fine.top_m, abs=2)
    assert coarse.air == pytest.approx(fine.air, rel=1e-4)
    assert coarse.lift_m == pytest.approx(fine.lift_m, abs=5)
    assert coarse.needed_m_s == pytest.approx(fine.needed_m_s, abs=0.2)


def test_the_standard_atmosphere_joins_at_its_layers() -> None:
    for foot, pressure, warm, _ in engine.LAYERS[1:]:
        below = air(foot - 1e-6)
        assert below[0] == pytest.approx(pressure, rel=1e-4)
        assert below[1] == pytest.approx(warm, abs=1e-4)


def test_every_corner_ends_inside_the_atmosphere_the_page_draws() -> None:
    highest = 0.0
    for rate in engine.RATE_KG_S:
        for speed in (*engine.SPEED_M_S, 100.0, 150.0, 200.0):
            for gas in engine.GAS_PCT:
                for heat in engine.HEAT_C:
                    moments = climb(Vent(rate, speed, gas, heat))
                    assert all(later.t_s > sooner.t_s for sooner, later in itertools.pairwise(moments))
                    shown = figures(Vent(rate, speed, gas, heat), moments)
                    assert shown.rises == (shown.level_m is not None)
                    assert math.isfinite(shown.top_s)
                    highest = max(highest, shown.top_m)
    assert highest < 71_000


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"rate_kg_s": 9e3}, "rate_kg_s"),
        ({"speed_m_s": 49}, "speed_m_s"),
        ({"gas_pct": 6.1}, "gas_pct"),
        ({"heat_c": math.nan}, "heat_c"),
    ],
)
def test_it_refuses_what_is_off_the_page(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_hold() -> None:
    held = {result.key: result for result in results("ashcloud")}
    assert set(held) == {case.key for case in checks.CASES}
    for result in held.values():
        assert result.deviation <= result.tolerance, result.key
    assert round(held["density"].expected, 2) == 4.88
    assert round(held["throw"].expected) == 6246
    assert round(held["floats"].expected, 2) == 0.30
    assert round(held["sixteen"].measured, 2) == 2.08
    assert round(held["chichon"].measured, 1) == 31.8
    # 28 km above the sea, on a mountain of 1.2 km.
    assert round(held["chichon"].expected, 1) == 26.8
    assert round(held["average"].expected, 1) == 25.9
    # How far the page lies above each, as the cases say; and the scatter of single eruptions, from the source.
    assert [round(100 * held[key].deviation) for key in ("floats", "chichon", "average")] == [3, 19, 14]
    assert "53% for Equation 1" in held["average"].sources[0].quote
