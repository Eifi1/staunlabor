"""The ball that drops into the court (``topspin_drop.py``): the page's shot and the same one without spin, the angles that land
in, the harder shot, the flat shot to the same spot, the forces and their directions, the bounce on clay and grass, what the
measurements in flight would change, every figure the page's text states, the refusals, and the checks."""

from __future__ import annotations

import json
import math
from collections.abc import Callable
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import topspin_drop as e

pytestmark = pytest.mark.unit

PAGE = e.Stroke()
KMH = 3.6
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/topspin"
#: Cross and Lindsey, balls filmed in flight: the skin's speed over the flight's, the lift found, the drag that spin did not raise.
FILMED_SPINS, FILMED_LIFT, FILMED_DRAG = (0.14, 0.53), (0.1, 0.3), 0.51


def _room(speed_m_s: float, spin: float, height_m: float = 1.0) -> tuple[str, str, str]:
    """The least and the largest angle and the room between, as the page rounds them."""
    found = e.window(speed_m_s, spin, height_m)
    assert found is not None
    return f"{found[0]:.1f}", f"{found[1]:.1f}", f"{found[1] - found[0]:.1f}"


def test_the_page_s_shot_lands_in_and_without_spin_it_flies_out():
    assert (PAGE.speed_m_s * KMH, PAGE.spin_rev_s, PAGE.angle_deg, PAGE.height_m) == (108.0, 40.0, 10.0, 1.0)
    f = e.figures(PAGE)
    assert (f.outcome, f.plain_outcome) == ("in", "long")
    assert f"{e.COURT_M - f.lands_m:.1f} {f.plain_lands_m - e.COURT_M:.1f}" == "4.4 2.3"
    assert f.over_net_m is not None and f"{100 * (f.over_net_m - e.NET_HIGH_M):.0f}" == "71"
    assert f"{f.landing_deg:.0f}" == "20"
    # 78 feet and 3 feet, half-way.
    assert pytest.approx(78 * 0.3048, abs=0.005) == e.COURT_M and pytest.approx(3 * 0.3048, abs=1e-9) == e.NET_HIGH_M
    assert pytest.approx(39 * 0.3048, abs=0.001) == e.NET_M


def test_topspin_doubles_the_room_between_net_and_baseline():
    assert _room(30.0, 0.0) == ("4.0", "8.2", "4.2")
    assert _room(30.0, 40.0) == ("6.6", "15.0", "8.4")
    assert _room(30.0, 20.0) == ("5.5", "12.2", "6.7")
    # The harder shot, 144 km/h.
    assert 40 * KMH == 144.0
    assert _room(40.0, 0.0)[2] == "1.4" and _room(40.0, 50.0)[2] == "4.7"
    hard = e.figures(e.Stroke(40.0, 50.0, 7.0))
    assert (hard.outcome, hard.plain_outcome) == ("in", "long")
    assert f"{e.COURT_M - hard.lands_m:.1f} {hard.plain_lands_m - e.COURT_M:.1f}" == "2.8 7.5"


@pytest.mark.parametrize(
    ("speed", "spin", "height"), [(30.0, 40.0, 1.0), (30.0, -20.0, 1.0), (45.0, 50.0, 0.3), (25.0, 50.0, 0.3)]
)
def test_the_window_s_ends_are_where_the_outcome_changes(speed: float, spin: float, height: float):
    found = e.window(speed, spin, height)
    assert found is not None
    edge = e.edge_m_s(spin)
    ends = [e.outcome(e.fly(e.struck(speed, a, height), edge)) for low in found for a in (low - 1e-3, low + 1e-3)]
    assert ends == ["net", "in", "in", "long"]
    assert found[1] < e.SOUGHT_DEG[1] - 1


def test_some_hard_flat_shots_have_no_angle_at_all():
    assert e.window(45.0, 0.0, 0.3) is None and e.window(45.0, 50.0, 0.3) is not None


def test_a_steeper_shot_flies_farther_as_far_as_the_window_is_looked_for():
    for speed in e.SPEED_M_S:
        for spin in e.SPIN_REV_S:
            for height in e.HEIGHT_M:
                lands = [e.fly(e.struck(speed, a, height), e.edge_m_s(spin))[-1].x_m for a in range(-10, 31, 4)]
                assert lands == sorted(lands), (speed, spin, height)


