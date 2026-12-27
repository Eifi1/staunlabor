"""The head that flies over the disc (``harddisk``): every figure its page states, the averages against chance and against a sum
over all pairs, and what the engine refuses."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hard_disk as e

#: H. Wong's measurements of the drive: the blocks on the innermost track (his table), the turns from the middle block to the
#: outermost track, and by how many per cent the accesses grow in number on the outer tenth.
WONG_INNER_BLOCKS = 1546
WONG_OUTWARDS_TURNS = 2.42
WONG_TENTH_PERCENT = 55.0


def _figures(pieces: int = 1000, used: float = 100.0, height: float = 3.0) -> e.DiskFigures:
    return e.figures(e.Setup(pieces, used, height))


def _near(value: float, stated: float, digits: int) -> None:
    """The page prints ``stated`` with so many digits after the point."""
    assert round(value, digits) == stated


def test_a_piece_is_found_in_fourteen_milliseconds() -> None:
    shown = _figures()
    _near(shown.swing_ms, 9.5, 1)
    _near(shown.wait_ms, 4.2, 1)
    _near(shown.find_ms, 14.0, 0)
    assert shown.find_ms == shown.swing_ms + shown.wait_ms
    # 120 turns a second.
    assert pytest.approx(120) == 1000 / e.TURN_MS


def test_a_hundredth_of_the_way_still_costs_a_sixth_of_the_time() -> None:
    _near(e.swing_ms(1.0), 17.3, 1)
    _near(e.swing_ms(0.5), 11.8, 1)
    _near(e.swing_ms(0.01), 2.8, 1)
    # The formula as the page writes it.
    for way, by_hand in ((0.05, 0.8 + 19.5 * math.sqrt(0.05)), (0.5, 6.2 + 11.1 * 0.5)):
        assert e.swing_ms(way) == pytest.approx(by_hand, abs=0.02)
    assert e.swing_ms(0.0) == 0.0
    # The two parts meet, and the line reaches 19 % of the way in one turn.
    assert e.swing_ms(e.BEND - 1e-12) == pytest.approx(e.swing_ms(e.BEND), abs=1e-6)
    assert e.swing_ms(0.19) == pytest.approx(e.TURN_MS)


def test_a_thousand_pieces_take_eighteen_times_as_long_as_one() -> None:
    whole, torn, crumbs = _figures(1), _figures(1000), _figures(20_000)
    _near(whole.total_s, 0.79, 2)
    _near(torn.total_s, 14.4, 1)
    _near(torn.total_s / whole.total_s, 18.0, 0)
    _near(crumbs.total_s, 274.0, 0)
    assert whole.total_s == whole.together_s == torn.together_s
    _near(100 * torn.searching, 95.0, 0)
    _near(100 * whole.searching, 2.0, 0)
    assert crumbs.searching > 0.99
    # A piece is 100 kB; it is read in less than a millisecond.
    _near(torn.read_ms, 0.8, 1)


def test_at_fifty_seven_pieces_searching_takes_as_long_as_reading() -> None:
    even = _figures().even_pieces
    _near(even, 57.0, 0)
    _near(100 / even, 1.8, 1)
    assert _figures(57).searching == pytest.approx(0.5, abs=0.002)


def test_ten_pieces_change_little_and_from_a_thousand_on_the_time_goes_with_the_pieces() -> None:
    assert _figures(10).total_s < 1.2 * _figures(1).total_s
    for pieces in (1000, 2000):
        assert 9 < _figures(10 * pieces).total_s / _figures(pieces).total_s < 10


def test_a_short_way_helps_little_for_the_half_turn_stays() -> None:
    _near(_figures(used=10).find_ms, 7.9, 1)
    _near(100 * (_figures().find_ms / _figures(used=50).find_ms - 1), 22.0, 0)
    tenth = 100 * (_figures().find_ms / _figures(used=10).find_ms - 1)
    _near(tenth, 73.0, 0)
    assert tenth > WONG_TENTH_PERCENT
    _near(_figures(1000, 10).total_s, 8.5, 1)
    assert all(_figures(used=u).find_ms > 4.1 + e.SETTLE_MS for u in (1, 2, 5))


def test_the_signal_fades_with_the_height() -> None:
    for height, percent in ((1.0, 88.0), (3.0, 67.0), (10.0, 27.0)):
        _near(100 * _figures(height=height).signal, percent, 0)
    _near(100 * _figures(height=50.0).signal, 0.13, 2)


def test_the_small_and_the_fast() -> None:
    _near(e.BIT_NM, 24.0, 0)
    # Four surfaces share the tracks.
    _near((e.OUTER_MM - e.INNER_MM) * 1e6 / (e.TRACKS / 4), 130.0, -1)
    speeds = [2 * math.pi * r / 1000 * 120 * 3.6 for r in (e.INNER_MM, e.OUTER_MM)]
    _near(speeds[0], 48.0, 0)
    _near(speeds[1], 124.0, 0)
    # Bits under the head in a second, on the outermost track.
    _near(e.OUTER_BLOCKS * 512 * 8 * 120 / 1e9, 1.4, 1)


def test_the_tracks_hold_the_whole_drive() -> None:
    mean = e.BLOCKS / e.TRACKS
    _near(mean, 2287.0, 0)
    _near(2 * mean - e.OUTER_BLOCKS, 1637.0, 0)
    # The straight line ends above what was measured.
    assert WONG_INNER_BLOCKS < 2 * mean - e.OUTER_BLOCKS < 1.06 * WONG_INNER_BLOCKS
    assert e.way_to(0.0) == 0.0
    assert e.way_to(1.0) == pytest.approx(1.0)
    # Half the blocks lie on fewer than half the tracks, the outer ones being longer.
    way = e.way_to(0.5)
    _near(way, 0.43, 2)
    assert e.OUTER_BLOCKS * way - (e.OUTER_BLOCKS - mean) * way**2 == pytest.approx(mean / 2)


@pytest.mark.parametrize("used", [100.0, 30.0, 5.0])
def test_the_mean_swing_is_the_mean_over_all_pairs(used: float) -> None:
    ways = [e.way_to(used / 100 * (k + 0.5) / 400) for k in range(400)]
    mean = sum(e.swing_ms(abs(a - b)) for a in ways for b in ways) / 400**2
    # The pairs on one spot count naught there; in the drive they are next to none.
    assert _figures(used=used).swing_ms == pytest.approx(mean, rel=0.01)


def test_the_plays_pieces_come_out_at_the_averages() -> None:
    setup = e.Setup()
    fetched = [e.fetch(setup, n) for n in range(4000)]
    shown = e.figures(setup)
    assert sum(f.swing_ms for f in fetched) / 4000 == pytest.approx(shown.swing_ms, rel=0.02)
    assert sum(f.wait_ms for f in fetched) / 4000 == pytest.approx(shown.wait_ms, rel=0.03)
    assert sum(f.read_ms for f in fetched) / 4000 == pytest.approx(shown.read_ms, rel=0.02)
    # Each begins where the last one ended, and no wait lasts a whole turn.
    assert all(a.to_mm == b.from_mm for a, b in itertools.pairwise(fetched))
    assert all(0 <= f.wait_ms < e.TURN_MS for f in fetched)
    near = e.Setup(used_percent=10)
    assert all(e.fetch(near, n).to_mm >= e.OUTER_MM - 28 * e.way_to(0.1) for n in range(200))


def test_what_makes_no_sense_is_refused() -> None:
    for pieces in (0, 1.5, 20_001):
        with pytest.raises(ValueError, match="1 to 20000"):
            e.Setup(pieces=pieces)  # type: ignore[arg-type]
    for used in (0.5, 101.0, math.nan):
        with pytest.raises(ValueError, match="1 to 100 percent"):
            e.Setup(used_percent=used)
    for height in (0.9, 51.0, math.nan):
        with pytest.raises(ValueError, match="1 to 50 nm"):
            e.Setup(height_nm=height)
    for number in (-1, 0.5):
        with pytest.raises(ValueError, match="naught or more"):
            e.fetch(e.Setup(), number)  # type: ignore[arg-type]
    for share in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError, match="0 to 1"):
            e.swing_ms(share)
        with pytest.raises(ValueError, match="0 to 1"):
            e.way_to(share)


def test_every_check_case_holds() -> None:
    found = {r.key: r for r in results("harddisk")}
    assert list(found) == ["average", "half", "middle", "bit", "spacing", "pieces"]
    for r in found.values():
        assert abs(r.deviation) <= r.tolerance, r.key
    _near(found["middle"].measured, 2.5, 1)
    # The other way, outwards, is not a check: 4 % under what was measured.
    outwards = e.swing_ms(e.way_to(0.5)) / e.TURN_MS + 1
    _near(outwards, 2.32, 2)
    _near(100 * (1 - outwards / WONG_OUTWARDS_TURNS), 4.0, 0)
    _near(found["spacing"].expected, 0.27, 2)
    _near(found["pieces"].expected, 14.4, 1)
