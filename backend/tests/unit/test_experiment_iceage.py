"""The beat of the ice ages' engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: 1950 (478 W/m² at 65°
north, the nearest point at 282°); the light's swing over 800,000 years, 434 to 557, and
what one change alone makes of it (39, 33, 43); the tilt's and the path's ends; the
year's light on the most stretched path; the cool and the warm button; the ice's lag; the
beats of the light and of the mud, and what a held direction does to them; the later table
of Berger and Loutre, row by row; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import iceage_figures
from staunlabor.domain.experiments import milankovitch_cycles as engine
from staunlabor.domain.experiments.milankovitch_series import MUD, MUD_STEP_KA, ORBIT_TERMS, TILT_TERMS, TURN_TERMS

pytestmark = pytest.mark.unit

#: Berger and Loutre (1991), insol91.jun: June's light at 60° north, W/m² for a sun of 1360, every
#: 40,000 years, and the year the page is farthest off it.
TABLE_60N = {0: 475.95, -40: 494.47, -80: 510.44, -120: 470.05, -160: 473.06, -200: 527.54, -240: 520.08}
TABLE_60N |= {-280: 462.66, -320: 471.07, -360: 488.11, -400: 467.02, -440: 478.99, -480: 486.23, -520: 467.43}
TABLE_60N |= {-560: 496.4, -600: 529.85, -640: 485.58, -680: 458.55, -720: 480.15, -760: 474.61, -800: 476.56}
TABLE_60N |= {-297: 497.9}


def at(at_ka: float, moves: str = "all") -> engine.Figures:
    return iceage_figures(engine.Setup(at_ka, 65.0, moves))


def past(moves: str) -> tuple[float, ...]:
    """The light at 65° north over the 800,000 years to 1950."""
    return engine.light_record(65.0, moves)[:801]


def swing(moves: str) -> float:
    return max(past(moves)) - min(past(moves))


def test_in_1950_65_north_gets_478_w_m2_at_midsummer_the_earth_nearest_to_the_sun_in_january():
    now = at(0.0)
    assert f"{now.light_w_m2:.0f}" == "478" and now.over_today_pct == 0.0
    assert f"{now.path.nearest_deg:.0f}" == "282" and f"{now.path.eccentricity:.4f}" == "0.0167"
    assert f"{now.path.tilt_deg:.1f}" == "23.4" and f"{now.june_gm:.0f}" == "152"
    # 12° past the December solstice (270°): early January.
    assert 270 + 10 < now.path.nearest_deg < 270 + 15
    for moves in engine.MOVES:
        assert at(0.0, moves) == now, "in 1950 every setting is the same"


def year_light(eccentricity: float) -> float:
    """``1/√(1 − e²)``: the whole earth's light in a year against a circle's of the same mean distance."""
    return 1 / math.sqrt(1 - eccentricity * eccentricity)


def test_the_light_swings_between_434_and_557_and_one_change_alone_makes_39_33_or_43():
    assert f"{min(past('all')):.0f}" == "434" and f"{max(past('all')):.0f}" == "557"
    assert [f"{swing(moves):.0f}" for moves in ("tilt", "turn", "shape")] == ["39", "33", "43"]


def test_the_tilt_runs_from_22_0_to_24_5_degrees_and_the_path_never_past_0_053():
    paths = [engine.path_at(engine.FIRST_KA + k) for k in range(801)]
    assert f"{min(p.tilt_deg for p in paths):.1f}" == "22.0" and f"{max(p.tilt_deg for p in paths):.1f}" == "24.5"
    most = max(p.eccentricity for p in paths)
    assert f"{most:.3f}" == "0.053"
    assert f"{100 * (year_light(most) - 1):.2f}" == "0.14"
    assert f"{100 * (((1 + most) / (1 - most)) ** 2 - 1):.1f}" == "23.6"
    assert engine.path_at(-595.0).eccentricity == most


def test_the_year_s_light_is_the_mean_of_one_over_the_distance_squared():
    """Over equal times: ``dt = R² dθ/(…)``, so ``1/R²`` averaged is ``1/√(1 − e²)`` of a circle's."""
    e, steps = 0.05, 20_000
    total = 0.0
    for k in range(steps):
        anomaly = 2 * math.pi * (k + 0.5) / steps
        # The eccentric anomaly's step in time is (1 − e·cos E), the distance too.
        total += 1 / (1 - e * math.cos(anomaly))
    assert total / steps == pytest.approx(year_light(e), rel=1e-9)


