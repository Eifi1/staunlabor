"""The narrower, the wider (``slit_uncertainty.py``): the figures its page, its
checks and its docs state, the wave behind the slit against Huygens' sum of
strips, the narrowest spot, the bell that reaches Kennard's bound, and the refusals."""

from __future__ import annotations

import cmath
import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import uncertainty as checks
from staunlabor.domain.experiments import slit_uncertainty as e

LIGHT = e.Setup()
THIN = replace(LIGHT, slit_um=100.0)
ELECTRON = e.Setup("electron", 0.6, 1.0)
C70 = e.Setup("c70", 0.07, 1.33)
#: A football: "a mass of 410–450 g" (Wikipedia, "Ball (association football)"); the age of the universe, s.
FOOTBALL_KG = 0.43
UNIVERSE_S = 13.8e9 * 365.25 * 86400
#: Vienna's detector, µm: "the FWHM of the detector response was determined to be D = 10±0.5 µm" (Nairz and others).
DETECTOR_UM = 10.0


def by_strips(number: float, u: float, strips: int = 1500) -> float:
    """Every strip of a slit one wide sends its wave ``exp(iπN(u − v)²)``; their sum, squared, times ``N``."""
    total = sum(cmath.exp(1j * math.pi * number * (u - (i + 0.5) / strips + 0.5) ** 2) for i in range(strips))
    return number * abs(total / strips) ** 2


def test_the_light_begins_as_the_slits_shadow_and_ends_as_a_fan() -> None:
    wide = e.figures(LIGHT)
    assert wide.shadow_um == 2500.0
    assert round(wide.half_um / 1000, 1) == 2.5
    thin = e.figures(THIN)
    assert round(thin.half_um / 1000, 1) == 7.0
    assert thin.shadow_um / 1000 == 0.05
    assert round(thin.dark_um / 1000, 3) == 13.0
    # Fifty times narrower, and the spot nearly three times as wide.
    assert LIGHT.slit_um / THIN.slit_um == 50
    assert 2.7 < thin.half_um / wide.half_um < 2.8
    # Half as wide a slit, twice as wide a spot.
    assert e.figures(replace(THIN, slit_um=200.0)).half_um == pytest.approx(thin.half_um / 2, rel=2e-3)


def test_the_narrowest_spot_lies_between_shadow_and_fan() -> None:
    f = e.figures(LIGHT)
    assert round(f.best_slit_um / 1000, 2) == 1.57
    assert round(f.best_half_um / 1000, 2) == 0.57
    # Tried again: no slit has a narrower one, and it widens all the way to either side.
    tried = [(e.half_strip(n) * math.sqrt(n), n) for n in (1.5 + 0.01 * i for i in range(81))]
    assert min(tried)[1] == pytest.approx(e.BEST_FRESNEL, abs=0.02)
    spots = [e.figures(replace(LIGHT, slit_um=100 * 50 ** (i / 60))).half_um for i in range(61)]
    turn = spots.index(min(spots))
    assert 0 < turn < 60
    assert all(a > b for a, b in pairwise(spots[: turn + 1]))
    assert all(a < b for a, b in pairwise(spots[turn:]))
    # Whatever flies and however far the screen: the spot over √(λL) grows with every wider slit after that.
    scaled = [e.half_strip(n) * math.sqrt(n) for n in (1.9 * 1.05**i for i in range(90))]
    assert all(a < b for a, b in pairwise(scaled))
    assert round(e.half_strip(e.BEST_FRESNEL) * math.sqrt(e.BEST_FRESNEL), 2) == 0.5
    # The spot of the best slit is about a third of the slit: the beam draws together first.
    assert round(f.best_half_um / f.best_slit_um, 2) == 0.36


def test_the_electrons_and_the_molecules_do_the_same_on_a_smaller_scale() -> None:
    electron, c70 = e.figures(ELECTRON), e.figures(C70)
    assert round(electron.wave_m * 1e12) == 50
    assert round(electron.half_um) == 45
    assert round(electron.best_slit_um, 1) == 9.8
    assert round(electron.best_half_um, 1) == 3.5
    assert round(c70.wave_m * 1e12, 1) == 2.4
    assert round(c70.half_um) == 24
    assert round(c70.best_slit_um, 1) == 2.4
    assert round(c70.best_half_um, 1) == 0.9
    assert c70.sideways_m_s is not None
    assert electron.sideways_m_s is not None
    assert round(c70.sideways_m_s * 1000, 1) == 6.8
    assert round(electron.sideways_m_s, -1) == 1210
    assert e.figures(LIGHT).sideways_m_s is None
    # The same angle twice: the speed sideways over the speed ahead, and the wave over the slit.
    assert c70.sideways_m_s / e.C70_M_S == pytest.approx(c70.angle_rad)


def test_slit_times_sideways_momentum_is_h_whatever_flies_and_however_wide() -> None:
    for s in (LIGHT, THIN, ELECTRON, C70, replace(C70, slit_um=3.0)):
        f = e.figures(s)
        momentum = e.H_J_S / f.wave_m
        assert s.slit_um * 1e-6 * momentum * f.angle_rad == pytest.approx(e.H_J_S)
        assert f.dark_um == pytest.approx(f.angle_rad * s.screen_m * 1e6)
        assert f.angle_rad < 7e-3


