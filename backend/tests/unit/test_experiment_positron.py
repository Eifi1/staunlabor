"""The engine of the page ``positron`` (``positron_tomography.py``) and every figure its prose states:
511 keV a flash; 100 mm off the middle is 667 ps; 179 ps leave 27 mm of line, 26 ps 4 mm; the smeared
lines' hill half as bright twice as far out, however many pairs; the ring's empty middle at 81 % with
smeared lines and 6 % with sharpened ones after 20,000 pairs; and what is left out, 0.7 and 1.7 mm."""

import math
from functools import cache

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import positron_tomography as pet

MIDDLE = pet.SIDE * (pet.SIDE // 2) + pet.SIDE // 2


@cache
def at(scene="spot", pairs=pet.MOST_PAIRS, way="lines", clock_ps=179.0, seed=1):
    return pet.figures(pet.Setup(scene, seed, pairs, way, clock_ps))


def test_each_flash_carries_an_electron_s_rest_energy():
    assert f"{pet.flash_kev():.0f}" == "511"


def test_the_nearer_flash_arrives_first():
    # 100 mm off the middle: one way 200 mm longer than the other.
    assert f"{pet.late_ps(100.0):.0f}" == "667"
    assert pet.piece_mm(pet.late_ps(100.0)) == pytest.approx(100.0)
    # A flash takes 1.3 billionths of a second from the middle to the ring.
    assert f"{pet.RING_MM / 2 / (pet.LIGHT_M_S * 1000) * 1e9:.1f}" == "1.3"
    assert f"{pet.piece_mm(179.0):.0f}" == "27" and f"{pet.piece_mm(26.0):.0f}" == "4"


def test_what_is_left_out_is_smaller_than_a_pixel():
    assert f"{pet.acollinear_mm(pet.RING_MM):.1f}" == "1.7" and pet.ACOLLINEAR_DEG == 0.5
    assert pet.POSITRON_MM == 0.7 < pet.BIN_MM == 4.0
    # The bent pair by geometry: a detector's end moved round the ring, the new line's distance from the middle.
    bend = math.radians(0.5)
    assert pet.acollinear_mm(800.0) == pytest.approx(400 * math.sin(bend / 2), rel=1e-4)


def test_the_pairs_lie_in_their_sources_and_fly_every_way():
    for scene in ("spot", "three", "ring"):
        pairs, sources = pet.pairs_of(scene, 1, 6000), pet.sources_of(scene, 1)
        seen = [0] * len(sources)
        for p in pairs:
            near = [
                i for i, s in enumerate(sources) if s.inner - 1e-9 <= math.hypot(p.x - s.x, p.y - s.y) <= s.outer + 1e-9
            ]
            assert len(near) == 1
            seen[near[0]] += 1
        assert all(abs(n * len(sources) / 6000 - 1) < 0.06 for n in seen)
        quarters = [sum(1 for p in pairs if q <= p.angle / math.pi * 4 < q + 1) for q in range(4)]
        assert sum(quarters) == 6000 and all(abs(n / 1500 - 1) < 0.08 for n in quarters)
    # Evenly bright: the inner half of the ring's area holds half the pairs.
    ring = pet.sources_of("ring", 1)[0]
    half = math.sqrt((ring.inner**2 + ring.outer**2) / 2)
    inner = sum(1 for p in pet.pairs_of("ring", 1, 6000) if math.hypot(p.x - ring.x, p.y - ring.y) < half)
    assert inner / 6000 == pytest.approx(0.5, abs=0.02)


def test_the_sources_lie_apart_and_inside_the_field():
    for seed in range(200):
        three = pet.sources_of("three", seed)
        assert len(three) == 3 and all(math.hypot(s.x, s.y) + s.outer <= 130 for s in three)
        assert all(math.hypot(a.x - b.x, a.y - b.y) >= 70 for a in three for b in three if a is not b)
        ring = pet.sources_of("ring", seed)[0]
        assert math.hypot(ring.x, ring.y) + ring.outer <= 124


def test_no_pair_is_lost_on_the_way_into_the_shadows():
    pairs = pet.pairs_of("three", 1, 3000)
    rows = pet.shadows_of(pairs)
    assert sum(map(sum, rows)) * pet.BIN_MM / pet.DIRECTIONS == pytest.approx(3000)
    for row in pet.ideal_shadows(32.0, 64.0, 2) + pet.ideal_shadows(0.0, 10.0, 1):
        assert sum(row) * pet.BIN_MM == pytest.approx(1.0)


def test_smeared_lines_leave_a_hill_that_more_pairs_do_not_sharpen():
    spot = pet.picture(pet.ideal_shadows(0.0, pet.SPOT_MM, pet.DIRECTIONS), False).values
    # 1/(π·r) of a pair a mm, 64 and 128 mm out.
    for cells, mm in ((16, 64.0), (32, 128.0)):
        assert spot[MIDDLE + cells] == pytest.approx(1 / (math.pi * mm), rel=0.02)
    # A twentieth of the light lies in the source, after 100 pairs as after 20,000.
    assert f"{100 * at(pairs=100).inside_share:.0f}" == f"{100 * at().inside_share:.0f}" == "5"
    # Sharpened, about half.
    assert f"{100 * at(way='sharp').inside_share:.0f}" == "51"


def test_a_shadow_sharpened_first_leaves_nothing_beside_the_source():
    shadow = pet.ideal_shadows(0.0, pet.SPOT_MM, 1)[0]
    sharp = pet.sharpened(shadow)
    # Dark edges beside the peak, which take off most of what it adds.
    assert min(sharp) < 0 and sharp[pet.BINS // 2] == max(sharp)
    assert abs(sum(sharp)) < 0.1 * sum(v for v in sharp if v > 0)
    spot = pet.picture(pet.ideal_shadows(0.0, pet.SPOT_MM, pet.DIRECTIONS), True).values
    assert all(abs(spot[MIDDLE + k]) < 0.003 * spot[MIDDLE] for k in range(6, 38))


def test_the_ring_s_empty_middle_is_seen_only_once_the_lines_are_sharpened():
    assert f"{100 * at('ring').hole_share:.0f}" == "81"
    assert f"{100 * at('ring', way='sharp').hole_share:.0f}" == "6"
    # Without any chance: the smeared picture still has a bright middle, the sharpened one none.
    shadows = pet.ideal_shadows(pet.INNER_MM, pet.OUTER_MM, pet.DIRECTIONS)
    smeared, sharp = pet.picture(shadows, False).values, pet.picture(shadows, True).values
    assert smeared[MIDDLE] > 0.7 * max(smeared) and abs(sharp[MIDDLE]) < 0.001 * max(sharp)


def test_the_brightest_place_is_in_a_source():
    for scene in ("spot", "three"):
        for way in ("lines", "sharp", "timed"):
            assert at(scene, way=way).miss_mm < pet.SPOT_MM


def test_a_better_clock_puts_the_light_in_its_place():
    assert f"{100 * at(way='timed').inside_share:.0f}" == "36"
    assert f"{100 * at(way='timed', clock_ps=26.0).inside_share:.0f}" == "84"
    # Every pair is laid down whole, but for what falls outside the field.
    shown = pet.timed_picture(pet.pairs_of("spot", 1, 500), 26.0)
    assert sum(shown.values) * pet.BIN_MM**2 == pytest.approx(500)


def test_too_few_pairs_give_no_place():
    none, one = at(pairs=0), at(pairs=1)
    assert none.late_ps is None and none.off_mm is None and none.peak_x is None
    assert one.late_ps == pytest.approx(pet.late_ps(one.off_mm)) and one.miss_mm is None
    assert at(pairs=9).inside_share is None and at(pairs=10).inside_share is not None


def test_the_engine_refuses_what_the_page_cannot_be():
    for bad, words in (
        ({"scene": "square"}, "one spot, three or a ring"),
        ({"way": "guess"}, "the picture is made of"),
        ({"seed": -1}, "the seed is"),
        ({"seed": 2**32}, "the seed is"),
        ({"pairs": -1}, "pairs"),
        ({"pairs": 20001}, "pairs"),
        ({"clock_ps": 19.0}, "the clock is good to"),
        ({"clock_ps": math.nan}, "the clock is good to"),
    ):
        with pytest.raises(ValueError, match=words):
            pet.Setup(**bad)


def test_the_six_checks_hold_and_their_words_state_their_figures():
    found = {r.key: r for r in results("positron")}
    assert list(found) == ["energy", "bent", "direct", "spread", "hill", "ring"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['energy'].measured:.3f}" == "510.999"
    assert f"{found['bent'].measured:.2f}" == "1.75" and f"{found['direct'].measured:.1f}" == "3.9"
    assert f"{found['spread'].expected:.1f}" == "26.8"
    assert f"{found['hill'].measured:.2f}" == "2.03" and f"{found['ring'].expected:.1f}" == "103.6"
    for r in found.values():
        s = r.setting
        pet.Setup(s["scene"], int(s["seed"]), int(s["pairs"]), s["way"], s["clock_ps"])