def test_the_cold_button_shows_a_dim_summer_and_much_ice_the_warm_one_a_bright_summer_and_little():
    cold, warm = at(-22.0), at(-126.0)
    assert f"{cold.light_w_m2:.0f}" == "465" and f"{cold.over_today_pct:.1f}" == "-2.7" and cold.ice_word == "much"
    assert f"{warm.light_w_m2:.0f}" == "542" and f"{warm.over_today_pct:.1f}" == "13.4" and warm.ice_word == "little"
    assert cold.june_gm > 152 and warm.june_gm < 145
    assert at(engine.START_KA).ice_word == "little" and at(-70.0).ice_word == "between"


def test_the_summer_light_s_latest_low_point_was_24_000_years_ago_the_most_ice_18_000():
    last = {-k: at(float(-k)) for k in range(61)}
    light = {t: shown.light_w_m2 for t, shown in last.items()}
    # A low point, and the latest: dimmer than the time before it and than all that followed, with none between.
    assert light[-24] < light[-25] and all(light[-24] < light[t] for t in range(-23, 1))
    assert not any(light[t - 1] > light[t] < light[t + 1] for t in range(-23, 0))
    # Not the dimmest of the last ice age: 72,000 years ago it was darker.
    assert at(-72.0).light_w_m2 < light[-24]
    assert max(last, key=lambda t: last[t].mud or 0.0) == -18


def test_the_mud_is_a_straight_line_between_its_values_and_knows_nothing_ahead():
    assert len(MUD) == 401 and MUD_STEP_KA * (len(MUD) - 1) == -engine.FIRST_KA
    assert engine.mud_at(0.0) == 3.23 and engine.mud_at(-18.0) == 5.02
    assert engine.mud_at(-1.0) == pytest.approx((3.23 + 3.18) / 2)
    assert engine.mud_at(-800.0) == 4.68
    assert (min(MUD), max(MUD)) == (315, 508)
    ahead = at(50.0)
    assert ahead.mud is None and ahead.ice is None and ahead.ice_word == "none"


def peaks(periods: tuple[float, ...], strengths: tuple[float, ...]) -> list[float]:
    """The periods that swing more than their neighbours, the strongest first."""
    found = [
        (strengths[k], periods[k])
        for k in range(1, len(periods) - 1)
        if strengths[k - 1] < strengths[k] > strengths[k + 1]
    ]
    return [period for _, period in sorted(found, reverse=True)]


def test_the_summers_beat_at_19_to_24_and_41_thousand_years_the_ice_most_at_some_hundred():
    beats = engine.beats()
    assert sorted(round(p) for p in peaks(beats.periods_ka, beats.light)[:4]) == [19, 22, 24, 41]
    strongest = beats.periods_ka[beats.mud.index(1.0)]
    assert f"{strongest:.0f}" == "95" and 800 / strongest == pytest.approx(8.4)
    # At the ice's own beat the light has 4 % of its strongest.
    assert f"{100 * beats.light[beats.mud.index(1.0)]:.0f}" == "4"
    assert round(peaks(beats.periods_ka, beats.mud)[1]) == 41
    # The drawn frame: "100" stands on the ice's peak, not beside it.
    near = [s for p, s in zip(beats.periods_ka, beats.light, strict=True) if 90 <= p <= 110]
    assert max(near) < 0.06


