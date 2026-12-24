"""Where the sound comes from (``sound_location.py``, the page ``locate``): the ball's sum against its
own wave equation and its limits, the whole swings counted right within the bounds, the two places one
delay fits, every figure the page's words state, and what the engine refuses."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import sound_location as e

START = e.Listening()


def _at(**changes):
    return e.figures(e.Listening(**changes))


# ── the ball ────────────────────────────────────────────────────────────────


def _scattered(ka, cos_gamma, r):
    """Incoming wave and scattered wave ``r`` radii from the middle, by the text-book sum with ``j`` and ``h``."""
    top = 45

    def bessel(x):
        # Downwards from far above, scaled to j₀.
        run = [0.0] * (top + 32)
        run[top + 30] = 1e-300
        for m in range(top + 30, 0, -1):
            run[m - 1] = (2 * m + 1) / x * run[m] - run[m + 1]
        scale = (math.sin(x) / x) / run[0]
        return [scale * v for v in run[: top + 2]]

    def neumann(x):
        out = [-math.cos(x) / x, -math.cos(x) / x**2 - math.sin(x) / x]
        for m in range(1, top + 1):
            out.append((2 * m + 1) / x * out[m] - out[m - 1])
        return out

    def slopes(values, x):
        return [m / x * values[m] - values[m + 1] for m in range(top + 1)]

    ja, na, jr, nr = bessel(ka), neumann(ka), bessel(ka * r), neumann(ka * r)
    dj, dn = slopes(ja, ka), slopes(na, ka)
    legendre = [1.0, cos_gamma]
    for m in range(1, top):
        legendre.append(((2 * m + 1) * cos_gamma * legendre[m] - m * legendre[m - 1]) / (m + 1))
    return sum(
        (-1j) ** m * (2 * m + 1) * legendre[m] * (jr[m] - dj[m] / complex(dj[m], dn[m]) * complex(jr[m], nr[m]))
        for m in range(top)
    )


@pytest.mark.parametrize("ka", [0.8, 3.0, 9.0])
@pytest.mark.parametrize("cos_gamma", [-1.0, -0.6, 0.0, 0.3, 1.0])
def test_the_surface_sum_is_the_incoming_wave_and_the_scattered_one_together(ka, cos_gamma):
    assert e.surface(ka, cos_gamma) == pytest.approx(_scattered(ka, cos_gamma, 1.0), rel=1e-9)


def test_fifty_terms_are_enough_for_the_largest_head_and_the_highest_pitch(monkeypatch):
    largest = 2 * math.pi * e.PITCH_MOST * e.HEAD_MOST / 100 / e.SOUND_M_S
    all_terms = [e.surface(largest, cos_gamma) for cos_gamma in (-1.0, 0.2, 1.0)]
    monkeypatch.setattr(e, "TERMS_MOST", 50)
    assert [e.surface(largest, cos_gamma) for cos_gamma in (-1.0, 0.2, 1.0)] == pytest.approx(all_terms, rel=1e-12)


def test_far_from_a_small_ball_the_wave_passes_undisturbed():
    k = 0.05
    for cos_gamma in (-1.0, 0.0, 1.0):
        free = complex(math.cos(k * cos_gamma), -math.sin(k * cos_gamma))
        # On the surface the scattered part adds half of the first order: 3/2 instead of 1.
        assert e.surface(k, cos_gamma).imag == pytest.approx(1.5 * free.imag, abs=1e-3)
        assert e.surface(k, cos_gamma).real == pytest.approx(1, abs=5e-3)


def test_the_tones_delay_runs_from_the_deep_limit_to_the_clicks():
    for angle in (10, 40, 70, 90):
        deep = 3e6 * 0.0875 / e.SOUND_M_S * math.sin(math.radians(angle))
        assert e.tone(angle, 8.75, 50).late_us == pytest.approx(deep, rel=5e-3)
        assert e.tone(angle, 8.75, 8000).late_us == pytest.approx(e.click_us(angle, 8.75), rel=0.06)


def test_the_whole_swings_are_counted_right_within_the_bounds():
    """From one pitch to the next the delay in swings never jumps, and the click's guess is never half a swing off."""
    for radius in (6.0, 8.75, 12.0):
        for angle in range(2, 91, 8):
            last = None
            for pitch in range(50, 8001, 50):
                swings = e.tone(angle, radius, pitch).phase_deg / 360
                assert abs(swings - e.click_us(angle, radius) * 1e-6 * pitch) < 0.4
                if last is not None:
                    assert 0 < swings - last < 0.1
                last = swings


