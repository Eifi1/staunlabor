"""A telescope as large as the earth, engine and prose: the places as M87 sees them, one pair one wave, the ring's waves
against a Bessel function and a sum over the picture, the raw picture against its definition, CLEAN on a lone point, and
every figure the page's texts give.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import radiodish as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import aperture_synthesis as engine

TWO = ("chile", "spain")
THREE = ("chile", "spain", "mexico")
FOUR = (*THREE, "hawaii")
FIVE = (*FOUR, "arizona")
SIDE = 2 * engine.HALF + 1


def seen(places: tuple[str, ...], hours: float = 12.0, **other: object) -> engine.Figures:
    watch = replace(engine.Watch(places, hours), **other)  # type: ignore[arg-type]
    return engine.figures(watch, engine.picture(watch))


def test_every_check_holds() -> None:
    for result in results("radiodish"):
        assert result.deviation <= result.tolerance, result.key
    assert len(checks.CASES) == 6


def test_the_places_stand_on_the_earth() -> None:
    for x, y, z in engine.PLACES_KM.values():
        assert 6350 < math.sqrt(x * x + y * y + z * z) < 6385


def test_a_day_against_the_stars_brings_every_place_back() -> None:
    for place in engine.PLACES_KM:
        now, later = engine.view(place, 1.0), engine.view(place, 1.0 + 23.9345)
        assert (now.east_km, now.north_km) == pytest.approx((later.east_km, later.north_km), abs=1e-6)


def test_the_earth_carries_the_places_eastward() -> None:
    before, after = engine.view("chile", 4.9), engine.view("chile", 5.1)
    assert after.east_km > before.east_km


def test_the_south_pole_never_sees_m87_and_five_places_do_for_a_good_hour() -> None:
    quarters = [i / 4 for i in range(49)]
    assert max(engine.view("pole", h).height_deg for h in quarters) < -12
    together = [h for h in quarters if all(engine.view(p, h).height_deg >= engine.LOWEST_DEG for p in FIVE)]
    assert (together[0], together[-1]) == (5.25, 6.25)


def test_one_dish_measures_no_wave() -> None:
    alone = seen(("spain",), 3.0)
    assert (alone.seeing, alone.pairs, alone.measured, alone.finest_uas) == (1, 0, 0, None)
    assert alone.likeness == 0
    assert not alone.ring
    assert set(engine.picture(engine.Watch(()))) == {0.0}


def test_two_dishes_at_one_moment_measure_one_wave() -> None:
    """The raw picture is then stripes as far apart as the wavelength over the distance."""
    figures = seen(TWO, 0.0)
    assert figures.measured == 1
    assert figures.finest_uas == pytest.approx(36.6, abs=0.05)
    ((east, north),) = engine.tracks_km(engine.Watch(TWO))
    u, v = engine.per_uas(east, 1.3), engine.per_uas(north, 1.3)
    assert 1 / math.hypot(u, v) == pytest.approx(figures.finest_uas)
    even, odd = engine.strength(u, v, "ring")
    points = engine.picture(engine.Watch(TWO))
    waves = [
        even * math.cos(2 * math.pi * (u * x + v * y)) - odd * math.sin(2 * math.pi * (u * x + v * y))
        for y in (30.0, 0.0, -57.0)
        for x in (60.0, 3.0, -27.0)
    ]
    taken = [points[(engine.HALF - j) * SIDE + engine.HALF - i] for j in (10, 0, -19) for i in (20, 1, -9)]
    scale = waves[0] / taken[0]
    assert taken == pytest.approx([w / scale for w in waves])


def test_the_rings_waves_are_a_bessel_functions() -> None:
    """East by west the ring's lopsidedness cancels: J0 of its girth, faded by the spots' width."""

    def j0(x: float) -> float:
        return sum(math.cos(x * math.sin(math.pi * (i + 0.5) / 400)) for i in range(400)) / 400

    for u in (0.0, 0.005, 0.012, 0.018, 0.03):
        fade = math.exp(-((math.pi * u * engine.SPOT_UAS) ** 2) / (4 * math.log(2)))
        even, odd = engine.strength(u, 0.0, "ring")
        assert even == pytest.approx(fade * j0(math.pi * engine.RING_UAS * u), abs=1e-6)
        assert odd == pytest.approx(0.0, abs=1e-12)


@pytest.mark.parametrize("scene", engine.SCENES)
def test_a_wave_is_the_sum_over_the_sky(scene: str) -> None:
    points = engine.sky(scene)
    axis = [(engine.HALF - i) * engine.PIXEL_UAS for i in range(SIDE)]
    for u, v in ((0.01, 0.02), (-0.03, 0.012)):
        even = odd = 0.0
        for j, y in enumerate(axis):
            for i, x in enumerate(axis):
                angle = 2 * math.pi * (u * x + v * y)
                even += points[j * SIDE + i] * math.cos(angle)
                odd -= points[j * SIDE + i] * math.sin(angle)
        assert engine.strength(u, v, scene) == pytest.approx((even / sum(points), odd / sum(points)), abs=2e-3)


def test_the_sky_is_a_ring_brighter_in_the_south_or_two_spots() -> None:
    ring = engine.sky("ring")
    south, north = ring[(engine.HALF + 7) * SIDE + engine.HALF], ring[(engine.HALF - 7) * SIDE + engine.HALF]
    assert south == pytest.approx(1.0, abs=0.01)
    assert north == pytest.approx(0.6 / 1.4, abs=0.01)
    spots = engine.sky("spots")
    top = spots.index(max(spots))
    # The brighter one in the west, which is right, and north.
    assert top % SIDE > engine.HALF
    assert top // SIDE < engine.HALF


def test_more_dishes_bring_the_ring_out() -> None:
    """The trick's four pictures, a whole night each: 2, 3, 4, 5 dishes; 1, 3, 6, 10 pairs."""
    nights = [seen(places) for places in (TWO, THREE, FOUR, FIVE)]
    assert [n.measured for n in nights] == [26, 81, 132, 250]
    assert [n.ring for n in nights] == [False, False, False, True]
    assert [round(100 * n.likeness) for n in nights] == [23, 31, 39, 63]
    assert [n * (n - 1) // 2 for n in (2, 3, 4, 5)] == [1, 3, 6, 10]
    assert seen(FIVE, 5.5).pairs == 10


def test_the_ring_is_not_called_seen_while_it_drowns_in_stray_light() -> None:
    """Before Hawaii rises the five make a dark middle too, but no ring one could make out."""
    early, late = seen(FIVE, 3.0), seen(FIVE, 5.5)
    assert early.middle < 0 < early.faintest
    assert not early.ring
    assert late.ring


def test_the_five_of_2017_see_as_finely_as_the_paper_says() -> None:
    five = seen(FIVE)
    assert five.longest_km == pytest.approx(10900, abs=50)
    assert five.finest_uas == pytest.approx(24.6, abs=0.05)
    assert five.finest_uas < engine.RING_UAS


def test_cleaning_brings_the_picture_nearer_to_the_sky() -> None:
    clean = seen(FIVE, clean=True)
    assert clean.ring
    assert round(100 * clean.likeness) == 86
    assert min(engine.picture(engine.Watch(FIVE, 12.0, clean=True))) >= 0
    assert min(engine.picture(engine.Watch(FIVE, 12.0))) < 0
    # The points are drawn as wide as the paper's: 20 µas for a finest wave of 24.8.
    width = 24.8 * engine.SOFT
    assert width == pytest.approx(20, abs=0.2)


def test_a_longer_wave_fills_the_ring_in() -> None:
    for clean in (False, True):
        long = seen(FIVE, wave_mm=3.5, clean=clean)
        assert not long.ring
        assert long.finest_uas == pytest.approx(66, abs=0.5)
    assert seen(FIVE, wave_mm=0.87).finest_uas == pytest.approx(16.5, abs=0.05)


def test_one_dish_of_30_m_sees_200000_times_too_coarsely() -> None:
    alone = 1.3e-3 / 30 / engine.MICROARCSEC
    assert alone / 1e6 == pytest.approx(8.9, abs=0.05)
    assert alone / engine.RING_UAS == pytest.approx(210000, rel=0.02)
    # A tennis ball, 6.7 cm, on the moon, 384 400 km away.
    ball = 0.067 / 3.844e8 / engine.MICROARCSEC
    assert ball == pytest.approx(36, abs=0.1)


def test_one_dish_for_the_ring_would_be_half_as_wide_as_the_earth() -> None:
    wide_km = 1.3e-3 / (engine.RING_UAS * engine.MICROARCSEC) / 1000
    assert wide_km / 12742 == pytest.approx(0.50, abs=0.005)


def test_a_pair_that_dwells_counts_no_more_than_one_that_hurries() -> None:
    waves = [(0.01, 0.0), (0.0101, 0.0), (-0.01, 0.0), (0.0, 0.03)]
    assert engine._counted_once(waves) == pytest.approx([1 / 6, 1 / 6, 1 / 6, 1 / 2])


def test_clean_finds_a_lone_point() -> None:
    """The array's answer to a point is its beam; cleaned, a round spot is left where the point stood."""
    tracks = engine.tracks_km(engine.Watch(FIVE, 12.0))
    waves = [(engine.per_uas(e, 1.3), engine.per_uas(n, 1.3)) for e, n in tracks]
    weights = engine._counted_once(waves)
    beam = engine._laid_over(waves, [(w, 0.0) for w in weights], 2 * engine.HALF)
    raw = engine._laid_over(waves, [(w, 0.0) for w in weights], engine.HALF)
    found = engine._cleaned(raw, beam, 20.0)
    middle = engine.HALF * SIDE + engine.HALF
    assert found.index(max(found)) == middle
    assert found[middle] == pytest.approx(1.0, abs=0.04)
    # Half as bright 10 µas away, so between the third and the fourth point.
    assert found[middle + 3] > found[middle] / 2 > found[middle + 4]


@pytest.mark.parametrize(
    "bad",
    [
        {"places": ("chile", "chile")},
        {"places": ("bern",)},
        {"hours": -0.1},
        {"hours": 12.1},
        {"hours": math.nan},
        {"wave_mm": 0.5},
        {"wave_mm": math.inf},
        {"scene": "moon"},
    ],
)
def test_a_bad_setting_is_refused(bad: dict[str, object]) -> None:
    with pytest.raises(ValueError, match="the "):
        engine.Watch(**bad)  # type: ignore[arg-type]
