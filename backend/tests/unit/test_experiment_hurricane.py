"""The storm with an eye: the engine against the figures its page states.

Every figure in the page's sentences is asserted here: the earth's 9.4 m/s at the start and 45 m/s at 100 km without
friction; the nearest point, 27 km from the middle after 7.6 hours at 53 m/s, 189 km/h, 54 km free; 30 % of the
angular momentum left; 174 m/s needed there without friction and 80 to be had; without friction 70 km, 139 km free, at
66 m/s; the equator, 2, 10 and 20 degrees; a rough sea and a deep low; the sea's bound, 66, 88 and 102 m/s, and 66
with Smith and Vogl's coefficients; a step against ten finer ones; the corners, the refusals and the checks' figures.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hurricane_eye, hurricane_figures, hurricane_way

pytestmark = pytest.mark.unit

H = hurricane_eye
PAGE = H.Storm()


def one(value: float | None, digits: int = 1) -> str:
    assert value is not None
    return f"{value:.{digits}f}"


def found(storm: H.Storm) -> H.HurricaneFigures:
    return hurricane_figures(storm, hurricane_way(storm))


def test_the_page_starts_500_km_out_at_15_degrees_over_a_low_of_60_hpa():
    assert (PAGE.start_km, PAGE.latitude_deg, PAGE.low_hpa) == (500.0, 15.0, 60.0)
    # Smith and Vogl's drag over 20 m/s, 2.0·10⁻³, and the depth of their first calculation, 550 m.
    assert (PAGE.drag, H.LAYER_M, PAGE.sea_c) == (2.0, 550.0, 28.0)


def test_the_ring_at_rest_already_goes_round_with_the_earth():
    assert one(found(PAGE).earth_ms) == "9.4"
    # At 100 km it would go round at 45 m/s, 163 km/h, had it lost nothing.
    assert one(H.spun_ms(PAGE, 100_000.0), 0) == "45" and one(3.6 * H.spun_ms(PAGE, 100_000.0), 0) == "163"
    assert H.spun_ms(PAGE, 500_000.0) == 0


def test_the_ring_comes_to_27_km_and_no_nearer():
    f = found(PAGE)
    assert one(f.closest_km, 0) == "27" and one(f.eye_km, 0) == "54" and one(f.hours) == "7.6"
    assert one(f.round_ms, 0) == "53" and one(f.top_ms, 0) == "54" and one(3.6 * f.round_ms, 0) == "189"
    assert one(f.kept_pct, 0) == "30"
    # So friction has taken 70 %.
    assert f.kept_pct is not None and one(100 - f.kept_pct, 0) == "70"
    # Within the 30 to 65 km Wikipedia gives as typical.
    assert f.eye_km is not None and 30 < f.eye_km < 65


def test_nearer_in_the_kept_momentum_would_ask_more_than_the_pressure_gives():
    r = 1000 * float(one(found(PAGE).closest_km, 0))
    assert one(H.spun_ms(PAGE, r), 0) == "174" and one(H.given_ms(PAGE, r), 0) == "80"


def test_without_friction_the_eye_is_wider_and_the_wind_stronger():
    f = found(H.Storm(drag=0.0))
    assert one(f.closest_km, 0) == "70" and one(f.eye_km, 0) == "139" and one(f.round_ms, 0) == "66"
    assert f.kept_pct == pytest.approx(100, abs=1e-6) and f.closest_km == pytest.approx(f.bare_km, rel=1e-7)
    assert f.bare_ms == pytest.approx(f.round_ms, rel=1e-7)


def test_on_the_equator_the_ring_runs_straight_into_the_middle():
    still = found(H.Storm(latitude_deg=0.0))
    assert still.closest_km is still.eye_km is still.kept_pct is still.bare_km is None
    assert still.round_ms == 0 and one(still.top_ms, 0) == "67"
    assert found(H.Storm(latitude_deg=2.0)).eye_km is None
    assert one(found(H.Storm(latitude_deg=5.0)).eye_km, 0) == "16"


def test_farther_from_the_equator_the_middle_stays_wider():
    assert one(found(H.Storm(latitude_deg=10.0)).eye_km, 0) == "34"
    assert one(found(H.Storm(latitude_deg=20.0)).eye_km, 0) == "75"


def test_a_rough_sea_and_a_deep_low_let_the_ring_nearer():
    rough, deep = found(H.Storm(drag=4.0)), found(H.Storm(low_hpa=120.0))
    assert one(rough.eye_km, 0) == "23" and one(rough.round_ms, 0) == "49" and one(rough.kept_pct, 0) == "12"
    assert one(deep.eye_km, 0) == "36" and one(deep.round_ms, 0) == "81"


def test_a_weak_low_far_out_and_far_north_turns_the_ring_round_at_once():
    f = found(H.Storm(latitude_deg=30.0, low_hpa=30.0, drag=1.0, start_km=700.0))
    assert one(f.closest_km, 0) == "543"


def test_the_sea_can_keep_up_88_m_s_at_28_degrees():
    assert one(H.bound_ms(28.0), 0) == "88" and one(H.bound_ms(20.0), 0) == "66" and one(H.bound_ms(32.0), 0) == "102"
    # With Smith and Vogl's 1.1 and 2.0 thousandths in place of a ratio of one.
    assert one(math.sqrt(1.1 / 2.0) * H.bound_ms(28.0), 0) == "66"
    # In a frictionless model low the ring can beat it; the page's own stays under it.
    assert found(PAGE).top_ms < H.bound_ms(28.0)


def test_the_low_falls_all_the_way_in_with_no_eye_of_its_own():
    # The push the engine's slope has at rest over an earth that does not turn: inwards everywhere, strongest inside.
    pushes = [-H._slope(H.Storm(latitude_deg=0.0), (1000.0 * r, 0.0, 0.0, 0.0))[1] for r in range(5, 700, 5)]
    assert all(a > b > 0 for a, b in itertools.pairwise(pushes))


def test_ten_times_finer_steps_change_the_nearest_point_by_less_than_a_metre(monkeypatch: pytest.MonkeyPatch):
    coarse = found(PAGE)
    monkeypatch.setattr(H, "STEP_S", 2.0)
    fine = found(PAGE)
    assert coarse.closest_km is not None and fine.closest_km is not None
    assert abs(1000 * (coarse.closest_km - fine.closest_km)) < 1


def test_every_corner_of_the_sliders_ends():
    ranges = (H.LATITUDE_RANGE, H.LOW_RANGE, H.DRAG_RANGE, H.START_RANGE)
    for latitude, low, drag, start in itertools.product(*ranges):
        w = hurricane_way(H.Storm(latitude, low, drag, start))
        assert len(w.times) == len(w.states) < 20_000
        assert all(a[0] > b[0] for a, b in itertools.pairwise(w.states))
        assert w.middle == (w.states[-1][0] <= H.MIDDLE_M)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"latitude_deg": -1.0}, "0 to 30 degrees"),
        ({"low_hpa": 121.0}, "30 to 120 hPa"),
        ({"drag": math.nan}, "0 to 4 thousandths"),
        ({"start_km": 299.0}, "300 to 700 km"),
        ({"sea_c": 33.0}, "20 to 32 °C"),
    ],
)
def test_refuses_what_the_page_cannot_ask(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        H.Storm(**change)


def test_the_checks_hold_and_read_as_the_page_says():
    cases = {r.key: r for r in results("hurricane")}
    assert list(cases) == ["spin", "nearest", "friction", "equator", "eye", "bound"]
    assert all(r.deviation <= r.tolerance for r in cases.values())
    assert one(cases["spin"].expected) == "66.4" and one(cases["nearest"].expected, 2) == "69.66"
    assert one(cases["friction"].expected) == "30.4" and one(cases["equator"].expected, 2) == "90.55"
    assert one(cases["eye"].measured) == "54.0" and cases["eye"].expected == 47.5
    assert one(cases["bound"].measured) == "84.8"
    # On the equator the pressure 5 km from the middle is 47.1 hPa lower than at the start.
    assert one(60 / (1 + 5 / 100) - 60 / (1 + 500 / 100)) == "47.1"
