"""Why thunder rolls (``thunder_roll``): every figure the page ``thunder`` states.

The flash's jags come from a seed, so a flash is the same on every run. Where the
page speaks of what holds on average, hundreds of seeds are drawn here.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.experiments import thunder_figures, thunder_rolled, thunder_strike
from staunlabor.domain.experiments import thunder_roll as t

PAGE = t.Flash()
CLOUD = t.Flash(cloud_m=8000.0)
SEEDS = range(300)


def test_sound_takes_2_9_seconds_a_kilometre_and_light_next_to_nothing() -> None:
    c = t.sound_ms()
    assert round(c) == 343
    assert round(1000 / c, 1) == 2.9
    assert 3000 / c == pytest.approx(8.7, abs=0.05)
    light_s = 3000 / 299_792_458
    assert light_s == pytest.approx(1e-5, rel=0.01)
    assert t.sound_ms(-20) < t.sound_ms(0) == 331.3 < c


def test_the_pages_flash_is_heard_from_8_8_to_17_4_seconds() -> None:
    f = thunder_figures(PAGE)
    assert (round(f.first_s, 1), round(f.last_s, 1), round(f.lasts_s, 1)) == (8.8, 17.4, 8.6)
    assert round(f.length_m / 1000, 1) == 5.5
    assert f.stroke_s * 1000 == pytest.approx(0.06, abs=0.005)
    assert f.lasts_s == pytest.approx(f.last_s - f.first_s)


def test_eight_kilometres_more_in_the_cloud_make_it_27_seconds() -> None:
    assert round(thunder_figures(CLOUD).lasts_s) == 27


def test_a_smooth_upright_flash_thunders_the_shorter_the_farther_it_is() -> None:
    assert round(t.straight_s(200, 0)) == 14
    assert round(t.straight_s(3000, 0), 1) == 8.2
    assert round(t.straight_s(10_000, 0), 1) == 3.3
    lasts = [t.straight_s(d, 0) for d in range(200, 30_001, 200)]
    assert all(b <= a for a, b in pairwise(lasts))


def test_led_away_through_the_cloud_it_rolls_25_seconds_even_from_10_km() -> None:
    assert round(t.straight_s(10_000, 8000)) == 25
    # The nearest point of a run over the listener's head is right above them.
    overhead = t.straight_s(10_000, -12_000) * t.sound_ms()
    assert overhead == pytest.approx(math.hypot(10_000, 5000) - 5000)


def test_over_the_head_the_first_sound_comes_from_the_cloud_not_from_the_strike() -> None:
    f = thunder_figures(t.Flash(distance_m=10_000, cloud_m=-12_000))
    assert f.nearest_m < 0.9 * 10_000
    assert f.nearest_m == pytest.approx(t.TOP_M, abs=t.SWAY_M + t.ROUGH_M)


def test_nothing_is_heard_from_below_fews_parabola() -> None:
    assert round(t.lowest_m(3000)) == 75
    assert round(t.lowest_m(10_000)) == 836
    assert round(t.reach_m(5000) / 1000, 1) == 24.5
    assert t.lowest_m(t.reach_m(5000)) == pytest.approx(5000)
    # The page's own flash at 25 km; another's jags can bring its upper part near enough to be heard.
    silent = thunder_figures(t.Flash(distance_m=25_000))
    assert (silent.heard, silent.lasts_s, silent.first_s) == (0, 0, 0)
    assert t.straight_s(25_000, 0) == 0
    assert thunder_rolled(thunder_strike(t.Flash(distance_m=25_000))).loud == ()


def test_a_piece_pointing_away_is_heard_twice_as_long_as_one_30_degrees_off_across() -> None:
    along = 250 / t.sound_ms()
    assert round(along, 2) == 0.73
    assert round(along * math.sin(math.radians(t.CLAP_DEG)), 2) == 0.36


def test_a_piece_counts_as_across_within_30_degrees() -> None:
    # Level with the listener's eye an upright piece lies across, a level one along.
    assert t._is_across(3000, 0, 3000, 250)
    assert not t._is_across(3000, 0, 3250, 0)
    for lean, across in ((29.0, True), (31.0, False)):
        x, z = math.sin(math.radians(lean)), math.cos(math.radians(lean))
        assert t._is_across(1e6 - x, -z, 1e6 + x, z) is across


def test_claps_press_twice_as_hard_as_the_rumble_on_average() -> None:
    claps: list[float] = []
    rumble: list[float] = []
    for seed in SEEDS:
        thunder = thunder_rolled(thunder_strike(t.Flash(seed=seed)))
        for loud, clap in zip(thunder.loud, thunder.clap, strict=True):
            (claps if clap else rumble).append(loud)
    ratio = (sum(claps) / len(claps)) / (sum(rumble) / len(rumble))
    assert ratio == pytest.approx(2, abs=0.15)


def test_the_channel_is_made_as_the_page_says() -> None:
    channel = thunder_strike(PAGE)
    assert len(channel.pieces) == 20
    for piece in channel.pieces:
        assert piece.z1 - piece.z0 == 250
        assert abs(piece.x1 - piece.x0) <= 200
    spacing = thunder_figures(PAGE).length_m / len(channel.pearls)
    assert spacing == pytest.approx(10, abs=0.3)
    run = thunder_strike(CLOUD).pieces[20:]
    assert len(run) == 32
    assert run[-1].x1 - run[0].x0 == pytest.approx(8000)
    assert all(abs(p.z1 - 5000) <= 200 for p in run)


def test_the_roll_is_the_pearls_energies_tenth_by_tenth() -> None:
    channel = thunder_strike(PAGE)
    thunder = thunder_rolled(channel)
    c = t.sound_ms()
    energies = [
        sum(1 / p.r_m**2 for p in channel.pearls if p.heard and k <= p.r_m / c / 0.1 < k + 1)
        for k in range(thunder.first, thunder.first + len(thunder.loud))
    ]
    most = max(energies)
    assert [math.sqrt(e / most) for e in energies] == pytest.approx(list(thunder.loud))
    assert max(thunder.loud) == 1
    assert thunder.first == math.floor(thunder_figures(PAGE).first_s * 10)


def test_a_new_seed_is_another_flash_and_the_same_seed_the_same() -> None:
    assert thunder_strike(PAGE) == thunder_strike(t.Flash())
    assert thunder_strike(PAGE) != thunder_strike(t.Flash(seed=t.EXHIBIT_SEED + 1))


def test_the_cold_aloft_would_delay_the_sound_from_the_top_by_five_percent() -> None:
    """Straight down from 5 km, the speed falling with the height as Few's air cools."""
    steps = 2000
    slices = ((k + 0.5) * 5000 / steps for k in range(steps))
    delayed = sum(5000 / steps / t.sound_ms(t.AIR_C - t.LAPSE_K_M * z) for z in slices)
    assert delayed / (5000 / t.sound_ms()) == pytest.approx(1.05, abs=0.005)


def test_ten_miles_are_16_kilometres_well_inside_the_models_reach() -> None:
    assert round(10 * 1.609344) == 16
    assert t.reach_m(t.TOP_M) > 16_000


@pytest.mark.parametrize(
    "flash",
    [
        {"distance_m": 100.0},
        {"distance_m": 30_001.0},
        {"distance_m": math.nan},
        {"cloud_m": 12_001.0},
        {"cloud_m": -math.inf},
        {"seed": -1},
        {"seed": 2**32},
        {"seed": 0.5},
    ],
)
def test_a_flash_out_of_bounds_is_refused(flash: dict[str, float]) -> None:
    with pytest.raises(ValueError, match=r"a flash|a seed"):
        t.Flash(**flash)  # type: ignore[arg-type]