def test_left_is_right_mirrored_and_the_near_ear_is_the_louder():
    for angle in range(5, 91, 5):
        for pitch in (100, 700, 1500, 4000, 8000):
            right, left = e.tone(angle, 8.75, pitch), e.tone(-angle, 8.75, pitch)
            assert right.level_db > 0
            assert left.level_db == pytest.approx(-right.level_db)
            assert left.late_us == pytest.approx(-right.late_us)


# ── two places, one delay ───────────────────────────────────────────────────


def test_a_place_and_its_mirror_give_both_ears_the_same():
    for source in range(-175, 181, 15):
        for turn in (-60, -20, 0, 35):
            mirror = e.mirror_deg(source, turn)
            assert e.click_us(mirror - turn, 8.75) == pytest.approx(e.click_us(source - turn, 8.75), abs=1e-9)
            there, here = e.tone(mirror - turn, 8.75, 900), e.tone(source - turn, 8.75, 900)
            assert there.late_us == pytest.approx(here.late_us, abs=1e-6)
            assert there.level_db == pytest.approx(here.level_db, abs=1e-9)
            assert e.mirror_deg(mirror, turn) == pytest.approx(e.wrapped_deg(source))


def test_every_other_place_gives_another_delay():
    delays = [e.click_us(angle, 8.75) for angle in range(-90, 91)]
    assert all(b > a for a, b in pairwise(delays))


def test_a_turn_of_four_degrees_changes_the_two_places_by_more_than_is_just_heard():
    for source in range(-180, 180, 5):
        found = _at(source_deg=float(source), turn_deg=e.HELPS_DEG)
        # Exactly at the side the two places are one, and there is nothing to tell apart.
        apart = abs(e.wrapped_deg(found.mirror_deg - source))
        assert found.told == (apart > 1), source


def test_a_tone_whose_delay_is_not_heard_fits_more_places_than_two():
    levels = {angle: e.tone(angle, 8.75, 4000).level_db for angle in (40, 79.8)}
    assert levels[40] == pytest.approx(levels[79.8], abs=0.05)
    for change in ({}, {"turn_deg": 20.0}):
        high = _at(source_deg=60.0, kind="tone", pitch_hz=4000.0, **change)
        assert not high.clear and not high.told
    # The turn leaves a tenth of a decibel or two between the two places, less than is heard.
    here, there = e.tone(40, 8.75, 4000).level_db, e.tone(100, 8.75, 4000).level_db
    assert abs(here - there) < e.JUST_DB


def test_a_tone_more_than_half_a_swing_late_fits_places_on_the_other_side():
    late = _at(source_deg=60.0, kind="tone", pitch_hz=1000.0)
    assert late.tone.phase_deg > 180 and not late.clear
    other = min(range(-90, 0), key=lambda angle: abs(e.tone(angle, 8.75, 1000).phase_deg + 360 - late.tone.phase_deg))
    assert e.tone(other, 8.75, 1000).phase_deg + 360 == pytest.approx(late.tone.phase_deg, abs=3)
    # Turned towards the tone its lead is read again, but the first hearing was not.
    turned = _at(source_deg=60.0, turn_deg=40.0, kind="tone", pitch_hz=1000.0)
    assert turned.tone.phase_deg < 180 and not turned.clear and not turned.told


def test_a_deep_tone_is_told_by_its_own_delay_as_a_click_is():
    assert _at(kind="tone").clear and not _at(kind="tone").told
    assert _at(kind="tone", turn_deg=20.0).told
    # The pitch says nothing of a click.
    assert _at(turn_deg=20.0, pitch_hz=8000.0).told


# ── the page's figures ──────────────────────────────────────────────────────


def test_the_start_forty_degrees_to_the_right():
    f = e.figures(START)
    assert (START.source_deg, START.radius_cm, START.kind, START.pitch_hz) == (40, 8.75, "click", 500)
    assert f.click_us == pytest.approx(342, abs=0.5)
    assert f.extra_cm == pytest.approx(11.7, abs=0.05)
    assert f.mirror_deg == 140
    assert not f.told


