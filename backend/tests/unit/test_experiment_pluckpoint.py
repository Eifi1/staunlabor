"""The plucked and touched string's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the metre of string at
110 Hz; plucked in the middle the 2nd, 4th … 16th partials missing; the finger in
the middle, which takes the fundamental to 1/e in 22 ms where the string alone
takes 2 s; the silence wherever one touches the string at the point plucked; the
octave, the twelfth and the double octave at 220, 330 and 440 Hz; the finger a
hundred-and-twentieth beside the third, which takes the third partial in 3.7 s; the
light finger's formula against the dashpot's exact solution, to 1.2 % and 3 cents;
the drawn string against the plucked string's own shape; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import cmath
import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import plucked_string
from staunlabor.domain.experiments import touched_string as engine

pytestmark = pytest.mark.unit

GRID = [k / 120 for k in range(6, 115)]
MIDDLE = engine.Setup()


def test_plucked_in_the_middle_every_second_partial_is_missing():
    assert MIDDLE.pluck_at == MIDDLE.touch_at == 0.5 and engine.PARTIALS == 16
    string = plucked_string.PluckedString()
    assert (string.length_m, string.tension_n, string.density_kg_m) == (1.0, 121.0, 0.0025)
    assert plucked_string.HEIGHT_M == 0.005
    f = engine.figures(MIDDLE)
    assert f.fundamental_hz == pytest.approx(110, rel=1e-12)
    assert f.missing == (2, 4, 6, 8, 10, 12, 14, 16)
    # The odd ones pull as 1, 1/3, 1/5 …
    now = engine.levels(MIDDLE, 0.0, 0.0)
    assert [now[n - 1] for n in (1, 3, 5, 15)] == pytest.approx([1, 1 / 3, 1 / 5, 1 / 15], rel=1e-12)
    # At a third every third one is missing, at a quarter every fourth.
    assert engine.figures(engine.Setup(1 / 3, 0.5)).missing == (3, 6, 9, 12, 15)
    assert engine.figures(engine.Setup(1 / 4, 0.5)).missing == (4, 8, 12, 16)


def test_touched_where_it_was_plucked_the_string_falls_silent():
    f = engine.figures(MIDDLE)
    assert f.spared == f.missing and f.left == () and f.tone_hz is None
    assert f.left_share < 1e-9
    # Everywhere: the partials the finger spares there are the ones the pluck left out there.
    for at in GRID:
        same = engine.figures(engine.Setup(at, at))
        assert same.left == () and same.spared == same.missing, at
    # Near an end it takes the finger longer: the fundamental has hardly any swing there.
    assert engine.figures(engine.Setup(0.05, 0.05)).left_share > 0.4


def test_the_finger_takes_the_fundamental_in_22_ms_the_string_alone_in_2_s():
    assert f"{1000 * engine.figures(MIDDLE).fundamental_fades_s:.0f}" == "22"
    assert engine.kept(MIDDLE, 2.0, 0.0)[0] == pytest.approx(math.exp(-1), rel=1e-12)
    # A fall to 1/e is one to 37 %.
    assert f"{100 * math.exp(-1):.0f}" == "37"
    assert engine.GRIP == 0.2 and engine.RESTS_S == 0.5
    # A partial with a node under the finger dies away as if there were none.
    under, free = engine.kept(MIDDLE, 1.0, 1.0), engine.kept(MIDDLE, 1.0, 0.0)
    assert under[1::2] == free[1::2] and max(under[::2]) < 1e-15


def test_the_octave_the_twelfth_and_the_double_octave():
    octave = engine.figures(engine.Setup(1 / 4, 1 / 2))
    assert octave.left == (2, 6, 10, 14) and octave.tone_hz == pytest.approx(220, rel=1e-12)
    twelfth = engine.figures(engine.Setup(1 / 4, 1 / 3))
    assert twelfth.left == (3, 6, 9, 15) and twelfth.tone_hz == pytest.approx(330, rel=1e-12)
    double = engine.figures(engine.Setup(1 / 3, 1 / 4))
    assert double.left == (4, 8, 16) and double.tone_hz == pytest.approx(440, rel=1e-12)
    # Plucked in the middle a touch at a quarter silences it too, a touch at a third does not.
    assert engine.figures(engine.Setup(1 / 2, 1 / 4)).left == ()
    assert engine.figures(engine.Setup(1 / 2, 1 / 3)).left == (3, 9, 15)


def test_nothing_is_left_exactly_where_the_pluck_s_part_divides_the_finger_s():
    parts = [(p, d) for d in range(2, 11) for p in range(1, d) if math.gcd(p, d) == 1 and 0.05 <= p / d <= 0.95]
    for (p, e), (q, d) in itertools.product(parts, parts):
        f = engine.figures(engine.Setup(p / e, q / d))
        assert f.missing == tuple(range(e, 17, e)) and f.spared == tuple(range(d, 17, d))
        assert (f.left == ()) == (d % e == 0), (p, e, q, d)
        assert f.tone_hz is None or f.tone_hz == pytest.approx(d * 110, rel=1e-12)
        assert not f.left or f.slowest == d


def test_a_hundred_and_twentieth_beside_the_third_the_third_partial_still_rings():
    beside = 41 / 120
    f = engine.figures(engine.Setup(1 / 4, beside))
    assert f.spared == () and f.slowest == 3 and f.tone_hz is None
    assert f"{1 / engine.damping_per_s(3, beside):.1f}" == "3.7"
    assert f"{1000 / engine.damping_per_s(1, beside):.0f}" == "29"
    # 8 mm off; by itself the partial falls to 37 % in 0.67 s, long before.
    assert f"{1000 * (beside - 1 / 3):.0f}" == "8"
    assert engine.kept(engine.Setup(0.25, beside), 2 / 3, 0.0)[2] == pytest.approx(math.exp(-1), rel=1e-12)
    # Two partials damped alike to a last bit: the lower one is named.
    assert engine.figures(engine.Setup(1 / 4, 3 / 20)).slowest == 7
    assert engine.damping_per_s(7, 3 / 20) == pytest.approx(engine.damping_per_s(13, 3 / 20), rel=1e-9)


def _exact(n: int, at: float) -> complex:
    """The ``n``-th free swing of the string with the dashpot, in ``v/L``: the
    root of ``sinh s + g·sinh(sφ)·sinh(s(1 − φ)) = 0`` next to the free string's
    ``iπn``, by Newton. The string is straight at both ends and has a kink of the
    finger's force ``R·v`` at ``φ``."""

    def f(s: complex) -> complex:
        return cmath.sinh(s) + engine.GRIP * cmath.sinh(s * at) * cmath.sinh(s * (1 - at))

    s = complex(-engine.GRIP * math.sin(n * math.pi * at) ** 2, n * math.pi)
    for _ in range(50):
        s -= f(s) * 2e-6 / (f(s + 1e-6) - f(s - 1e-6))
    assert abs(f(s)) < 1e-9
    return s


