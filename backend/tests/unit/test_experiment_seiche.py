"""The lake that rocks: the engine against what its page states.

Every figure in the page's sentences is asserted here: the even lake's 62 minutes
and the two basins' 79 beside the 73 recorded, the Petit-Lac's share of the way
and of the time, the swing with two nodes and the one across, Lake Erie and the
bath, what the wind does, how the swing fades; the equations put back into
themselves; the refusals; and the checks' words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lake_seiche as engine

pytestmark = pytest.mark.unit

GENEVA = engine.Lake()
ERIE = engine.Lake(length_km=388.0, depth_m=19.0)
#: Read in the sources, stated in the prose.
#: Fischer 2012: the seiches along the lake with one node and with two; how high they are on average, cm.
ALONG_MIN, TWO_NODES_MIN = 73, 35
USUAL_CM = (20, 30)
#: Lémaniques 105 (2017), the journal of the Association pour la sauvegarde du Léman: from Morges to Thonon, "10".
ACROSS_MIN = 10
#: Ohio Geological Survey 2011: the wave takes 6 to 12 hours from end to end; the ends differ by up to 16 feet.
ERIE_CROSSING_H = (6, 12)
ERIE_MOST_M = 16 * 0.3048
#: Wikipedia, "Wind setup": the other values of κ.
OTHER_KAPPAS = (2.2e-6, 3.8e-6)


def test_the_page_opens_on_an_even_lake_geneva_after_a_gale():
    f = engine.figures(GENEVA)
    assert (GENEVA.length_km, GENEVA.depth_m, GENEVA.wind_m_s, GENEVA.fade_h) == (72.3, 152.7, 20.0, 24.0)
    assert GENEVA.swing == "wind" and f"{GENEVA.wind_m_s * 3.6:.0f}" == "72"
    assert f"{f.speed_ms:.0f}" == "39" and f"{f.speed_ms * 3.6:.0f}" == "139"
    assert f"{f.period_min:.0f}" == "62" and f"{f.second_min:.0f}" == "31"
    assert f"{f.period_min / 2:.0f}" == "31"
    # Too quick beside the 73 minutes recorded.
    assert f"{1 - f.period_min / ALONG_MIN:.2f}" == "0.15" and f.second_min < TWO_NODES_MIN


def test_the_gale_tilts_lake_geneva_by_only_6_centimetres():
    f = engine.figures(GENEVA)
    assert f"{100 * f.tilt_m:.1f}" == "6.4"
    # Less than the usual seiche at the shore.
    assert 100 * f.tilt_m < USUAL_CM[0] < USUAL_CM[1]
    spread = [f"{100 * f.tilt_m * kappa / engine.KAPPA:.0f}" for kappa in OTHER_KAPPAS]
    assert spread == ["4", "7"]
    # Twice the wind, four times the tilt.
    half = engine.tilt_m(engine.Lake(wind_m_s=10.0))
    assert engine.tilt_m(GENEVA) == pytest.approx(4 * half, rel=1e-12)


def test_the_two_basins_take_79_minutes_and_the_shallow_one_half_of_them():
    petit, grand = engine.BASINS["petit"], engine.BASINS["grand"]
    ways = [engine.there_and_back_min((basin,)) for basin in (petit, grand)]
    both = engine.there_and_back_min((petit, grand))
    assert [f"{way:.0f}" for way in ways] == ["39", "40"]
    assert f"{both:.0f}" == "79" and both == pytest.approx(sum(ways), rel=1e-15)
    assert petit[0] + grand[0] == pytest.approx(GENEVA.length_km, abs=1e-12)
    # A third of the way, half of the time.
    assert f"{petit[0] / GENEVA.length_km:.2f}" == "0.32" and f"{ways[0] / both:.2f}" == "0.49"
    # The recorded time lies between the two reckonings.
    assert engine.figures(GENEVA).period_min < ALONG_MIN < both
    assert [f"{engine.speed_ms(m):.0f}" for _, m in (petit, grand)] == ["20", "41"]


def test_a_strong_wind_on_a_long_shallow_lake_leaves_the_model_behind():
    """The page warns from a tilt of a fifth of the depth on: not at its buttons, but at the sliders' ends."""
    for lake in (GENEVA, ERIE):
        assert engine.tilt_m(lake) < lake.depth_m / 5
    gale = engine.Lake(length_km=388.0, depth_m=19.0, wind_m_s=30.0)
    assert engine.tilt_m(gale) > gale.depth_m / 5
    worst = engine.Lake(engine.LONGEST_KM, engine.SHALLOWEST_M, engine.WILDEST_M_S)
    assert f"{engine.tilt_m(worst):.0f}" == "12" and engine.tilt_m(worst) > worst.depth_m


def test_across_the_lake_it_takes_11_minutes():
    # The widest place of the Grand-Lac and its mean depth.
    across = engine.there_and_back_min(((13.8, 172.0),))
    assert f"{across:.0f}" == "11" and across > ACROSS_MIN


def test_lake_erie_takes_16_hours_and_stands_metres_higher_at_one_end():
    f = engine.figures(ERIE)
    assert f"{f.period_min / 60:.1f}" == "15.8" and f"{f.tilt_m:.1f}" == "2.7"
    assert ERIE_CROSSING_H[0] < f.period_min / 60 / 2 < ERIE_CROSSING_H[1]
    assert f.tilt_m < ERIE_MOST_M and f"{ERIE_MOST_M:.1f}" == "4.9"
    # Five times as long and an eighth as deep: some forty times the tilt.
    assert f"{f.tilt_m / engine.tilt_m(GENEVA):.0f}" == "43"


