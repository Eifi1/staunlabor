"""The glasses' engine against the physics its page states.

Every figure in the page's sentences is asserted here: bare glass of 1.52 throws 4.26 % back, a quarter wave of magnesium fluoride, 99.6 nm,
leaves 1.26 % of the green and 1.3 % of the daylight, 2.20 % at 400 nm and 1.60 % at 700; the ideal index 1.23 leaves nothing; titanium
dioxide makes a mirror of 33.9 %; the bounces summed one by one; RP Photonics' tables; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import antireflection as engine
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM

pytestmark = pytest.mark.unit

PAGE = engine.Setup()


def laid(layer: float, waves: float = 0.25, glass: float = 1.52) -> engine.Setup:
    """The page's glass with a layer ``waves`` green waves thick, to a tenth of a nanometre, as its slider has it."""
    return engine.Setup(layer, round(waves * 550 / layer, 1), glass)


def percent(share: float, digits: int = 2) -> str:
    return f"{100 * share:.{digits}f}"


def share_at(s: engine.Setup, nm: float) -> float:
    return abs(engine.reflected(s, nm)) ** 2


def test_bare_glass_throws_4_26_per_cent_back_of_every_colour():
    f = engine.figures(PAGE)
    assert f.does == "bare" and PAGE.thickness_nm == 0
    for share in (f.share, f.bare, f.visible, f.mean, *f.rgb):
        assert percent(share) == "4.26"
    assert f.behind == 0 and f.first + f.second_re == pytest.approx(-0.52 / 2.52, rel=1e-12)


def test_a_quarter_wave_of_magnesium_fluoride_is_99_6_nm_and_leaves_1_26_per_cent():
    assert f"{engine.figures(PAGE).quarter_nm:.1f}" == "99.6"
    s = laid(1.38)
    f = engine.figures(s)
    # A ten-thousandth of a millimetre.
    assert s.thickness_nm == 99.6 and round(s.thickness_nm * 1e-6, 4) == 1e-4
    assert f.does == "less" and percent(f.share) == "1.26" and percent(f.visible) == "1.30"
    assert f"{f.behind:.2f}" == "0.50"
    # The front's wave is the stronger, so the second cancels only part of it.
    assert abs(f.first) > math.hypot(f.second_re, f.second_im) and f.first < 0 < f.second_re
    # What does not come back goes through: 98.7 % of the daylight instead of 95.7.
    assert percent(1 - f.visible, 1) == "98.7" and percent(1 - f.bare, 1) == "95.7"


def test_the_rest_is_violet_blue_and_red_outweigh_green():
    s = laid(1.38)
    assert [percent(share_at(s, nm)) for nm in (400, 550, 700)] == ["2.20", "1.26", "1.60"]
    red, green, blue = engine.figures(s).rgb
    assert blue > red > green
    red, green, blue = engine.figures(laid(1.233)).rgb
    assert blue > red > green


def test_without_a_layer_the_two_waves_are_in_step_only_below_the_glass_s_index():
    for layer, in_step in ((1.38, True), (1.51, True), (1.53, False), (2.4, False)):
        f = engine.figures(engine.Setup(layer, 0.0))
        assert f.second_im == pytest.approx(0, abs=1e-12) and (f.first * f.second_re > 0) == in_step
        assert f.first + f.second_re == pytest.approx(-0.52 / 2.52, rel=1e-12)


def test_the_ideal_index_is_the_root_of_the_glass_s_and_leaves_nothing():
    assert f"{PAGE.glass_n**0.5:.2f}" == "1.23" and f"{engine.figures(PAGE).ideal_n:.4f}" == "1.2329"
    f = engine.figures(laid(1.233))
    assert f.does == "gone" and percent(f.share) == "0.00" and percent(f.visible) == "0.06"
    # Magnesium fluoride fits glass of 1.90 almost exactly.
    dense = engine.figures(laid(1.38, glass=1.9))
    assert dense.does == "gone" and f"{dense.ideal_n:.2f}" == "1.38" and percent(dense.bare) == "9.63"