def test_the_beam_measured_in_vienna_was_about_as_wide() -> None:
    # 43 µm with detector and all behind 70 ± 30 nm; the wave alone at 200 m/s makes 40.
    vienna = next(case for case in checks.CASES if case.key == "vienna")
    assert vienna.expected() == 43.0
    assert "17 µm for the slit width ∆x = 1.4 µm" in vienna.sources[0].quote
    assert round(vienna.measured()) == 40
    # The detector alone is some ten times as wide as the page's narrowest spot of molecules.
    assert DETECTOR_UM / e.figures(C70).best_half_um > 10


@pytest.mark.parametrize("number", [0.01, 0.3, 1.9, 6.0, 25.0, 121.0])
def test_the_wave_is_huygens_sum_of_strips(number: float) -> None:
    for u in (0.0, 0.2, 0.49, 0.5, 0.8, 1.7):
        assert e.brightness(number, u) == pytest.approx(by_strips(number, u), abs=2e-3 * max(1.0, number / 10))


def test_far_away_it_is_the_textbooks_sinc_squared() -> None:
    number = 1e-4
    for turns in (0.0, 0.3, 0.5, 1.0, 1.5, 2.7):
        beta = math.pi * turns
        wanted = (math.sin(beta) / beta) ** 2 if beta else 1.0
        assert e.brightness(number, turns / number) / number == pytest.approx(wanted, abs=1e-3)
    assert e.half_strip(number) * number == pytest.approx(e.FAR_HALF, abs=1e-4)


def test_nothing_is_lost_on_the_way() -> None:
    for number in (0.2, 1.9, 12.0):
        width, end = 0.002, 40.0 / min(1.0, number)
        steps = round(end / width)
        landed = 2 * width * sum(e.brightness(number, (i + 0.5) * width) for i in range(steps))
        assert landed == pytest.approx(1.0, abs=0.01)


def test_the_fresnel_integrals_meet_at_the_turn_and_match_the_plain_sum() -> None:
    before, after = e.fresnel(e.TURN - 1e-9), e.fresnel(e.TURN)
    assert before == pytest.approx(after, abs=1e-7)
    for x in (0.4, 1.0, 2.9, 3.4, 3.6, 6.0):
        n = 20_000
        marks = [((i + 0.5) * x / n) ** 2 * math.pi / 2 for i in range(n)]
        plain = (sum(map(math.cos, marks)) * x / n, sum(map(math.sin, marks)) * x / n)
        assert e.fresnel(x) == pytest.approx(plain, abs=1e-6)
        assert e.fresnel(-x) == (-e.fresnel(x)[0], -e.fresnel(x)[1])


def test_past_the_shadows_number_half_the_slit_is_within_a_hundredth() -> None:
    for i in range(12):
        assert e.half_strip(100.0 + 4 * i) == pytest.approx(0.5, rel=0.01)
    assert e.half_strip(e.SHADOW_FRESNEL + 1) == 0.5


def test_a_beam_begins_with_half_the_slit_and_ends_on_the_screen() -> None:
    found = e.beam(THIN, 10)
    assert len(found) == 11
    assert found[0] == 50.0
    assert found[-1] == pytest.approx(e.figures(THIN).half_um)
    assert found == sorted(found)
    with pytest.raises(ValueError, match="one part or more"):
        e.beam(THIN, 0)


def test_a_sharp_slits_spread_has_no_standard_deviation() -> None:
    # The square of the angle times sinc² is sin²: counted up to twice as far, the sum doubles.
    def upto(turns: int) -> float:
        n = 400 * turns
        return sum(math.sin(math.pi * (i + 0.5) * turns / n) ** 2 for i in range(n)) * turns / n

    assert upto(200) / upto(100) == pytest.approx(2.0)


def test_a_bell_shaped_wave_reaches_kennards_bound() -> None:
    # Fourier's sum of a bell by hand: its spread in place times its spread in wavenumber is one half.
    spread, step = 0.7, 0.02
    xs = [i * step for i in range(-400, 401)]
    ks = [i * 0.05 for i in range(-160, 161)]
    wave = [math.exp(-(x**2) / (4 * spread**2)) for x in xs]
    turned = [abs(sum(w * cmath.exp(-1j * k * x) for w, x in zip(wave, xs, strict=True))) ** 2 for k in ks]
    in_k = math.sqrt(sum(p * k**2 for p, k in zip(turned, ks, strict=True)) / sum(turned))
    assert spread * in_k == pytest.approx(0.5, rel=1e-6)
    # h is about 12.6 times the bound h/4π.
    assert round(4 * math.pi, 1) == 12.6


def test_a_football_is_safe_from_it() -> None:
    speed = e.least_speed_m_s(FOOTBALL_KG, 1e-6)
    assert 1.1e-28 < speed < 1.3e-28
    # Since the Big Bang it would have drifted by less than an atom is wide.
    assert speed * UNIVERSE_S < 1e-10
    for mass, place in ((0.0, 1.0), (1.0, 0.0), (math.nan, 1.0)):
        with pytest.raises(ValueError, match="above naught"):
            e.least_speed_m_s(mass, place)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"traveller": "football"}, "through the slit fly"),
        ({"slit_um": 99.0}, "the slit for light is 100 to 5000"),
        ({"slit_um": 5001.0}, "the slit for light"),
        ({"slit_um": math.nan}, "the slit for light"),
        ({"traveller": "c70"}, "the slit for c70 is 0.07 to 12"),
        ({"screen_m": 0.4}, "the screen stands"),
        ({"screen_m": 3.1}, "the screen stands"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(LIGHT, **change)


def test_every_check_holds_to_its_source() -> None:
    assert len(checks.CASES) == 6
    for case in checks.CASES:
        expected = case.expected()
        assert abs(case.measured() - expected) / expected <= case.tolerance, case.key
        assert e.Setup(**case.setting)