def test_a_turn_of_twenty_degrees_leaves_one_place():
    f = _at(turn_deg=20.0)
    assert f.told
    assert f.first_us == pytest.approx(342, abs=0.5)
    assert f.click_us == pytest.approx(176, abs=0.5)
    assert f.mirror_us == pytest.approx(488, abs=0.5)
    behind = _at(source_deg=140.0, turn_deg=20.0)
    assert (behind.click_us, behind.mirror_us) == pytest.approx((f.mirror_us, f.click_us))


def test_from_the_side_two_thirds_of_a_thousandth_of_a_second():
    f = _at(source_deg=90.0)
    assert f.click_us == f.most_us == pytest.approx(656, abs=0.5)
    assert f.extra_cm == pytest.approx(22.5, abs=0.05)
    assert f.mirror_deg == 90
    assert _at(source_deg=90.0, radius_cm=6.0).most_us == pytest.approx(450, abs=0.5)


def test_the_smallest_angle_ahead_and_at_the_side():
    assert _at(source_deg=0.0).step_deg == pytest.approx(1.1, abs=0.05)
    assert _at(source_deg=90.0).step_deg == pytest.approx(2.2, abs=0.05)
    assert e.click_us(e.JUST_DEG, 8.75) == pytest.approx(9, abs=0.1)


def test_the_loudness_grows_with_the_pitch():
    tones = {pitch: e.tone(40, 8.75, pitch) for pitch in (100, 500, 1000, 4000, 8000)}
    assert tones[100].level_db < 0.05
    assert abs(20 * math.log10(tones[100].left)) < 0.5
    assert tones[500].level_db == pytest.approx(1.7, abs=0.05)
    assert tones[4000].level_db == pytest.approx(8.2, abs=0.05)
    levels = [t.level_db for t in tones.values()]
    assert levels == sorted(levels)
    first = next(pitch for pitch in range(50, 8000) if e.tone(40, 8.75, pitch).level_db >= e.JUST_DB)
    assert first == pytest.approx(410, abs=5)
    # Behind a ball a tone from exactly the side comes together again: less than from 40°.
    assert e.tone(90, 8.75, 4000).level_db == pytest.approx(4.7, abs=0.05)


def test_the_tones_swings_mislead_from_1219_hertz_on():
    start = e.tone(40, 8.75, 500)
    assert start.late_us == pytest.approx(507, abs=0.5)
    assert start.phase_deg == pytest.approx(91, abs=0.5)
    first = next(pitch for pitch in range(50, 3000) if e.tone(40, 8.75, pitch).phase_deg > 180)
    assert first == pytest.approx(1220, abs=5)
    side = next(pitch for pitch in range(50, 3000) if e.tone(90, 8.75, pitch).phase_deg > 180)
    assert side == pytest.approx(690, abs=5)


def test_the_measured_numbers_the_page_names():
    assert (e.JUST_US, e.JUST_DEG, e.JUST_DB) == (10, 1, 1)
    assert (e.WORST_DEG, e.WORST_HZ, e.TIME_LIMIT_HZ) == (3, 2000, 1450)
    assert (e.HELPS_DEG, e.SETTLES_DEG) == (4, 32)


# ── the checks and the refusals ─────────────────────────────────────────────


@pytest.mark.parametrize("result", checks.results("locate"), ids=lambda r: r.key)
def test_every_check_holds(result):
    assert result.deviation <= result.tolerance


def test_the_checks_say_what_the_engine_gives():
    measured = {r.key: r.measured for r in checks.results("locate")}
    assert measured == pytest.approx(
        {"side": 655.8, "deep": 766.4, "one_degree": 1.12, "half_swing": 174.7, "doubled": 1.977, "turned": 311.8},
        rel=3e-3,
    )


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"source_deg": 181.0}, "-180 to 180"),
        ({"source_deg": math.nan}, "-180 to 180"),
        ({"turn_deg": 61.0}, "turns up to 60"),
        ({"before_deg": -61.0}, "turns up to 60"),
        ({"radius_cm": 5.9}, "6 to 12 cm"),
        ({"kind": "song"}, "a click or a tone"),
        ({"pitch_hz": 49.0}, "50 to 8000 Hz"),
    ],
)
def test_what_is_out_of_bounds_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        e.Listening(**change)