def test_a_layer_denser_than_the_glass_mirrors():
    f = engine.figures(laid(2.4))
    assert f.does == "more" and percent(f.share, 1) == "33.9"
    assert f.first < 0 and f.second_re < 0
    # At no colour and no thickness does it throw back less than the bare glass; one between air and glass never more.
    for d in range(0, 401, 10):
        for nm in range(400, 701, 20):
            assert share_at(engine.Setup(2.4, d), nm) >= f.bare - 1e-12
            assert share_at(engine.Setup(1.38, d), nm) <= f.bare + 1e-12


def test_half_a_wave_changes_nothing_nor_does_a_layer_of_the_glass_s_own_index():
    half = engine.figures(laid(1.38, 0.5))
    assert half.does == "same" and percent(half.share) == "4.26" and f"{half.behind:.2f}" == "1.00"
    own = engine.figures(engine.Setup(1.52, 80.0))
    assert own.does == "same" and percent(own.visible) == "4.26"
    # At three quarters of a wave as little as at one.
    three = share_at(engine.Setup(1.38, 0.75 * 550 / 1.38), 550)
    assert three == pytest.approx(share_at(engine.Setup(1.38, 0.25 * 550 / 1.38), 550), rel=1e-9)


@pytest.mark.parametrize("s", [laid(1.38), engine.Setup(1.38, 40.0), engine.Setup(2.4, 130.0, 1.9, 450.0)])
def test_the_closed_sum_is_the_bounces_one_by_one(s: engine.Setup):
    n, g = s.layer_n, s.glass_n
    a, b = (1 - n) / (1 + n), (n - g) / (n + g)
    turn = cmath.exp(4j * math.pi * n * s.thickness_nm / s.wave_nm)
    # In through the front, off the glass, out again, or once more off the front from inside, −a.
    total, inside = complex(a), (2 / (1 + n)) * (2 * n / (n + 1)) * b * turn
    for _ in range(80):
        total += inside
        inside *= -a * b * turn
    assert engine.reflected(s, s.wave_nm) == pytest.approx(total, rel=1e-12)
    f = engine.figures(s)
    assert abs(complex(f.first + f.second_re, f.second_im)) ** 2 == pytest.approx(f.share, rel=1e-12)


def test_rp_photonics_tables_come_out():
    # Its Table 1: index, uncoated and with magnesium fluoride, per cent.
    for glass, bare, coated in ((1.77, 7.7, 0.13), (1.79, 8.0, 0.09), (1.84, 8.7, 0.03)):
        f = engine.figures(laid(1.38, glass=glass))
        assert 100 * f.bare == pytest.approx(bare, abs=0.06) and 100 * f.share == pytest.approx(coated, abs=0.006)
    # Its case study's best single layer: 94 nm of 1.40, 1.69 % on average over 420 to 680 nm; its glass's index varies, ours does not.
    best = engine.Setup(1.40, 94.0)
    mean = sum(share_at(best, nm) for nm in range(420, 681)) / 261
    assert 100 * mean == pytest.approx(1.69, abs=0.05)


def test_the_daylight_is_81_wavelengths_and_the_mean_61():
    assert len(WAVELENGTHS_NM) == 81 and (WAVELENGTHS_NM[0], WAVELENGTHS_NM[-1]) == (380, 780)
    assert engine.DAYLIGHT_K == 5778.0
    s = laid(1.38)
    shares = [share_at(s, nm) for nm in range(400, 701, 5)]
    assert len(shares) == 61 and engine.figures(s).mean == pytest.approx(sum(shares) / 61, rel=1e-12)


def test_the_engine_refuses_what_the_page_cannot_set():
    for change, words in (
        ({"layer_n": 1.0}, "layer's index"),
        ({"layer_n": math.nan}, "layer's index"),
        ({"glass_n": 2.0}, "glass's index"),
        ({"thickness_nm": -0.1}, "thickness"),
        ({"wave_nm": 399.0}, "wavelength"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("noglare")}
    assert list(found) == ["bare", "coated", "average", "ideal", "half", "mirror"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert [f"{r.expected:.2f}" for r in found.values()] == ["4.00", "1.26", "1.50", "0.00", "4.26", "33.92"]
    assert f"{found['half'].expected:.3f}" == "4.258"
    thick = [f"{r.setting['thickness_nm']:.1f}" for r in found.values()]
    assert thick == ["0.0", "99.6", "99.6", "111.5", "199.3", "57.3"]
