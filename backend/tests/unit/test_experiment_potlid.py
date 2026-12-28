"""The lid on the pot: every figure the page states, the two pots' courses and what the engine refuses.

The page's port is held to the same engine by ``simulate.test.ts``.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.stovetop_efficiency import (
    AIR_M2_S,
    AIR_PRANDTL,
    DIAMETER_CM,
    FILL_PCT,
    G_M_S2,
    HEAT_W,
    HEIGHT_CM,
    HOLD_C,
    ROOM_C,
    ROOM_HUMIDITY,
    START_C,
    STEEL_EMISSIVITY,
    WATER_EMISSIVITY,
    PotlidFigures,
    Setup,
    course,
    figures,
    latent_j_kg,
    litres,
    losses,
    total_w,
    vapour_pressure_pa,
)

PAGE = Setup()
#: Opadokun's hob: what it drew, W, and the share of it that she takes to reach the pot.
DREW_W = (865.0, 217.0)
REACHES = 0.83
#: What the thesis measured: the lid's gain of time, %; the water lost without and with a lid, g; and the older factors it cites.
SHORTER_PCT = (3.6, 11.7)
LOST_OPEN_G = (833.6, 896.8, 994.6)
LOST_LID_G = (9.2, 7.9, 3.0)
OLDER_TIMES = (2.0, 6.75)
#: What a lid saved at 90 °C in the thesis's own large pot and in Brundrett and Poultney's of 1979 as she reports them, %.
SAVED_PCT = (75, 85)
#: The warmest water of Bower and Saylor's tanks, °C.
MEASURED_TO_C = 43
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/potlid"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_texts_set_what_was_measured_beside_the_model(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["potlid"]
    assert round(100 * (1 - DREW_W[1] / DREW_W[0])) == SAVED_PCT[0]
    # The model's own 85 % and the older measurements'.
    assert words["sweet"]["answer"].count(f"{SAVED_PCT[1]} %") == 2
    assert f"{SAVED_PCT[0]} %" in words["sweet"]["answer"]
    assert f"{MEASURED_TO_C} °C" in words["computed"]["sherwood"]


def test_vapour_that_carries_itself_along_would_raise_the_loss_most_at_98_degrees() -> None:
    """Stefan's factor for a one-way stream, ``ln((1 − x_room)/(1 − x_surface))/(x_surface − x_room)``: left out, and said."""
    room = ROOM_HUMIDITY * vapour_pressure_pa(ROOM_C) / 101325

    def factor(water_c: float) -> float:
        surface = vapour_pressure_pa(water_c) / 101325
        return math.log((1 - room) / (1 - surface)) / (surface - room)

    assert [f"{factor(c):.1f}" for c in (40.0, 90.0, 98.0)] == ["1.0", "1.7", "2.9"]


def at(**values: float) -> PotlidFigures:
    s = replace(PAGE, **values)
    return figures(s, course(s, lid=False), course(s, lid=True))


def test_the_page_starts_with_a_full_enough_pot_in_a_room_of_twenty_degrees() -> None:
    assert (ROOM_C, ROOM_HUMIDITY, START_C) == (20.0, 0.5, 20.0)
    assert litres(PAGE) == pytest.approx(2.83, abs=0.005)
    assert (WATER_EMISSIVITY, STEEL_EMISSIVITY) == (0.95, 0.075)


def test_an_open_pot_at_90_degrees_needs_six_and_a_half_times_the_heat() -> None:
    now = at(minutes=60.0)
    assert round(now.times, 1) == 6.5
    assert (round(now.open.heat_w), round(now.covered.heat_w)) == (386, 59)
    assert round(100 * (1 - now.covered.heat_w / now.open.heat_w)) == 85


def test_the_vapour_takes_four_fifths_of_what_the_open_pot_loses() -> None:
    lost = losses(PAGE, 90.0, lid=False)
    assert (round(lost.vapour), round(lost.top), round(lost.wall)) == (308, 39, 38)
    assert lost.vapour / total_w(lost) == pytest.approx(0.8, abs=0.005)
    assert latent_j_kg(90.0) / 1e6 == pytest.approx(2.28, abs=0.005)
    # In an hour, kilograms.
    assert 3600 * lost.vapour / latent_j_kg(90.0) == pytest.approx(0.49, abs=0.005)


def test_the_vapour_climbs_steeply_with_the_temperature() -> None:
    assert vapour_pressure_pa(40.0) / 1000 == pytest.approx(7.4, abs=0.05)
    assert vapour_pressure_pa(90.0) / 1000 == pytest.approx(70.0, abs=0.5)
    assert round(losses(PAGE, 90.0, lid=False).vapour / losses(PAGE, 40.0, lid=False).vapour) == 16


def test_the_hotter_the_water_the_more_the_lid_brings() -> None:
    assert at(hold_c=40.0).times == pytest.approx(3.0, abs=0.05)
    assert at(hold_c=98.0).times == pytest.approx(7.7, abs=0.05)
    times = [at(hold_c=float(c)).times for c in range(40, 99, 2)]
    assert times == sorted(times)


def test_heating_up_the_lid_saves_a_minute() -> None:
    now = at()
    assert now.open.reach_s is not None
    assert now.covered.reach_s is not None
    assert round(now.open.reach_s / 60, 1) == 12.3
    assert round(now.covered.reach_s / 60, 1) == 11.3
    shorter = 100 * (1 - now.covered.reach_s / now.open.reach_s)
    assert round(shorter) == 8
    assert SHORTER_PCT[0] < shorter < SHORTER_PCT[1]