def test_a_flat_shot_without_spin_to_the_same_spot_passes_the_net_lower_and_bounces_lower():
    spot = e.figures(PAGE).lands_m
    flat = replace(PAGE, spin_rev_s=0.0, angle_deg=5.1)
    f = e.figures(flat)
    assert f.lands_m == pytest.approx(spot, abs=0.03) and f.over_net_m is not None
    assert f"{100 * (f.over_net_m - e.NET_HIGH_M):.0f} {f.landing_deg:.0f} {f.kick_m:.1f}" == "23 13 0.6"
    assert f"{e.figures(PAGE).kick_m:.1f}" == "1.0"


def test_the_force_is_0_33_newtons_59_per_cent_of_the_weight_and_the_skin_runs_at_8_3():
    f = e.figures(PAGE)
    assert f"{f.lift_n:.2f} {100 * f.lift_weights:.0f}" == "0.33 59"
    assert f"{e.BALL_KG * e.G:.2f}" == "0.56"
    assert f"{e.edge_m_s(40.0):.1f} {f.lift_coefficient:.2f} {f.drag_coefficient:.2f}" == "8.3 0.18 0.69"
    assert e.drag_coefficient(30.0, 0.0) == 0.55
    # Under a half however fast it turns.
    assert 0.49 < e.lift_coefficient(1.0, 1000.0) < 0.5


