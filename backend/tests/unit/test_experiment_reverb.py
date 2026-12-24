"""The ringing hall's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the empty church's
12.2 s and 395 hits, 32 a second, 10.6 m apart, its 1896 m² worth 66 m² of open window;
5.5 s with 200 people, who bring 82 m²; the same church a fifth as large, as many hits,
6.2 thousandths of a second apart, 2.4 s; the Gewandhaus full, 2.3 s after Sabine, 2.0
after Eyring, and the dots' 1.7; the living room's 0.61 s; a room of felt; Sabine's
lecture-room and his fourteen readings, the formula within 8 % of each; the mirror-smooth
church's 25 s; the mean free path against the dots' own; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import reverb_figures
from staunlabor.domain.experiments import room_reverberation as engine

pytestmark = pytest.mark.unit

CHURCH = engine.Room()
FIFTH = engine.Room(6.0, 2.8, 2.4)
HALL = engine.Room(38.0, 19.0, 15.8, "plaster", "plaster", "wood", 1597)
LIVING = engine.Room(5.0, 4.0, 2.5, "plaster", "plaster", "carpet", 2, 8.0)
FELT = engine.Room(10.0, 8.0, 4.0, "felt", "felt", "felt")

#: HyperPhysics' table (after Hall): ordinary plaster on lath at 500 Hz; and its time for the Boston hall, s.
PLASTER_LATER = 0.10
BOSTON_LATER_S = 1.8


def with_people(people: int) -> engine.Room:
    return engine.Room(people=people)


def dots_s(ways: tuple[tuple[engine.Hit, ...], ...]) -> float:
    """When the dots have fallen by 60 dB together, by halving; they are followed until then."""
    low, high = 0.0, min(way[-1].t for way in ways)
    assert engine.level_db(ways, high) <= -engine.FALL_DB
    for _ in range(40):
        middle = (low + high) / 2
        if engine.level_db(ways, middle) <= -engine.FALL_DB:
            high = middle
        else:
            low = middle
    return high


def fogg_s(cushions_m: float) -> float:
    """``T = 0.161·V/(A₀·(1 + x/146 m))``: the page's line for Sabine's lecture-room with ``x`` metres of cushion."""
    return engine.SABINE * engine.FOGG_M3 / (engine.FOGG_OPEN_M2 * (1 + cushions_m / engine.FOGG_BARE_M))


def test_the_empty_church_rings_for_12_2_s_and_395_hits():
    f = reverb_figures(CHURCH)
    assert (CHURCH.length_m, CHURCH.width_m, CHURCH.height_m) == (30.0, 14.0, 12.0) and CHURCH.people == 0
    assert f"{f.sabine_s:.1f}" == "12.2" and f"{f.hits:.0f}" == "395" and f"{f.hits_s:.0f}" == "32"
    assert f"{f.path_m:.1f}" == "10.6" and f"{f.surface_m2:.0f}" == "1896" and f"{f.open_m2:.0f}" == "66"
    assert f"{1000 / f.hits_s:.0f}" == "31"
    assert f.empty_s == f.sabine_s
    assert f.eyring_s is not None and f"{f.eyring_s:.1f}" == "12.0"


def test_200_people_bring_82_m2_of_open_window_and_leave_5_5_s():
    f = reverb_figures(with_people(200))
    assert f"{f.sabine_s:.1f}" == "5.5" and f"{f.empty_s:.1f}" == "12.2"
    assert f"{f.open_m2 - reverb_figures(CHURCH).open_m2:.0f}" == "82"
    # More than the whole empty church.
    assert f.open_m2 > 2 * reverb_figures(CHURCH).open_m2


def test_the_church_a_fifth_as_large_takes_as_many_hits_five_times_as_fast():
    large, small = reverb_figures(CHURCH), reverb_figures(FIFTH)
    assert small.hits == pytest.approx(large.hits, rel=1e-12)
    assert large.sabine_s == pytest.approx(5 * small.sabine_s, rel=1e-12)
    assert f"{1000 / small.hits_s:.1f}" == "6.2" and f"{small.sabine_s:.1f}" == "2.4"


def test_the_constant_is_a_millionth_at_343_m_s():
    assert f"{engine.SABINE:.3f}" == "0.161" and f"{engine.SABINE:.4f}" == "0.1611"
    # A stream that takes c·A/(4V) of what is left a second: a millionth after T.
    f = reverb_figures(CHURCH)
    assert math.exp(-engine.C_MS * f.open_m2 / (4 * f.volume_m3) * f.sabine_s) == pytest.approx(1e-6, rel=1e-9)
    # Eyring: 1 − ᾱ kept at each of the hits.
    assert f.eyring_s is not None
    assert (1 - f.share) ** (f.eyring_s * f.hits_s) == pytest.approx(1e-6, rel=1e-9)


def test_eyring_s_time_is_shorter_most_where_much_is_swallowed():
    hall, felt = reverb_figures(HALL), reverb_figures(FELT)
    assert hall.eyring_s is not None and felt.eyring_s is not None
    assert f"{hall.sabine_s:.1f}" == "2.3" and f"{hall.eyring_s:.1f}" == "2.0"
    assert f"{felt.sabine_s:.2f}" == "0.22" and f"{felt.eyring_s:.2f}" == "0.11"
    # More open window than surface: Eyring says nothing.
    full = engine.Room(10.0, 10.0, 2.0, "felt", "felt", "felt", 434, 100.0)
    assert reverb_figures(full).share > 1 and reverb_figures(full).eyring_s is None


def test_the_living_room_is_silent_after_0_61_s():
    f = reverb_figures(LIVING)
    assert f"{f.sabine_s:.2f}" == "0.61"
    assert f.sabine_s < reverb_figures(CHURCH).sabine_s / 20


def test_the_hits_a_second_are_the_three_pairs_of_walls_averaged_over_all_directions():
    steps, total = 400, 0.0
    size = (CHURCH.length_m, CHURCH.width_m, CHURCH.height_m)
    for i in range(steps):
        up = -1 + (2 * i + 1) / steps
        flat = math.sqrt(1 - up * up)
        for j in range(steps):
            turn = 2 * math.pi * (j + 0.5) / steps
            u = (flat * math.cos(turn), flat * math.sin(turn), up)
            total += engine.C_MS * sum(abs(a) / b for a, b in zip(u, size, strict=True))
    f = reverb_figures(CHURCH)
    assert total / steps**2 == pytest.approx(f.hits_s, rel=1e-4)
    assert engine.C_MS / 2 * sum(1 / b for b in size) == pytest.approx(f.hits_s, rel=1e-12)


@pytest.mark.parametrize("room", [CHURCH, with_people(200), HALL, LIVING])
def test_the_dots_fly_4v_over_s_between_two_hits(room: engine.Room):
    ways = engine.flights(room)
    flown = engine.C_MS * sum(way[-1].t for way in ways) / sum(len(way) - 1 for way in ways)
    assert flown == pytest.approx(engine.path_m(room), rel=0.01)


def test_in_the_empty_church_the_dots_are_gone_after_12_1_s_in_the_full_hall_after_1_7(
    monkeypatch: pytest.MonkeyPatch,
):
    church, hall = dots_s(engine.flights(CHURCH)), dots_s(engine.flights(HALL))
    assert f"{church:.1f}" == "12.1"
    assert f"{hall:.1f}" == "1.7"
    people = dots_s(engine.flights(with_people(200)))
    eyring = reverb_figures(with_people(200)).eyring_s
    assert eyring is not None and people == pytest.approx(eyring, rel=0.02)
    # Other draws move the full hall's time by some tenths, never up to Eyring's.
    full = reverb_figures(HALL).eyring_s
    for seed in (10_000, 20_000, 30_000):
        monkeypatch.setattr(engine, "SEED", seed)
        other = dots_s(engine.flights(HALL))
        assert full is not None and 1.3 < other < full


def test_the_full_hall_s_floor_swallows_nearly_all_that_falls_on_it():
    walls, ceiling, floor = engine.faces(HALL)
    assert floor > 0.95 and walls < 0.06 and ceiling < 0.04
    # The gallery's few are on the walls, and all together is the room's open window.
    area = 2 * (HALL.length_m + HALL.width_m) * HALL.height_m
    ground = HALL.length_m * HALL.width_m
    assert walls * area + (ceiling + floor) * ground == pytest.approx(engine.absorption_m2(HALL), rel=1e-12)


def test_the_dots_stay_in_the_room_lose_only_and_240_are_drawn():
    for room in (CHURCH, HALL, FELT):
        ways = engine.flights(room)
        assert len(ways) % engine.DOTS == 0 and len(ways) <= engine.DOTS * engine.CROWD
        for way in ways[:: len(ways) // 40]:
            assert way[-1].t > engine.FOLLOWED * reverb_figures(room).sabine_s >= way[-2].t
            for a, b in itertools.pairwise(way):
                assert b.t >= a.t and b.ln < a.ln
                assert math.dist((a.x, a.y, a.z), (b.x, b.y, b.z)) == pytest.approx(engine.C_MS * (b.t - a.t), abs=2e-3)
                assert -1e-9 <= b.x <= room.length_m + 1e-9 and -1e-9 <= b.z <= room.height_m + 1e-9
    assert engine.crowd(CHURCH) == engine.DOTS == 240 and engine.crowd(FELT) == 2400
    assert engine.level_db(engine.flights(CHURCH), 0.0) == pytest.approx(0.0, abs=1e-12)


def test_a_church_of_mirrors_rings_for_25_s():
    """Smooth walls: the dots unfold into straight lines through copies of the room, so their hits by
    ``t`` are the planes they have crossed. 2000 directions, evenly spread."""
    r, dots = CHURCH, 2000
    of_walls, of_ceiling, of_floor = (math.log(1 - a) for a in engine.faces(r))
    x0, y0, z0 = engine.clap_at(r)
    ways = []
    for k in range(dots):
        up = 1 - (2 * k + 1) / dots
        flat, turn = math.sqrt(1 - up * up), k * math.pi * (3 - math.sqrt(5))
        ways.append((flat * math.cos(turn), flat * math.sin(turn), up))

    def level(t: float) -> float:
        left, way = 0.0, engine.C_MS * t
        for ux, uy, uz in ways:
            walls = abs(math.floor((x0 + way * ux) / r.length_m)) + abs(math.floor((y0 + way * uy) / r.width_m))
            n = abs(math.floor((z0 + way * uz) / r.height_m))
            above = (n + 1) // 2 if uz > 0 else n // 2
            left += math.exp(walls * of_walls + above * of_ceiling + (n - above) * of_floor)
        return 10 * math.log10(left / dots)

    assert level(24.5) > -60 > level(25.5)


def test_sabine_s_lecture_room_the_formula_within_8_percent_of_his_fourteen_readings():
    assert len(engine.FOGG) == 14 and engine.FOGG_M3 == 2740
    assert engine.FOGG[0] == (0.0, 5.61) and engine.FOGG[-1] == (242.0, 2.22)
    off = [abs(fogg_s(x) / t - 1) for x, t in engine.FOGG]
    assert 0.07 < max(off) < 0.085 and f"{100 * max(off):.0f}" == "8"
    # Sabine timed how long the tone was heard, the page a fall to a millionth: its line lies above 13 of the 14.
    above = [fogg_s(x) - t for x, t in engine.FOGG]
    assert sum(gap > 0 for gap in above) == 13 and f"{max(above):.2f}" == "0.35"
    # The bare room is worth 146 m of cushion: as many more halve the time.
    assert fogg_s(engine.FOGG_BARE_M) == pytest.approx(fogg_s(0) / 2, rel=1e-12)


def test_the_materials_are_sabine_s():
    assert engine.MATERIALS == {
        "brick": 0.025,
        "plaster": 0.034,
        "wood": 0.061,
        "carpet": 0.20,
        "curtain": 0.23,
        "felt": 0.78,
    }
    assert (engine.PERSON_M2, engine.SEAT_M2, engine.CUSHION) == (0.44, 0.46, 0.80)
    assert f"{engine.PERSON_M2 / engine.SEAT_M2:.2f}" == "0.96"
    # A later table gives plaster on lath three times as much, and the Boston hall less than Sabine reckoned.
    assert 2.9 < PLASTER_LATER / engine.MATERIALS["plaster"] < 3
    church = reverb_figures(CHURCH)
    with_later = church.open_m2 + (PLASTER_LATER - engine.MATERIALS["plaster"]) * CHURCH.length_m * CHURCH.width_m
    assert engine.SABINE * church.volume_m3 / with_later < church.sabine_s
    boston = next(r for r in results("reverb") if r.key == "boston")
    assert boston.expected == 2.31 > BOSTON_LATER_S


def test_what_the_engine_refuses():
    for change in (
        {"length_m": 1.9},
        {"width_m": 41.0},
        {"height_m": math.nan},
        {"walls": "gold"},
        {"people": -1},
        {"people": 1827},
        {"people": 1.5},
        {"people": True},
        {"cushions_m2": 501.0},
    ):
        with pytest.raises(ValueError):
            engine.Room(**change)
    assert engine.seats(CHURCH) == 1826
    ways = engine.flights(LIVING)
    with pytest.raises(ValueError):
        engine.level_db(ways, -1.0)


def test_the_checks_hold_and_are_the_figures_their_words_give():
    by_key = {r.key: r for r in results("reverb")}
    assert list(by_key) == ["gewandhaus", "boston", "path", "cube", "felt", "twice"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert f"{by_key['gewandhaus'].measured:.2f}" == "2.33" and f"{by_key['boston'].measured:.2f}" == "2.33"
    assert f"{by_key['path'].measured:.2f}" == "7.80" and f"{by_key['cube'].measured:.2f}" == "10.74"
    assert f"{by_key['felt'].measured:.3f}" == "0.112" and f"{by_key['twice'].measured:.2f}" == "21.48"