def test_after_an_hour_the_lid_has_saved_half() -> None:
    now = at(minutes=60.0)
    assert (round(now.open.heat_wh), round(now.covered.heat_wh)) == (563, 283)
    assert now.covered.heat_wh / now.open.heat_wh == pytest.approx(0.5, abs=0.01)


def test_the_large_pot_is_near_what_was_measured() -> None:
    now = at(diameter_cm=28.0, height_cm=24.4, fill_pct=50.0, minutes=83.0)
    assert (round(now.open.heat_w), round(now.covered.heat_w)) == (773, 141)
    assert round(now.times, 1) == 5.5
    assert [round(REACHES * watts) for watts in DREW_W] == [718, 180]
    assert DREW_W[0] / DREW_W[1] == pytest.approx(4.0, abs=0.02)
    assert OLDER_TIMES[0] < now.times < OLDER_TIMES[1]
    # The lid let about a hundredth of the vapour go, on the mean of her three fillings.
    assert sum(LOST_LID_G) / sum(LOST_OPEN_G) == pytest.approx(0.0074, abs=0.0001)
    # Only the forty-five minutes at 90 °C: 21 % below the measured loss.
    kept = 1000 * 2700 * now.open_losses.vapour / latent_j_kg(90.0)
    assert round(100 * (1 - kept / LOST_OPEN_G[1])) == 21


def test_each_course_keeps_the_books_of_heat_and_water() -> None:
    """Steps of a second instead of half a minute give the same pot."""
    kg, t_c, joules, gone, reach = litres(PAGE), START_C, 0.0, 0.0, None
    for second in range(3600):
        lost = losses(PAGE, t_c, lid=False)
        given = PAGE.heat_w if t_c < PAGE.hold_c else total_w(lost)
        t_c = min(PAGE.hold_c, t_c + (given - total_w(lost)) / (kg * 4184.0))
        joules += given
        gone += lost.vapour / latent_j_kg(t_c)
        kg = litres(PAGE) - gone
        if reach is None and t_c >= PAGE.hold_c:
            reach = second + 1
    now = at(minutes=60.0)
    assert reach is not None
    assert now.open.reach_s == pytest.approx(reach, abs=2)
    assert now.open.heat_wh == pytest.approx(joules / 3600, rel=2e-3)
    assert now.open.lost_g == pytest.approx(1000 * gone, rel=5e-3)


def test_a_weak_hob_never_brings_the_open_pot_there() -> None:
    now = at(heat_w=300.0, minutes=90.0)
    assert now.open.reach_s is None
    assert now.covered.reach_s is not None
    assert total_w(now.open_losses) > 300.0
    assert now.open.water_c < 90.0
    assert now.open.heat_w == 300.0


def test_no_setting_boils_a_pot_dry_and_the_lid_always_saves() -> None:
    for wide in DIAMETER_CM:
        for high in HEIGHT_CM:
            s = Setup(HOLD_C[1], wide, high, FILL_PCT[0], HEAT_W[1], 90.0)
            assert course(s, lid=False).lost_g[-1] < 1000 * litres(s)
            for hold in HOLD_C:
                pot = replace(s, hold_c=hold)
                # The weakest hob keeps every covered pot warm: the page has no sentence for one that it does not.
                assert total_w(losses(pot, hold, lid=True)) < HEAT_W[0]
                assert total_w(losses(pot, hold, lid=False)) > total_w(losses(pot, hold, lid=True))


def test_at_the_start_nothing_is_used_yet_and_at_the_end_the_course_ends() -> None:
    now = at()
    assert (now.open.water_c, now.open.heat_wh, now.open.lost_g) == (20.0, 0.0, 0.0)
    assert now.open.heat_w == PAGE.heat_w
    assert at(minutes=90.0).open.heat_wh == pytest.approx(course(PAGE, lid=False).heat_wh[-1])


def test_the_evaporation_check_s_steps_are_as_told() -> None:
    far = (101325 - 1169.5) / (287.05 * 293.15) + 0.0087
    near = (101325 - 70140) / (287.05 * 363.15) + 0.4235
    rayleigh = G_M_S2 * (far - near) / ((far + near) / 2) * 0.2**3 * AIR_PRANDTL / AIR_M2_S**2
    assert rayleigh / 1e7 == pytest.approx(7.8, abs=0.05)
    speed = 0.230 * 0.6 ** (1 / 3) * rayleigh**0.321 * AIR_M2_S / 0.6 / 0.2
    assert speed == pytest.approx(0.0105, abs=0.00005)
    assert math.pi * 0.1**2 == pytest.approx(0.0314, abs=0.0001)


@pytest.mark.parametrize(
    ("values", "says"),
    [
        ({"hold_c": 99.0}, "40 to 98"),
        ({"diameter_cm": 31.0}, "16 to 30"),
        ({"height_cm": 7.0}, "8 to 25"),
        ({"fill_pct": 95.0}, "50 to 90"),
        ({"heat_w": 299.0}, "300 to 2500"),
        ({"minutes": math.nan}, "0 to 90"),
    ],
)
def test_it_refuses_what_the_sliders_do_not_reach(values: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **values)


def test_the_checks_hold_and_read_as_the_page_says() -> None:
    held = {r.key: r for r in results("potlid")}
    assert set(held) == {"heat_open", "heat_lid", "keep_open", "keep_lid", "lost", "vapour"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert round(held["heat_open"].measured) == 1228
    assert round(held["heat_lid"].measured) == 1056
    assert round(held["vapour"].expected) == 311
