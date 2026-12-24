"""Two lights, one movement: the engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: movement from 31 to 178 ms
and best at 83 in the model, beside the 30, 180 and 56 the Würzburg archive gives for
Wertheimer; nothing for two lights at once; 5.6 to 32 pictures a second, a film's 42 ms a
picture and the 83 to 100 ms of ten to twelve; the pause that shrinks from 43 ms to an
overlap of 28 as the flashes grow from 40 to 150 ms; the trick's three delays; at most two
flashes in a second; the closed forms against the two lags stepped; the refusals; and the
checks' figures.
"""

from __future__ import annotations

import math
from itertools import pairwise
from typing import Any

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import apparent_motion as m

pytestmark = pytest.mark.unit

#: Wikipedia, "Frame rate": "The human visual system can process 10 to 12 images per second and
#: perceive them individually, while higher rates are perceived as motion"; sound film's 24.
SINGLE_PICTURES_PER_S, FILM_PER_S = (10, 12), 24


def _of(**changed: Any) -> m.FlashFigures:
    return m.figures(m.Flashes(**changed))


def test_the_page_starts_in_the_middle_of_the_movement():
    f = m.Flashes()
    assert (f.delay_ms, f.flash_ms, f.cell_ms) == (80.0, 40.0, 80.0)
    g = m.figures(f)
    assert g.seen == "moves" and g.pause_ms == 40.0 and f"{100 * g.strength:.0f}" == "100"


def test_movement_is_seen_from_31_to_178_ms_and_best_at_83():
    g = _of()
    assert [f"{v:.0f}" for v in (g.from_ms, g.until_ms, g.best_ms)] == ["31", "178", "83"]
    assert m.WERTHEIMER_MS == (30.0, 56.0, 180.0) and m.SEEN == 2 / 3


def test_wertheimer_s_three_intervals_fall_into_the_model_s_three_stages():
    assert [_of(delay_ms=s).seen for s in m.WERTHEIMER_MS] == ["together", "moves", "after"]
    # But the model's best is half as long again as his.
    assert f"{_of().best_ms / m.WERTHEIMER_MS[1]:.1f}" == "1.5"
    assert f"{100 * _of(delay_ms=56.0).strength:.0f}" == "93"


def test_the_trick_s_three_delays_give_nothing_all_and_a_quarter():
    shares = [f"{100 * _of(delay_ms=s).strength:.0f}" for s in (0.0, 80.0, 300.0)]
    assert shares == ["0", "100", "25"]
    assert [_of(delay_ms=s).seen for s in (0.0, 80.0, 300.0)] == ["together", "moves", "after"]


def test_the_model_s_window_is_5_6_to_32_pictures_a_second_and_a_film_lies_in_it():
    g = _of()
    assert f"{1000 / g.until_ms:.1f}" == "5.6" and f"{1000 / g.from_ms:.0f}" == "32"
    assert f"{1000 / FILM_PER_S:.0f}" == "42"
    assert [f"{1000 / n:.0f}" for n in SINGLE_PICTURES_PER_S] == ["100", "83"]
    assert _of(delay_ms=1000 / FILM_PER_S).seen == "moves"
    assert _of(delay_ms=125.0).per_second == 8.0 and _of(delay_ms=0.0).per_second is None


def test_longer_flashes_want_a_shorter_pause_and_then_an_overlap():
    pauses = [_of(flash_ms=float(d)).best_ms - d for d in range(20, 201, 10)]
    assert all(a > b for a, b in pairwise(pauses))
    assert f"{_of().best_ms - 40:.0f}" == "43"
    assert f"{_of(flash_ms=150.0).best_ms - 150:.0f}" == "-28"


def test_a_slower_cell_wants_a_longer_delay_and_a_short_flash_its_own_time():
    best = [_of(cell_ms=float(c)).best_ms for c in range(20, 201, 20)]
    assert all(a < b for a, b in pairwise(best))
    # Short flashes: S goes as s·e^(−s/τ), most at s = τ.
    assert _of(flash_ms=5.0).best_ms == pytest.approx(80.0, rel=1e-3)
    short = m.Flashes(flash_ms=5.0)
    for s in (20.0, 160.0, 320.0):
        law = (s * math.exp(-s / 80)) / (80 * math.exp(-1))
        assert m.signal_ms(short, s) / m.signal_ms(short, 80.0) == pytest.approx(law, rel=2e-3)


