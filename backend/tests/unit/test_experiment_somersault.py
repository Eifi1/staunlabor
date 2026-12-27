"""The tucked somersault (:mod:`staunlabor.domain.experiments.somersault_tuck`): every figure the page's prose states,
the body's lengths out of the paper's tables, its postures against the paper's, and the angular momentum of the moving
pieces added up along the way."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import somersault_tuck as e

TURN = 2 * math.pi
#: The angular momentum fitted to another filmed dive, a 107B from the 3 m board (arXiv:1801.07828, §4), kg·m²/s.
SECOND_FILM = 122.756
#: The angular momentum of the paper's own filmed dive, kg·m²/s.
FILMED_L = 75.0
#: The filmed diver's pike, kg·m² (Heck et al., §5.4), looser than the average athlete's drawn one.
FILMED_PIKE = 6.8


def test_the_lengths_follow_from_the_papers_tables() -> None:
    # Moment of inertia about the piece's own middle, mass, radius of gyration over the length (tables 3, 1, 4).
    for name, own, mass, share in (
        ("thigh", 0.1024, 8.21, 0.240),
        ("shank", 0.0684, 4.12, 0.287),
        ("upper", 0.0296, 2.65, 0.348),
        ("fore", 0.0098, 1.54, 0.290),
    ):
        assert math.sqrt(own / mass) / share == pytest.approx(e.BODY[name][1], abs=0.0006), name
    # The trunk: 38.5 % of the standing body's 14.5 kg·m², 48.6 % of that about its own middle (tables 5 and 6).
    assert math.sqrt(14.5 * 0.385 * 0.486 / 44.57) / 0.506 == pytest.approx(e.BODY["trunk"][1], abs=0.001)
    assert sum(piece[0] for piece in e.BODY.values()) == pytest.approx(81.1, abs=0.05)


def test_the_pieces_share_the_moment_of_inertia_as_the_paper_has_it() -> None:
    # Table 6, arms overhead and tuck: trunk with head, arms, legs, per cent; the page's body to 2.5 of a hundred.
    for posture, folded, trunk in (("tuck", 0.0, 22.8), ("tuck", 1.0, 70.4), ("pike", 1.0, 53.3)):
        body = e.pieces(posture, folded)
        cx, cz = e.centre(body)
        mass, length, share, gyration = e.BODY["trunk"]
        part = mass * ((gyration * length) ** 2 + cx**2 + (share * length - cz) ** 2)
        assert 100 * part / e.inertia(posture, folded)[0] == pytest.approx(trunk, abs=2.5)


def test_tucked_the_body_turns_four_and_a_half_times_as_fast() -> None:
    f = e.figures(e.Diver())
    assert f.straight_kg_m2 == pytest.approx(18.5, abs=0.05)
    assert f.folded_kg_m2 == pytest.approx(4.2, abs=0.05)
    assert f.folded_per_s / f.straight_per_s == pytest.approx(4.4, abs=0.05)
    assert f.straight_per_s == pytest.approx(0.65, abs=0.005)
    assert f.folded_per_s == pytest.approx(2.9, abs=0.05)
    pike = e.figures(e.Diver(posture="pike"))
    assert pike.folded_kg_m2 == pytest.approx(5.7, abs=0.05)
    assert pike.folded_per_s == pytest.approx(2.1, abs=0.05)


def test_the_pages_dive_ends_head_first_after_two_and_a_half_and_stretched_after_not_quite_one() -> None:
    d = e.Diver()
    f = e.figures(d)
    assert (d.posture, d.momentum, d.height_m, d.open_s) == ("tuck", 75.0, 10.0, 0.865)
    assert f.turns == pytest.approx(2.5, abs=0.005)
    assert abs(f.off_deg) < 1 and f.opened
    assert f.straight_turns == pytest.approx(0.99, abs=0.005)
    assert f.flight_s == pytest.approx(1.53, abs=0.005)
    # Opened just in time to be stretched at the water: more than three.
    latest = e.figures(e.Diver(open_s=f.flight_s - e.FOLD_S))
    assert latest.opened and latest.turns == pytest.approx(3.4, abs=0.05)
    # Stretched all the way, the diver arrives feet first.
    straight = e.figures(e.Diver(posture="straight"))
    assert straight.turns == pytest.approx(f.straight_turns, rel=1e-12)
    assert abs(straight.off_deg) == pytest.approx(177, abs=0.5)
    assert straight.work_j == 0 and straight.best_open_s is None and straight.opened


def test_a_hundredth_of_a_second_is_eight_degrees() -> None:
    d = e.Diver()
    f = e.figures(d)
    assert f.late_deg == pytest.approx(8.0, abs=0.05)
    later = e.figures(e.Diver(open_s=d.open_s + 0.01))
    assert later.off_deg - f.off_deg == pytest.approx(f.late_deg, rel=1e-9)


def test_folding_costs_the_muscles_more_than_three_times_the_energy_brought_along() -> None:
    f = e.figures(e.Diver())
    assert f.straight_j == pytest.approx(152, abs=0.5)
    assert f.work_j == pytest.approx(521, abs=0.5)
    assert f.straight_j + f.work_j == pytest.approx(673, abs=0.5)
    # Energy as half the angular momentum times the turning, both ways.
    assert f.straight_j == pytest.approx(75 * TURN * f.straight_per_s / 2, rel=1e-12)
    assert f.straight_j + f.work_j == pytest.approx(75 * TURN * f.folded_per_s / 2, rel=1e-12)


def _positions(d: e.Diver, t: float) -> list[tuple[float, float, float, float, float]]:
    """Every piece in space, seen from the centre of gravity: mass, own inertia, place, angle."""
    now = e.moment(d, t)
    body = e.pieces(d.posture, now.folded)
    cx, cz = e.centre(body)
    c, s = math.cos(now.trunk), math.sin(now.trunk)
    placed = []
    for name, p in body.items():
        mass, length, share, gyration = e.BODY[name]
        x, z = (p.start[i] + share * (p.end[i] - p.start[i]) - m for i, m in enumerate((cx, cz)))
        angle = math.atan2(p.end[0] - p.start[0], p.end[1] - p.start[1]) + now.trunk
        placed.append((mass, mass * (gyration * length) ** 2, c * x + s * z, -s * x + c * z, angle))
    return placed


@pytest.mark.parametrize("t", [0.05, 0.15, 0.22, 0.3, 0.6, 0.9, 1.0, 1.08, 1.4])
@pytest.mark.parametrize("posture", ["tuck", "pike"])
def test_the_pieces_really_carry_the_angular_momentum_at_every_moment(posture: str, t: float) -> None:
    d = e.Diver(posture=posture)
    h = 1e-5
    before, now, after = (_positions(d, t + k * h) for k in (-1, 0, 1))
    carried = 0.0
    for a, b, c in zip(before, now, after, strict=True):
        vx, vz = (c[2] - a[2]) / (2 * h), (c[3] - a[3]) / (2 * h)
        turning = (c[4] - a[4] + math.pi) % TURN - math.pi
        carried += b[1] * turning / (2 * h) + b[0] * (b[3] * vx - b[2] * vz)
    assert carried == pytest.approx(75, rel=2e-4)


def test_folding_swings_the_trunk_forward_and_opening_swings_it_back() -> None:
    assert math.degrees(e.trunk_swing("tuck", 1.0)) == pytest.approx(29, abs=0.5)
    assert e.trunk_swing("tuck", 0.0) == 0
    end = e.moment(e.Diver(), e.flight_s(10.0))
    assert end.folded == 0 and end.trunk == pytest.approx(end.turned, abs=1e-12)


def test_the_flight_is_a_throw_and_the_body_reaches_as_far_up_as_down() -> None:
    t = e.flight_s(10.0)
    assert e.UP_M_S * t - e.G_M_S2 * t * t / 2 == pytest.approx(-10, abs=1e-9)
    assert e.figures(e.Diver(height_m=3.0, open_s=0.5)).flight_s == pytest.approx(0.89, abs=0.005)
    # Stretched, wrist and ankle lie about a metre from the centre of gravity: the fall is the tower's height.
    body = e.pieces("tuck", 0.0)
    _, middle = e.centre(body)
    assert body["fore"].end[1] - middle == pytest.approx(0.97, abs=0.005)
    assert middle - body["shank"].end[1] == pytest.approx(1.01, abs=0.005)


def test_the_best_moment_to_open_ends_head_first_wherever_there_is_one() -> None:
    found = 0
    for posture in ("tuck", "pike"):
        for momentum in (40.0, 60.0, 75.0, 90.0, 125.0):
            for height in (3.0, 5.0, 7.5, 10.0):
                f = e.figures(e.Diver(posture, momentum, height))
                if f.best_open_s is None:
                    continue
                found += 1
                best = e.figures(e.Diver(posture, momentum, height, f.best_open_s))
                assert best.opened and best.turns == pytest.approx(f.best_turns, abs=1e-9)
                assert e.OPENS_S[0] <= f.best_open_s <= e.OPENS_S[1]
    assert found > 25
    assert e.figures(e.Diver()).best_turns == 2.5
    # A little more swing from the platform and a whole somersault more is within reach.
    assert e.figures(e.Diver(momentum=80.0)).best_turns == 3.5
    assert e.figures(e.Diver(momentum=40.0, height_m=3.0)).best_open_s is None


def test_a_diver_who_opens_too_late_is_still_folded_at_the_water() -> None:
    late = e.figures(e.Diver(open_s=1.4))
    assert not late.opened
    assert e.moment(e.Diver(open_s=1.4), late.flight_s).folded > 0
    never = e.Diver(open_s=1.55)
    assert e.moment(never, e.flight_s(10.0)).folded == 1


def test_twice_the_steps_change_nothing_that_is_shown() -> None:
    before = e.figures(e.Diver()).turns
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(e, "STEPS", 80)
        assert e.figures(e.Diver()).turns == pytest.approx(before, abs=1e-6)


def test_the_two_filmed_dives_lie_within_the_slider() -> None:
    assert e.Diver().momentum == FILMED_L
    assert pytest.approx(123, abs=0.5) == SECOND_FILM
    assert e.MOMENTA[0] < FILMED_L < SECOND_FILM < e.MOMENTA[1]


def test_the_checks_hold_and_their_words_have_their_figures() -> None:
    found = {r.key: r for r in results("somersault")}
    assert list(found) == ["tucked", "piked", "stretched", "flight", "filmed", "work"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["work"]
    assert found["tucked"].measured == pytest.approx(4.18, abs=0.005)
    assert found["piked"].measured == pytest.approx(5.73, abs=0.005)
    assert found["stretched"].measured == pytest.approx(18.48, abs=0.005)
    assert found["filmed"].expected == pytest.approx(1.87, abs=0.005)
    assert found["filmed"].measured == pytest.approx(2.08, abs=0.005)
    # The filmed diver's own pike, 6.8 kg·m², at 75 kg·m²/s.
    assert pytest.approx(1.76, abs=0.005) == FILMED_L / FILMED_PIKE / TURN
    assert found["work"].expected == pytest.approx(537, abs=0.5)


def test_the_engine_refuses_what_no_diver_can_do() -> None:
    for wrong, words in (
        ({"posture": "ball"}, "straight, pike or tuck"),
        ({"momentum": 39.0}, "40 to 125"),
        ({"height_m": 11.0}, "3 to 10 metres"),
        ({"open_s": 0.3}, r"0\.35 to 1\.55"),
        ({"open_s": math.nan}, r"0\.35 to 1\.55"),
    ):
        with pytest.raises(ValueError, match=words):
            e.Diver(**wrong)  # type: ignore[arg-type]
    for t in (-0.1, 1.6):
        with pytest.raises(ValueError, match="a moment of the flight"):
            e.moment(e.Diver(), t)