def test_a_bath_takes_two_seconds():
    bath = 60 * engine.there_and_back_min(((0.0015, 0.2),))
    assert f"{bath:.1f}" == "2.1"
    # Not quite a long wave any more: the full formula of water waves makes it a little slower.
    turn = math.pi * 0.2 / 1.5
    assert f"{bath / math.sqrt(math.tanh(turn) / turn):.1f}" == "2.2"


def test_deeper_water_swings_quicker_and_a_longer_lake_slower():
    f = engine.figures(GENEVA).period_min
    assert engine.figures(engine.Lake(length_km=144.6)).period_min == pytest.approx(2 * f, rel=1e-12)
    assert engine.figures(engine.Lake(depth_m=38.175)).period_min == pytest.approx(2 * f, rel=1e-12)
    # The wind sets the height, not the beat.
    assert engine.figures(engine.Lake(wind_m_s=30.0)).period_min == f


def test_it_swings_23_times_until_it_has_faded_to_a_third():
    assert f"{engine.figures(GENEVA).swings:.0f}" == "23"
    # What the page shows: eight swings, 8.3 h, after which 71 % is left.
    hours = 8 * engine.figures(GENEVA).period_min / 60
    assert f"{hours:.1f}" == "8.3" and f"{math.exp(-hours / GENEVA.fade_h):.2f}" == "0.71"


def test_the_wind_s_tilt_goes_over_to_the_other_shore():
    period = engine.figures(GENEVA).period_min / 60
    tilt = engine.tilt_m(GENEVA)
    # Forty swings give the tilted line to half a hundredth of the tilt, the middle and before the start too.
    for share in (0.0, 0.2, 0.5, 0.9, 1.0):
        assert engine.level_m(GENEVA, share, 0.0) == pytest.approx(tilt * (share - 0.5), abs=0.003 * tilt)
        assert engine.level_m(GENEVA, share, -1.0) == engine.level_m(GENEVA, share, 0.0)
    left, right = (engine.level_m(GENEVA, share, period / 2) for share in (0.0, 1.0))
    assert left > 0.95 * tilt / 2 and right == pytest.approx(-left, rel=1e-9)
    # The middle stands still all along.
    assert max(abs(engine.level_m(GENEVA, 0.5, period * k / 7)) for k in range(30)) < 1e-12
    # The one-node swing makes up most of the start.
    assert f"{8 / math.pi**2:.2f}" == "0.81"


def test_with_two_nodes_both_shores_rise_together():
    lake = engine.Lake(swing="two")
    half = engine.tilt_m(lake) / 2
    assert [engine.level_m(lake, share, 0.0) for share in (0.0, 0.5, 1.0)] == pytest.approx([half, -half, half])
    assert abs(engine.level_m(lake, 0.25, 0.4)) < 1e-12 and abs(engine.level_m(lake, 0.75, 0.4)) < 1e-12


def test_the_level_solves_the_equation_of_long_waves():
    """``η`` from :func:`lake_seiche.level_m` put into ``η_tt + λη_t = c²·η_xx``, for the pure swings."""
    for lake in (engine.Lake(swing="one"), engine.Lake(388.0, 19.0, 25.0, 12.0, "two")):
        dt, dx = 1e-3 * engine.figures(lake).period_min / 60, 1e-3
        fast = engine.speed_ms(lake.depth_m) * 3.6 / lake.length_km
        for share, hours in ((0.1, 0.7), (0.9, 3.0)):
            here = engine.level_m(lake, share, hours)
            late, soon = (engine.level_m(lake, share, hours + d) for d in (dt, -dt))
            near, far = (engine.level_m(lake, share + d, hours) for d in (dx, -dx))
            left = (late - 2 * here + soon) / dt**2 + 2 / lake.fade_h * (late - soon) / (2 * dt)
            assert left == pytest.approx(fast**2 * (near - 2 * here + far) / dx**2, rel=1e-4)


def test_friction_slows_the_swing_by_5_percent_at_the_sliders_ends():
    slowest = engine.figures(engine.Lake(400.0, 10.0, fade_h=12.0)).period_min / 60
    assert f"{slowest:.1f}" == "22.4"
    assert f"{1 / math.sqrt(1 - (slowest / (2 * math.pi * 12)) ** 2):.2f}" == "1.05"
    geneva = engine.figures(GENEVA).period_min / 60
    assert 1 / math.sqrt(1 - (geneva / (2 * math.pi * 24)) ** 2) < 1.0001


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"length_km": 4.0}, "5 to 400 km long"),
        ({"length_km": math.nan}, "5 to 400 km long"),
        ({"depth_m": 301.0}, "10 to 300 m deep"),
        ({"wind_m_s": 0.0}, "5 to 30 m/s"),
        ({"fade_h": 11.0}, "12 to 72 h"),
        ({"swing": "three"}, "one of wind, one, two"),
    ],
)
def test_a_lake_outside_the_sliders_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Lake(**change)


def test_a_place_beside_the_lake_is_refused():
    with pytest.raises(ValueError, match="between the two shores"):
        engine.level_m(GENEVA, 1.1, 0.0)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("seiche")}
    assert list(found) == ["even", "second", "basins", "erie", "matched", "fading"]
    assert f"{found['even'].measured:.1f}" == "62.3"
    assert f"{found['second'].measured:.1f}" == "31.1" and f"{found['second'].expected:.0f}" == "35"
    assert f"{found['basins'].measured:.1f}" == "78.5" and f"{found['basins'].expected:.0f}" == "73"
    assert f"{found['erie'].measured:.2f}" == "2.75"
    assert f"{found['matched'].expected:.1f}" == "77.8"
    assert f"{found['fading'].measured:.2f}" == "-1.41", found["fading"].measured