def test_with_the_direction_of_1950_held_the_light_would_beat_at_95_000_years_as_it_is_it_hardly_does():
    period = 1000 / 10.5
    assert f"{engine.beat(past('shape'), 1.0, period):.1f}" == "9.5"
    assert f"{engine.beat(past('all'), 1.0, period):.1f}" == "0.8"


def test_a_plain_swing_is_found_with_its_own_strength():
    swing_of_3 = tuple(400 + 3 * math.sin(2 * math.pi * k / 40 + 1) for k in range(801))
    assert engine.beat(swing_of_3, 1.0, 40.0) == pytest.approx(3, rel=0.005)
    assert engine.beat(swing_of_3, 1.0, 100.0) < 0.01


def test_the_strongest_swing_of_the_tilt_takes_41_000_years_and_the_kept_terms_are_10_19_and_5():
    assert (len(TILT_TERMS), len(ORBIT_TERMS), len(TURN_TERMS)) == (10, 19, 5)
    assert round(360 * 3600 / TILT_TERMS[0][1], -1) == 41_000
    assert f"{engine.TILT_MIDDLE_DEG:.1f}" == "23.3" and f"{engine.TURN_ARCSEC:.1f}" == "50.4"


def test_the_june_light_at_60_north_keeps_within_2_percent_of_the_table_of_1991():
    for at_ka, table in TABLE_60N.items():
        light = engine.figures(engine.Setup(float(at_ka), 60.0)).light_w_m2
        assert light * 1360 / engine.SUN_W_M2 == pytest.approx(table, rel=0.02), at_ka


def test_the_light_formula_gives_the_table_s_light_for_the_table_s_own_path():
    # orbit91's rows for 1950 and 116,000 years before; its angle is 180° less than the page's.
    for row, table in (((0.017236, 101.37, 23.446), 475.95), ((0.043988, 92.71, 22.52), 440.20)):
        path = engine.Path(row[0], row[2], row[1] + 180)
        assert engine.light_w_m2(path, 60.0) * 1360 / engine.SUN_W_M2 == pytest.approx(table, abs=0.01)


def test_the_formula_holds_at_the_equator_and_at_the_pole():
    path = engine.path_at(0.0)
    base = engine.SUN_W_M2 * engine.nearness(path) ** 2
    tilt = math.radians(path.tilt_deg)
    assert engine.light_w_m2(path, 0.0) == pytest.approx(base * math.cos(tilt) / math.pi, rel=1e-12)
    assert engine.light_w_m2(path, 90.0) == pytest.approx(base * math.sin(tilt), rel=1e-12)


def test_the_engine_refuses_what_the_page_cannot_set():
    for at_ka in (-801.0, 101.0, math.nan):
        with pytest.raises(ValueError, match="the time runs"):
            engine.Setup(at_ka)
    for lat in (-1.0, 91.0, math.nan):
        with pytest.raises(ValueError, match="the latitude is"):
            engine.Setup(0.0, lat)
    with pytest.raises(ValueError, match="what changes"):
        engine.Setup(0.0, 65.0, "moon")
    for record, step, period in (((1.0, 2.0), 1.0, 5.0), ((1.0, 2.0, 3.0), 0.0, 5.0), ((1.0, 2.0, 3.0), 1.0, 0.0)):
        with pytest.raises(ValueError, match="a beat needs"):
            engine.beat(record, step, period)


def test_the_checks_find_what_their_words_say():
    found = {r.key: r for r in results("iceage")}
    assert list(found) == ["june_1950", "cool", "warm", "stretched", "tilt_beat", "ice_beat"]
    # "0.4 % more", "0.6 % less".
    assert f"{100 * (found['cool'].measured / found['cool'].expected - 1):.1f}" == "0.4"
    assert f"{100 * (found['warm'].measured / found['warm'].expected - 1):.1f}" == "-0.6"
    assert f"{found['tilt_beat'].measured:.1f}" == "40.8" and f"{found['ice_beat'].measured:.0f}" == "95"
    assert f"{found['stretched'].measured:.3f}" == "1.236"