def test_the_push_is_square_to_the_flight_down_for_topspin_and_up_for_backspin(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(e, "drag_coefficient", lambda v, u: 0.0)
    vx, vy = 20.0, 5.0
    for spin, sign in ((40.0, -1), (-20.0, 1)):
        ax, ay = e.rates(e.edge_m_s(spin), vx, vy)
        ay += e.G
        assert ax * vx + ay * vy == pytest.approx(0.0, abs=1e-12)
        assert math.copysign(1, ay) == sign
    assert e.rates(0.0, 0.0, 0.0) == (0.0, -e.G)


def test_without_air_the_ball_flies_a_parabola(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(e, "AIR_KG_M3", 0.0)
    end = e.fly(e.struck(30.0, 0.0, 1.0), e.edge_m_s(40.0))[-1]
    # Read off the straight line between two steps: a millimetre in height is some centimetres along the ground.
    assert end.t_s == pytest.approx(math.sqrt(2 / e.G), abs=1e-4)
    assert end.x_m == pytest.approx(30 * math.sqrt(2 / e.G), abs=3e-3)


def test_a_shorter_step_moves_the_landing_by_under_a_centimetre(monkeypatch: pytest.MonkeyPatch):
    coarse = e.figures(PAGE).lands_m
    monkeypatch.setattr(e, "STEP_S", 0.0005)
    assert e.fly(e.struck(30.0, 10.0, 1.0), e.edge_m_s(40.0))[-1].x_m == pytest.approx(coarse, abs=0.01)


def test_the_measurements_in_flight_leave_a_smaller_gain(monkeypatch: pytest.MonkeyPatch):
    # The formula's lift over the spins they filmed, inside what they found.
    low, high = (e.lift_coefficient(1.0, s) for s in FILMED_SPINS)
    assert f"{low:.2f} {high:.2f}" == "0.11 0.26" and FILMED_LIFT[0] < low < high < FILMED_LIFT[1]
    monkeypatch.setattr(e, "drag_coefficient", lambda v, u: FILMED_DRAG)
    assert _room(30.0, 40.0)[2] == "6.8" and _room(30.0, 0.0)[2] == "4.0"
    # Cross's other reckoning with this drag (Tennis Warehouse University): 70 mph, 2000 rpm, 11° from 3 feet lands on the line.
    monkeypatch.undo()
    other = e.Stroke(70 * 0.44704, 2000 / 60, 11.0, 0.9144)
    assert f"{e.COURT_M - e.figures(other).lands_m:.1f}" == "2.1"
    monkeypatch.setattr(e, "drag_coefficient", lambda v, u: FILMED_DRAG)
    assert f"{e.COURT_M - e.figures(other).lands_m:.1f}" == "0.7"


def test_slow_shots_with_the_most_topspin_go_beyond_what_was_measured():
    end = e.fly(e.struck(25.0, 25.0, 1.0), e.edge_m_s(50.0))[-1]
    assert e.edge_m_s(50.0) / math.hypot(end.vx_m_s, end.vy_m_s) > 0.6


def test_the_bounce_on_clay_and_on_grass():
    clay, grass = e.figures(PAGE), e.figures(replace(PAGE, court="grass"))
    assert f"{clay.before_m_s * KMH:.0f} {clay.after_m_s * KMH:.0f} {clay.after_plain_m_s * KMH:.0f}" == "63 47 33"
    assert f"{clay.kick_m:.1f} {grass.kick_m:.1f}" == "1.0 0.7" and clay.grips and grass.grips
    assert e.COURTS["clay"] == (0.85, 0.9)
    # The middle of Cross's ranges for grass, 0.6 to 0.75 and 0.5 to 0.6; and of his 0.1 to 0.3 for most balls that grip.
    assert e.COURTS["grass"] == pytest.approx(((0.6 + 0.75) / 2, (0.5 + 0.6) / 2)) and pytest.approx(0.2) == e.GRIP


@pytest.mark.parametrize("edge", [-4.0, 0.0, 8.0, 25.0])
@pytest.mark.parametrize("down", [1.0, 6.0])
def test_a_bounce_keeps_the_angular_momentum_and_slides_where_friction_gives_out(edge: float, down: float):
    b = e.bounce(18.0, down, edge, "grass")
    assert b.along_m_s + e.SHARE * b.edge_m_s == pytest.approx(18.0 + e.SHARE * edge, rel=1e-12)
    assert b.up_m_s == pytest.approx(0.675 * down)
    if b.grips:
        assert b.along_m_s - b.edge_m_s == pytest.approx(-e.GRIP * (18.0 - edge), rel=1e-12)
    else:
        assert abs(18.0 - b.along_m_s) == pytest.approx(0.55 * 1.675 * down, rel=1e-12)
        # Friction works against the sliding, so it pushes a fast-turning ball forwards.
        assert (b.along_m_s > 18.0) == (edge > 18.0)


def test_the_ball_flies_on_from_the_bounce():
    landing = e.fly(e.struck(30.0, 10.0, 1.0), e.edge_m_s(40.0))[-1]
    way = e.rebound(PAGE, landing)
    assert (way[0].t_s, way[0].x_m) == (landing.t_s, landing.x_m)
    # The height the page states is that of the way it draws; without the air and the spin it would be 1.4 m.
    assert max(m.y_m for m in way) == e.figures(PAGE).kick_m
    assert way[0].vy_m_s ** 2 / (2 * e.G) == pytest.approx(1.4, abs=0.05)
    assert way[-1].x_m > e.COURT_M


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_m_s": 46.0}, "25 to 45 m/s"),
        ({"spin_rev_s": math.nan}, "-20 to 50 times"),
        ({"angle_deg": 26.0}, "-5 to 25 degrees"),
        ({"height_m": 0.2}, "0.3 to 2 m up"),
        ({"court": "ice"}, "clay or grass"),
    ],
)
def test_it_refuses_shots_outside_the_bounds(change: dict[str, object], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_every_check_holds_and_the_words_say_what_the_page_gets():
    held = {r.key: r for r in results("topspin")}
    assert list(held) == ["level", "spun", "plain", "lift", "drag", "bounce"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    says = {"level": "10.79", "spun": "6.7", "plain": "4.2", "lift": "0.20", "drag": "1.025", "bounce": "13.0"}
    digits: Callable[[str], int] = lambda text: len(text.split(".")[1])  # noqa: E731
    for key, text in says.items():
        assert f"{held[key].measured:.{digits(text)}f}" == text, key
    assert f"{300 / (2 * math.pi):.0f}" == "48" and f"{300 * e.RADIUS_M:.1f}" == "9.9"
    # Nearly twice the weight.
    assert 1.8 < held["drag"].measured / (e.BALL_KG * e.G) < 1.9


def test_the_german_words_carry_the_page_s_figures():
    words = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf8"))["experiments"]["topspin"]
    text = json.dumps([words["sweet"], words["model"], words["computed"]], ensure_ascii=False).replace("\u00a0", " ")
    for figure in (
        "0.33 N, 59 %",
        "4.0° bis 8.2°",
        "6.6° bis 15.0°",
        "1.4°",
        "4.7°",
        "5.1°",
        "23 cm",
        "71 cm",
        "13° statt 20°",
    ):
        assert figure in text, figure
    for figure in (
        "von 63 auf 47 km/h",
        "33 km/h",
        "0.7 m statt 1.0 m",
        "6.8° Spielraum statt 8.4°",
        "4.0° statt 4.2°",
    ):
        assert figure in text, figure