def test_the_closed_form_is_the_detector_stepped():
    """``τ·y' = x − y``, ``τ·z' = y − z`` at both places, the products summed over the pass."""
    for f in (m.Flashes(), m.Flashes(30.0, 100.0, 50.0), m.Flashes(300.0, 20.0, 120.0), m.Flashes(0.0)):
        h, n = 0.25, int(4 * (f.delay_ms + f.flash_ms + 15 * f.cell_ms))
        total = sum(h * (a - b) for a, b in (m.halves(f, (k + 0.5) * h) for k in range(n)))
        assert m.signal_ms(f, f.delay_ms) == pytest.approx(total, abs=1e-3)
        y = z = 0.0
        for k in range(1200):
            x = float((k + 0.5) * h < f.flash_ms)
            middle = y + h / 2 * (x - y) / f.cell_ms
            z += h * (middle - (z + h / 2 * (y - z) / f.cell_ms)) / f.cell_ms
            y += h * (x - middle) / f.cell_ms
        assert m._eye(f, 300.0) == pytest.approx((y, z), abs=1e-4)


def test_the_other_way_round_gives_the_opposite():
    f = m.Flashes()
    for s in (10.0, 80.0, 250.0):
        assert m.signal_ms(f, -s) == pytest.approx(-m.signal_ms(f, s))


def test_the_best_delay_is_the_best_and_the_limits_lie_at_two_thirds():
    for f in (m.Flashes(), m.Flashes(flash_ms=200.0, cell_ms=20.0), m.Flashes(flash_ms=20.0, cell_ms=200.0)):
        g = m.figures(f)
        most = m.signal_ms(f, g.best_ms)
        assert all(m.signal_ms(f, float(s)) <= most for s in range(0, 2001, 5))
        assert m.signal_ms(f, g.from_ms) == pytest.approx(m.SEEN * most)
        assert m.signal_ms(f, g.until_ms) == pytest.approx(m.SEEN * most)
        assert 0 < g.from_ms < g.best_ms < g.until_ms


def test_no_second_holds_more_than_two_flashes():
    for s in (0.0, 80.0, 400.0):
        for d in (20.0, 200.0):
            f = m.Flashes(delay_ms=s, flash_ms=d)
            starts = [k * m.figures(f).pass_ms + at for k in range(4) for at in (0.0, s)]
            assert all(sum(a <= t <= a + 1000 for t in starts) <= 2 for a in starts)


def test_the_lights_shine_for_their_flash_and_then_a_dark_second():
    f = m.Flashes()
    assert [m.lit(f, t) for t in (0.0, 39.9, 40.0, 80.0, 119.9, 120.0, 1119.0)] == [
        (True, False),
        (True, False),
        (False, False),
        (False, True),
        (False, True),
        (False, False),
        (False, False),
    ]
    assert m.lit(m.Flashes(delay_ms=0.0), 10.0) == (True, True) and m.figures(f).pass_ms == 1120.0


def test_the_engine_refuses_what_no_pair_of_lights_can_be():
    for changed, words in (
        ({"delay_ms": -1.0}, "the second light comes"),
        ({"delay_ms": math.nan}, "the second light comes"),
        ({"flash_ms": 0.0}, "a light shines"),
        ({"cell_ms": 501.0}, "the cell remembers"),
    ):
        with pytest.raises(ValueError, match=words):
            m.Flashes(**changed)
    with pytest.raises(ValueError, match="at most 2000 ms"):
        m.signal_ms(m.Flashes(), 2001.0)
    with pytest.raises(ValueError, match="the time is a number"):
        m.halves(m.Flashes(), math.inf)
    with pytest.raises(ValueError, match="the time runs"):
        m.lit(m.Flashes(), -1.0)


def test_the_six_checks_hold_and_say_what_their_words_state():
    found = {r.key: r for r in results("phi")}
    assert list(found) == ["together", "after", "movement", "nothing", "stepped", "long_flash"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False] * 3 + [True] * 3
    assert [r.expected for r in list(found.values())[:4]] == [30.0, 180.0, 56.0, 0.0]
    assert f"{100 * found['stepped'].expected:.0f}" == f"{100 * found['stepped'].measured:.0f}" == "66"
    assert found["long_flash"].expected == -28.0
