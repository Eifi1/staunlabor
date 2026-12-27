"""The ruler on the table's edge: every figure the page states, the shape on the edge against the beam's own equation, the
swing without a jump, the refusals."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ruler_buzz as r

pytestmark = pytest.mark.unit

PAGE = r.Ruler()


def tone(**change: float | str) -> float:
    return r.figures(replace(PAGE, **change)).whole.tone_hz


def test_the_page_s_ruler_sounds_at_36_hz_and_half_of_it_four_times_as_high():
    f = r.figures(PAGE)
    assert f"{f.whole.tone_hz:.1f} {f.half.tone_hz:.1f} {f.ratio:.2f}" == "36.1 144.5 4.00"
    # Half as long: eight times as stiff at the tip (3EI/L³), half the mass, and the root of sixteen.
    assert math.sqrt(2**3 * 2) == 4
    assert math.cosh(r.ROOT) * math.cos(r.ROOT) == pytest.approx(-1, abs=1e-12)
    assert f"{r.ROOT**2:.3f}" == "3.516"


def test_held_at_the_edge_steel_swings_fewer_than_20_times_a_second_beyond_20_cm():
    assert tone(length_cm=20.0) > 20 > tone(length_cm=20.2)


def test_beech_nearly_keeps_up_with_steel_and_polystyrene_does_not():
    assert [f"{tone(material=m):.1f}" for m in ("steel", "beech", "polystyrene")] == ["36.1", "29.1", "12.1"]
    (steel, heavy), (beech, light) = r.MATERIALS["steel"], r.MATERIALS["beech"]
    assert f"{steel / beech:.0f} {heavy / light:.0f}" == "17 11"
    assert f"{tone() / tone(material='beech'):.2f}" == "1.24"


def test_a_finger_one_centimetre_back_makes_two_rulers_of_one():
    f = r.figures(replace(PAGE, gap_cm=1.0))
    assert f"{f.whole.up_hz:.1f} {f.whole.down_hz:.1f} {f.whole.tone_hz:.1f}" == "31.7 35.0 33.3"
    assert f"{f.half.tone_hz:.1f} {f.ratio:.1f}" == "123.0 3.7"
    # The share of the energy that goes into overtones at each change.
    assert f"{100 * (1 - f.whole.kept):.1f} {100 * (1 - f.half.kept):.1f}" == "0.1 0.5"
    far = r.figures(replace(PAGE, gap_cm=3.0))
    assert f"{100 * (1 - far.whole.kept):.1f} {100 * (1 - far.half.kept):.1f} {far.ratio:.1f}" == "1.0 3.6 3.2"


def test_on_the_edge_the_ruler_is_a_quarter_of_a_small_gap_longer():
    for gap in (0.05, 0.1):
        longer = r.ROOT / r.down_root(gap / 15) - 1
        assert 15 * longer / gap == pytest.approx(0.25, rel=0.02)


@pytest.mark.parametrize(("length", "gap"), [(15.0, 1.0), (4.0, 3.0), (12.5, 0.5)])
def test_the_ruler_on_the_edge_bends_as_a_beam_must(length: float, gap: float):
    whole = length + gap
    beta = r.down_root(gap / length) / length

    def w(s: float) -> float:
        return r.shape(length, gap, False, min(1.0, s / whole))

    h = 0.004
    # Straight and still under the finger, on the edge, 1 at the tip.
    assert w(0) == pytest.approx(0, abs=1e-12) and abs(w(1e-4)) < 1e-6
    assert w(gap) == pytest.approx(0, abs=1e-12) and w(whole) == pytest.approx(1)
    # As steep and as strongly bent on both sides of the edge.
    bends = [(w(gap + k * h) - 2 * w(gap + (k + 1) * h) + w(gap + (k + 2) * h)) / h**2 for k in (0, -2)]
    assert bends[0] == pytest.approx(bends[1], rel=0.03)
    assert (w(gap + h) - w(gap)) - (w(gap) - w(gap - h)) == pytest.approx(h**2 * bends[0], rel=0.03)
    # Between: w'''' = β⁴·w; at the tip neither moment nor shear.
    at, step = gap + 0.6 * length, 0.05 * length
    fourth = (w(at - 2 * step) - 4 * w(at - step) + 6 * w(at) - 4 * w(at + step) + w(at + 2 * step)) / step**4
    assert fourth == pytest.approx(beta**4 * w(at), rel=0.01)
    moment = (w(whole) - 2 * w(whole - h) + w(whole - 2 * h)) / h**2
    assert abs(moment) < 1e-3 * abs(bends[0])


def test_the_ruler_in_the_air_is_wikipedia_s_shape():
    sigma = (math.cos(r.ROOT) + math.cosh(r.ROOT)) / (math.sin(r.ROOT) + math.sinh(r.ROOT))

    def wikipedia(z: float) -> float:
        return math.cosh(z) - math.cos(z) + sigma * (math.sin(z) - math.sinh(z))

    for along in (0.0, 0.3, 0.7, 1.0):
        assert r.shape(15, 1, True, along) == pytest.approx(wikipedia(r.ROOT * along) / wikipedia(r.ROOT))
        assert r.shape(15, 0, False, along) == r.shape(15, 0, True, along)


def test_the_swing_starts_below_and_never_jumps():
    m = r.figures(replace(PAGE, length_cm=8.0, gap_cm=3.0)).half
    assert r.swing(m, 0) == -1
    dt = 1 / m.tone_hz / 1000
    tips = [r.swing(m, k * dt) for k in range(5000)]
    fastest = 2 * math.pi * m.down_hz * dt
    assert max(abs(b - a) for a, b in pairwise(tips)) <= fastest * 1.001
    # Below the plane for half a swing of the one, above it for half a swing of the other.
    below = sum(1 for tip in tips[:1000] if tip < 0) / 1000
    assert below == pytest.approx(m.tone_hz / m.down_hz / 2, abs=0.003)


def test_from_a_gap_of_one_centimetre_the_first_upper_arc_reaches_higher_than_the_start():
    def top(length: float, gap: float) -> float:
        m = r.figures(replace(PAGE, length_cm=length, gap_cm=gap)).whole
        return max(r.swing(m, k / 400 / m.tone_hz) for k in range(401))

    assert all(top(length, gap) > 1 for length in (8.0, 15.0, 20.0, 25.0) for gap in (1.0, 2.0, 3.0))
    # Nearer the edge the swing fades faster than the arc gains.
    assert top(15.0, 0.2) < 1


def test_without_a_gap_the_swing_is_a_plain_fading_cosine():
    m = r.figures(PAGE).whole
    for t in (0.003, 0.02, 0.1):
        plain = -math.cos(2 * math.pi * m.tone_hz * t) * math.exp(-math.pi * m.tone_hz * t / 50)
        assert r.swing(m, t) == pytest.approx(plain)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"length_cm": 7.9}, "8 to 25 cm"),
        ({"thickness_mm": 3.1}, "0.5 to 3 mm"),
        ({"gap_cm": math.nan}, "0 to 3 cm"),
        ({"material": "lead"}, "steel, beech"),
    ],
)
def test_refuses_what_is_no_ruler(change: dict[str, float | str], says: str):
    with pytest.raises(ValueError, match=says):
        r.figures(replace(PAGE, **change))


def test_refuses_a_place_and_a_time_that_are_none():
    with pytest.raises(ValueError, match="between"):
        r.shape(15, 1, True, 1.1)
    with pytest.raises(ValueError, match="letting go"):
        r.swing(r.figures(PAGE).whole, -1)


def test_the_checks_hold():
    rows = {row.key: row for row in results("rulerbuzz")}
    assert set(rows) == {"tone", "half", "thick", "beech", "edge", "round"}
    assert all(row.deviation <= row.tolerance for row in rows.values())
    said = {key: f"{rows[key].expected:.1f}" for key in ("tone", "beech", "edge", "round")}
    assert said == {"tone": "36.1", "beech": "87.4", "edge": "35.5", "round": "33.3"}