def test_the_light_finger_s_formula_is_right_to_1_2_percent_and_3_cents():
    off, cents = 0.0, 0.0
    for n, at in itertools.product(range(1, 17), GRID):
        s = _exact(n, at)
        rate = engine.damping_per_s(n, at)
        if rate > 0.5:
            off = max(off, abs(-s.real * 220 / rate - 1))
        else:
            assert abs(-s.real * 220 - rate) < 0.05
        cents = max(cents, 1200 * abs(math.log2(s.imag / (n * math.pi))))
    assert 0.011 < off < 0.012 and 2.5 < cents < 3


def test_the_drawn_string_is_the_plucked_string_s_shape_and_rests_under_the_finger():
    pluck = plucked_string.Pluck(at=0.25)
    setup = engine.Setup(0.25, 1 / 3)
    for xi, cycles in itertools.product((0.1, 0.25, 0.4, 0.8), (0.0, 0.13, 0.5)):
        # Sixteen partials miss the corners by less than a tenth of the height.
        assert engine.shape_m(setup, xi, cycles, 0.0, 0.0) == pytest.approx(
            plucked_string.place_m(pluck, xi, cycles), abs=4e-4
        )
    # Half a second under the finger: three bellies, still at the thirds.
    bellies = [engine.shape_m(setup, xi, 0.0, 0.5, 0.5) for xi in (1 / 6, 1 / 2, 5 / 6)]
    assert bellies[0] > 0 > bellies[1] and bellies[2] > 0
    for xi in (0.0, 1 / 3, 2 / 3, 1.0):
        assert abs(engine.shape_m(setup, xi, 0.2, 0.5, 0.5)) < 1e-9


def test_the_engine_refuses_what_no_finger_can_do():
    for bad in (0.04, 0.96, math.nan):
        with pytest.raises(ValueError, match=r"0\.05 to 0\.95"):
            engine.Setup(pluck_at=bad)
        with pytest.raises(ValueError, match=r"0\.05 to 0\.95"):
            engine.Setup(touch_at=bad)
    for since, touched in ((1.0, 1.1), (1.0, -0.1), (1.0, math.nan)):
        with pytest.raises(ValueError, match="naught to all"):
            engine.kept(MIDDLE, since, touched)
    with pytest.raises(ValueError, match="between the bridge"):
        engine.shape_m(MIDDLE, 1.1, 0.0, 0.0, 0.0)


def test_the_six_checks_hold_and_are_the_figures_their_words_state():
    found = {r.key: r for r in results("pluckpoint")}
    assert list(found) == ["middle", "third", "twelfth", "quarter", "power", "passes"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert found["middle"].expected == found["third"].expected == 0
    assert f"{found['twelfth'].expected:.0f}" == "330" and f"{found['quarter'].expected:.0f}" == "440"
    assert f"{found['power'].expected:.0f}" == "33"
    assert found["middle"].measured < 1e-9
    # The energy falls twice as fast as the swing; the fundamental passes the finger 220 times a second.
    assert f"{2 * found['power'].expected:.0f}" == "66"
    assert plucked_string.wave_speed_m_s(plucked_string.PluckedString()) == pytest.approx(220, rel=1e-12)
    # R = 0.2 · 0.55 N·s/m = 0.11 N·s/m.
    assert f"{0.2 * math.sqrt(121 * 0.0025):.2f}" == "0.11"
    assert f"{found['passes'].expected:.2f}" == "44.15" and f"{found['passes'].measured:.2f}" == "44.00"
