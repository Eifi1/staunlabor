"""The noise wall's engine against what its page says.

Every figure in the page's catalogue sentences is asserted here: the detour of 53 cm behind the page's wall and what each
octave loses by it; the lorry's loudest octave before and behind the wall; what the wall takes from the engine, the tyres
and a whole road in dB(A); a third metre and a sixth; the ear on the balcony; the road administration's rule of thumb; how
far light gets into the shadow; and the refusals.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import noisewall_figures
from staunlabor.domain.experiments import sound_barrier_wall as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()


def test_the_way_over_the_wall_is_53_cm_longer():
    assert engine.Setup("lorry", 80.0, 3.0, 8.0, 20.0, 1.6) == PAGE
    f = noisewall_figures(PAGE)
    assert f"{f.detour_m:.2f}" == "0.53" and f"{f.sight_m:.2f}" == "0.49"
    over, straight = engine.ways_m(PAGE)
    assert f"{over:.2f}" == "28.58" and f"{straight:.2f}" == "28.04"
    assert over - straight == pytest.approx(f.detour_m)


def test_the_hum_keeps_a_seventh_and_the_hiss_a_hundredth():
    f = noisewall_figures(PAGE)
    assert [f"{loss:.1f}" for loss in f.losses_db] == ["8.4", "10.3", "12.7", "15.3", "18.1", "20.0", "20.0", "20.0"]
    assert f"{1 / 10 ** (-f.losses_db[0] / 10):.0f}" == "7"
    assert 10 ** (-f.losses_db[6] / 10) == pytest.approx(0.01)
    # Before the wall 1000 Hz is the loudest octave, behind it 63 Hz.
    behind = [level - loss for level, loss in zip(f.source_db, f.losses_db, strict=True)]
    assert f.source_db.index(max(f.source_db)) == 4 and behind.index(max(behind)) == 0
    assert f"{f.source_db[0]:.0f} {f.source_db[4]:.0f} {behind[0]:.0f} {behind[4]:.0f}" == "108 109 100 91"


def test_weighted_as_the_ear_hears_the_tyres_lose_hardly_more_than_the_engine():
    f = noisewall_figures(PAGE)
    assert f"{f.taken_db:.1f} {f.engine_taken_db:.1f} {f.tyres_taken_db:.1f}" == "17.4 17.2 17.5"
    # Because the tyres, too, are loudest at a thousand hertz; the engine's deepest octave stands far over theirs.
    tyres, motor = engine.tyres_db(PAGE), engine.engine_db(PAGE)
    assert tyres.index(max(tyres)) == 4
    assert f"{motor[0] - tyres[0]:.0f}" == "16"
    # Heard without the weighting the difference is there.
    taken = [
        engine.total_db(part) - engine.total_db([x - loss for x, loss in zip(part, f.losses_db, strict=True)])
        for part in (motor, tyres)
    ]
    assert f"{taken[0]:.0f} {taken[1]:.0f}" == "11 16"


def test_a_whole_road_loses_less_and_a_real_wall_less_again():
    f = noisewall_figures(PAGE)
    assert f"{f.road_taken_db:.1f}" == "13.8" and f.road_taken_db < f.taken_db
    # The road administration's rule: 5 dB at the line of sight and 1.5 dB for each metre more.
    assert f"{5 + 1.5 * (PAGE.wall_m - f.sight_m):.1f}" == "8.8"
    # Finer angles move no octave by a tenth of a decibel and the sum by less than half of one.
    over, straight = engine.ways_m(PAGE)
    fine = [0.0] * 8
    for k in range(4000):
        along = straight * math.tan((k + 0.5) / 4000 * math.pi / 2)
        detour = math.hypot(over, along) - math.hypot(straight, along)
        for i, hz in enumerate(engine.BANDS_HZ):
            fine[i] += 10 ** (-engine.loss_db(detour, 343 / hz) / 10) / 4000
    losses = [-10 * math.log10(x) for x in fine]
    assert losses == pytest.approx(engine.road_losses_db(over, straight, 1.0), abs=0.1)
    assert engine.taken_db(f.source_db, losses) == pytest.approx(f.road_taken_db, abs=0.05)


def test_the_first_metres_do_most():
    taken = [noisewall_figures(replace(PAGE, wall_m=h)).taken_db for h in (1.0, 2.0, 3.0, 4.0, 6.0, 8.0)]
    assert taken == sorted(taken)
    assert [f"{x:.1f}" for x in taken] == ["7.5", "13.6", "17.4", "19.2", "19.9", "20.0"]


def test_who_looks_over_the_wall_hears_almost_everything():
    f = noisewall_figures(replace(PAGE, ear_m=12.0))
    assert f.detour_m < 0 and f.sight_m > PAGE.wall_m
    assert f"{f.taken_db:.1f}" == "1.2"
    # Close under the line of sight the deep sound still loses something, the high sound nothing.
    assert f.losses_db[0] > 4 and f.losses_db[7] == 0.0
    # From a balcony close by nothing is lost at all.
    assert noisewall_figures(replace(PAGE, ear_m=12.0, behind_m=3.0)).taken_db == 0.0


def test_the_formula_starts_at_4_8_db_and_ends_a_twentieth_of_a_wave_into_the_light():
    assert f"{engine.loss_db(0.0, 1.0):.1f}" == "4.8"
    assert engine.loss_db(-0.05, 1.0) == pytest.approx(0.0, abs=1e-12) and engine.loss_db(-1.0, 1.0) == 0.0
    # Held at 20 dB, from a detour of 2.4 waves on.
    assert engine.loss_db(97 / 40, 1.0) == pytest.approx(20.0) and engine.loss_db(9.0, 1.0) == 20.0
    assert f"{97 / 40:.1f}" == "2.4"


def test_the_detours_that_leave_a_hundredth():
    waves = [343 / 63, 343 / 1000, 343 / 8000, engine.LIGHT_M]
    assert f"{waves[0]:.1f} {100 * waves[1]:.0f} {100 * waves[2]:.1f}" == "5.4 34 4.3"
    detours = [97 / 40 * wave for wave in waves]
    assert f"{detours[0]:.0f} {100 * detours[1]:.0f} {100 * detours[2]:.0f}" == "13 83 10"
    assert f"{1e6 * detours[3]:.1f}" == "1.3"
    # The hum's wave is ten million times as long as the light's.
    assert waves[0] / waves[3] == pytest.approx(1e7, rel=0.02)
    assert f"{noisewall_figures(PAGE).light_mm:.0f}" == "14"


def test_the_table_is_read_at_70_km_h_and_the_tyres_catch_up_with_speed():
    slow, fast = replace(PAGE, speed_kmh=30.0), PAGE
    at_table = replace(PAGE, speed_kmh=70.0)
    assert engine.tyres_db(at_table) == list(engine.TABLE["lorry"][0])
    assert engine.engine_db(at_table) == list(engine.TABLE["lorry"][2])

    def weighted(levels: list[float]) -> float:
        return engine.total_db([x + w for x, w in zip(levels, engine.A_WEIGHT_DB, strict=True)])

    assert weighted(engine.engine_db(slow)) > weighted(engine.tyres_db(slow))
    assert weighted(engine.engine_db(fast)) < weighted(engine.tyres_db(fast))


@pytest.mark.parametrize("vehicle", ["lorry", "car"])
@pytest.mark.parametrize("wall_m", engine.WALL_M)
@pytest.mark.parametrize("behind_m", engine.BEHIND_M)
def test_at_the_sliders_ends_the_wall_takes_between_nothing_and_20_db(vehicle, wall_m, behind_m):
    for ear_m in engine.EAR_M:
        for road_m in engine.ROAD_M:
            f = noisewall_figures(engine.Setup(vehicle, 80.0, wall_m, road_m, behind_m, ear_m))
            for taken in (*f.losses_db, f.taken_db, f.engine_taken_db, f.tyres_taken_db, f.road_taken_db):
                assert -1e-9 <= taken <= engine.MOST_DB + 1e-9
            assert (f.detour_m >= 0) == (wall_m >= f.sight_m)
            # In the shadow a higher octave never loses less, in the light never more.
            assert f.losses_db == sorted(f.losses_db, reverse=f.detour_m < 0)


@pytest.mark.parametrize(
    "bad",
    [
        {"vehicle": "tram"},
        {"speed_kmh": 29.0},
        {"wall_m": 0.5},
        {"road_m": 15.0},
        {"behind_m": 2.0},
        {"ear_m": 13.0},
        {"wall_m": math.nan},
    ],
)
def test_what_the_page_does_not_offer_is_refused(bad):
    with pytest.raises(ValueError):
        engine.Setup(**bad)


def test_the_check_cases_hold():
    assert [r.key for r in results("noisewall")] == ["touch", "chart", "tanh", "lorry", "rule", "light"]
    assert all(r.deviation <= r.tolerance for r in results("noisewall"))
    by_key = {r.key: r for r in results("noisewall")}

    def off(key: str) -> str:
        return f"{by_key[key].measured - by_key[key].expected:.1f}"

    assert f"{by_key['touch'].measured:.2f}" == "4.77"
    assert f"{by_key['chart'].expected:.1f} {off('chart')}" == "14.9 0.4"
    assert f"{by_key['tanh'].expected:.1f} {off('tanh')}" == "12.1 0.6"
    assert f"{by_key['lorry'].expected:.0f}" == "108"
    assert f"{by_key['rule'].expected:.1f}" == "8.8" and 0.5 < by_key["rule"].deviation < 0.6
    assert f"{by_key['light'].expected:.1f}" == "13.7" and f"{97 / 40 * 0.55:.2f}" == "1.33"
