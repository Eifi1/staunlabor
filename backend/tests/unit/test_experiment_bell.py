"""The water bell: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import bell as b
from staunlabor.domain.experiments import bell_throw_z_m
from staunlabor.domain.experiments.constants import G
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit

#: Water at 20 °C, kg/m³: the tests' own.
RHO = 998.2


def _taylor(bell: b.Bell) -> float:
    """ρQU/(4πσ), worked out here."""
    q = bell.flow_l_min / 60000
    u = q / (math.pi * bell.nozzle_m**2 / 4)
    return RHO * q * u / (4 * math.pi * bell.tension_n_m)


def _catenary(bell: b.Bell, r: float) -> float:
    """The catenary's height at ``r`` on its way down to the widest point, and
    the widest point's: L − r = a·cosh((z − z_e)/a)."""
    big, start = _taylor(bell), bell.disc_m / 2
    a = (big - start) * math.sin(math.radians(-bell.angle_deg))
    widest = -a * math.acosh((big - start) / a)
    return widest + a * math.acosh(max(1.0, (big - r) / a))


def _independent(bell: b.Bell, ds: float) -> tuple[float, float]:
    """The sheet by the balance as Bush writes it, in its angle ψ from the
    horizontal and the tests' own Runge–Kutta (``tests/unit/ode.py``):
    dψ/ds = (2σ sin ψ/r − ρgt cos ψ)/(ρtu² − 2σ), t = Q/(2πru); its widest
    radius and where it crosses the pipe's radius below the disc, between two
    samples by a straight line."""
    q = bell.flow_l_min / 60000
    u0 = q / (math.pi * bell.nozzle_m**2 / 4)
    sigma, g = bell.tension_n_m, bell.gravity_m_s2

    def rhs(_s: float, y: list[float]) -> list[float]:
        r, z, psi = y
        u = math.sqrt(u0 * u0 - 2 * g * z)
        t = q / (2 * math.pi * r * u)
        turn = (2 * sigma * math.sin(psi) / r - RHO * g * t * math.cos(psi)) / (RHO * t * u * u - 2 * sigma)
        return [math.cos(psi), math.sin(psi), turn]

    trace = rk4(rhs, [bell.disc_m / 2, 0.0, math.radians(bell.angle_deg)], ds, 0.6)
    rs, zs = trace.states[0], trace.states[1]
    pipe = bell.nozzle_m / 2 + 0.001
    for i in range(1, len(rs)):
        if zs[i] < 0 and rs[i] <= pipe < rs[i - 1]:
            f = (rs[i - 1] - pipe) / (rs[i - 1] - rs[i])
            return max(rs[:i]), zs[i - 1] + f * (zs[i] - zs[i - 1])
    raise AssertionError("the independent sheet never reached the pipe")


def test_the_page_s_jet_leaves_at_1_66_m_s_and_its_flat_sheet_would_reach_15_cm():
    bell = b.Bell()
    # Water at 20 °C, 72.8 mN/m; an 8 mm bore in a pipe 5 mm in radius; 400 steps a Taylor radius.
    assert (bell.tension_n_m, b.WATER_TENSION, bell.nozzle_m) == (0.0728, 0.0728, 0.008)
    assert b.pipe_radius_m(bell) == pytest.approx(0.005, abs=1e-15)
    assert b.STEPS_PER_RADIUS == 400
    f = b.figures(bell)
    assert f.speed_m_s == pytest.approx(5 / 60000 / (math.pi * 0.008**2 / 4), rel=1e-14)
    assert f.speed_m_s == pytest.approx(1.66, abs=0.005)
    assert f.weber == pytest.approx(RHO * f.speed_m_s**2 * 0.008 / 0.0728, rel=1e-14)
    assert f.weber == pytest.approx(301, abs=0.5)
    assert f.taylor_m == pytest.approx(_taylor(bell), rel=1e-14)
    assert f.taylor_m == pytest.approx(0.1507, abs=5e-5)
    # Clanet's length, D·We/16, is Taylor's radius; twice the water, four times as far.
    assert f.taylor_m == pytest.approx(0.008 * f.weber / 16, rel=1e-13)
    assert b.taylor_radius_m(b.Bell(flow_l_min=10.0)) == pytest.approx(4 * f.taylor_m, rel=1e-14)


def test_the_page_s_bell_is_23_cm_wide_and_closes_21_cm_below_the_disc_in_0_16_s():
    bell = b.Bell()
    s = b.sheet(bell)
    f = b.figures(bell, s)
    assert s.ends == "closed"
    assert f.width_m == pytest.approx(0.230, abs=5e-4)
    assert s.widest_z_m == pytest.approx(-0.068, abs=5e-4)
    assert f.depth_m == pytest.approx(0.213, abs=5e-4)
    assert s.end_r_m == pytest.approx(b.pipe_radius_m(bell), abs=1e-15)
    assert f.transit_s == pytest.approx(0.157, abs=5e-4)
    assert s.t_s[-1] == f.transit_s
    # Half a millimetre thick at the disc's edge, D²/(8R); 57 µm where it is widest.
    assert f.thickness_m == pytest.approx(0.008**2 / (8 * 0.015), rel=1e-13)
    assert f.thickness_m == pytest.approx(0.000533, abs=5e-7)
    assert f.widest_thickness_m == pytest.approx(57e-6, abs=0.5e-6)
    # Nearly ten times thinner where it is widest than at the disc's edge.
    assert 9 < f.thickness_m / f.widest_thickness_m < 10


def test_the_steps_follow_the_balance_as_bush_writes_it_stepped_independently():
    for bell in (b.Bell(), b.Bell(angle_deg=-30.0), b.Bell(flow_l_min=3.0, angle_deg=15.0, disc_m=0.05)):
        s = b.sheet(bell)
        widest, closes = _independent(bell, 1e-5)
        assert s.ends == "closed"
        assert s.widest_m == pytest.approx(widest, rel=1e-6)
        assert s.end_z_m == pytest.approx(closes, rel=1e-6)


def test_without_gravity_the_bell_is_boussinesq_s_catenary_to_a_billionth():
    for flow, angle in ((5.0, -30.0), (3.0, -45.0), (7.0, -15.0)):
        bell = b.Bell(flow_l_min=flow, angle_deg=angle, gravity_m_s2=0.0)
        s = b.sheet(bell)
        big = _taylor(bell)
        a = (big - bell.disc_m / 2) * math.sin(math.radians(-angle))
        pipe = b.pipe_radius_m(bell)
        assert s.ends == "closed"
        assert s.widest_m == pytest.approx(big - a, rel=1e-9)
        depth = a * (math.acosh((big - bell.disc_m / 2) / a) + math.acosh((big - pipe) / a))
        assert -s.end_z_m == pytest.approx(depth, rel=1e-9)
        # Every point down to the widest lies on it.
        for r, z in zip(s.r_m, s.z_m, strict=True):
            if z < s.widest_z_m:
                break
            assert z == pytest.approx(_catenary(bell, r), abs=1e-9)
    # The page's case: 8.29 cm from the axis at its widest, closed 18.43 cm down.
    s = b.sheet(b.Bell(angle_deg=-30.0, gravity_m_s2=0.0))
    assert s.widest_m == pytest.approx(0.08287, abs=5e-6)
    assert s.end_z_m == pytest.approx(-0.18428, abs=5e-6)


def test_leaving_level_without_gravity_the_sheet_stays_flat_and_ends_at_taylor_s_radius():
    bell = b.Bell(gravity_m_s2=0.0)
    s = b.sheet(bell)
    assert s.ends == "rim"
    assert set(s.z_m) == {0.0}
    assert s.end_r_m == pytest.approx(_taylor(bell), rel=b.RIM_SHARE * 1.01)
    assert s.end_r_m < _taylor(bell)


def test_tilted_up_without_gravity_it_closes_over_the_disc_as_the_mirror_of_the_bell_tilted_down():
    up = b.sheet(b.Bell(angle_deg=30.0, gravity_m_s2=0.0))
    down = b.sheet(b.Bell(angle_deg=-30.0, gravity_m_s2=0.0))
    assert up.ends == "above"
    assert up.end_r_m == pytest.approx(0.0, abs=1e-15)
    assert up.widest_m == pytest.approx(down.widest_m, rel=1e-12)
    assert up.top_m == up.end_z_m
    # The pipe is down there, the axis up here: the mirror closes a pipe's radius further on.
    assert up.end_z_m > -down.end_z_m


def test_the_first_bend_is_the_balance_s_curvature_where_the_sheet_leaves_the_disc():
    bell = b.Bell(angle_deg=-30.0)
    q, r, sigma = 5 / 60000, 0.015, 0.0728
    u = b.speed_m_s(bell)
    t = q / (2 * math.pi * r * u)
    phi = math.radians(60)
    hand = (2 * sigma * math.cos(phi) / r + RHO * G * t * math.sin(phi)) / (RHO * t * u * u - 2 * sigma)
    assert -b.figures(bell).turning_per_m == pytest.approx(hand, rel=1e-13)
    assert hand == pytest.approx(7.11, abs=0.005)
    assert 1 / hand == pytest.approx(0.141, abs=5e-4)
    # Level, it bends sooner than a stone thrown as fast would: radius 25 cm, not U²/g = 28 cm.
    level = b.figures(b.Bell())
    assert -1 / level.turning_per_m == pytest.approx(0.252, abs=5e-4)
    assert level.speed_m_s**2 / G == pytest.approx(0.280, abs=5e-4)


def test_the_thickness_follows_continuity_and_the_speed_bernoulli():
    bell = b.Bell()
    assert b.sheet_speed_m_s(bell, -0.1) == pytest.approx(math.sqrt(b.speed_m_s(bell) ** 2 + 2 * G * 0.1), rel=1e-14)
    assert b.thickness_m(bell, 0.1, -0.1) == pytest.approx(
        5 / 60000 / (2 * math.pi * 0.1 * b.sheet_speed_m_s(bell, -0.1)), rel=1e-14
    )
    s = b.sheet(bell)
    # The water's time: Σ ds/u over the path, the trapezoids' sum.
    total = 0.0
    for i in range(1, len(s.r_m)):
        ds = math.hypot(s.r_m[i] - s.r_m[i - 1], s.z_m[i] - s.z_m[i - 1])
        total += ds / 2 * (1 / b.sheet_speed_m_s(bell, s.z_m[i]) + 1 / b.sheet_speed_m_s(bell, s.z_m[i - 1]))
    assert s.transit_s == pytest.approx(total, rel=1e-5)
    assert s.length_m == pytest.approx(
        sum(math.hypot(s.r_m[i] - s.r_m[i - 1], s.z_m[i] - s.z_m[i - 1]) for i in range(1, len(s.r_m))), rel=1e-5
    )


def test_without_surface_tension_the_water_would_land_49_cm_out_where_the_bell_closes_on_the_pipe():
    bell = b.Bell()
    land = bell.disc_m / 2 + b.speed_m_s(bell) * math.sqrt(2 * b.BASIN_M / G)
    assert land == pytest.approx(0.489, abs=5e-4)
    assert bell_throw_z_m(bell, land) == pytest.approx(-b.BASIN_M, rel=1e-12)
    tilted = b.Bell(angle_deg=20.0)
    assert bell_throw_z_m(tilted, 0.015) == 0.0
    assert bell_throw_z_m(tilted, 0.02) > 0


def test_more_water_makes_a_bigger_bell_until_it_reaches_the_basin_open():
    widths, depths = [], []
    for flow in (2.0, 3.0, 4.0, 5.0, 6.0, 6.5):
        f = b.figures(b.Bell(flow_l_min=flow))
        assert f.ends == "closed"
        widths.append(f.width_m)
        depths.append(f.depth_m)
    assert widths == sorted(widths) and depths == sorted(depths)
    assert widths[2] == pytest.approx(0.150, abs=5e-4) and depths[2] == pytest.approx(0.131, abs=5e-4)
    assert widths[4] == pytest.approx(0.328, abs=5e-4) and depths[4] == pytest.approx(0.313, abs=5e-4)
    open_ = b.sheet(b.Bell(flow_l_min=7.0))
    assert open_.ends == "basin"
    assert open_.end_z_m == pytest.approx(-b.BASIN_M, abs=1e-15)
    assert 2 * open_.widest_m == pytest.approx(0.444, abs=5e-4)


def test_below_1_6_litres_a_minute_no_sheet_leaves_the_disc():
    bell = b.Bell()
    least = b.least_flow_l_min(bell)
    assert least == pytest.approx(1.58, abs=0.005)
    # There Taylor's radius is the disc's.
    assert _taylor(b.Bell(flow_l_min=least)) == pytest.approx(0.015, rel=1e-13)
    assert b.sheet(b.Bell(flow_l_min=least * 0.999)).ends == "none"
    assert b.figures(b.Bell(flow_l_min=least * 0.999)).depth_m is None
    assert b.sheet(b.Bell(flow_l_min=least * 1.01)).ends == "closed"


def test_on_the_moon_the_bell_is_wider_and_far_shallower():
    f = b.figures(b.Bell(gravity_m_s2=1.62))
    assert f.ends == "closed"
    assert f.width_m == pytest.approx(0.282, abs=5e-4)
    assert f.depth_m == pytest.approx(0.077, abs=5e-4)


def test_tilting_the_sheet_and_soaping_the_water_change_the_bell():
    up = b.sheet(b.Bell(angle_deg=20.0))
    assert up.ends == "closed" and up.top_m == pytest.approx(0.0195, abs=5e-4)
    assert up.end_z_m == pytest.approx(-0.117, abs=5e-4)
    down = b.figures(b.Bell(angle_deg=-30.0))
    assert down.width_m == pytest.approx(0.144, abs=5e-4) and down.depth_m == pytest.approx(0.238, abs=5e-4)
    # Half the tension: the bell no longer closes before the basin.
    assert b.sheet(b.Bell(tension_n_m=0.03)).ends == "basin"


def test_every_end_a_sheet_can_take_is_reached_and_none_takes_all_the_steps():
    seen = set()
    for flow in (0.5, 1.6, 2.0, 5.0, 9.0, 12.0):
        for angle in (-60.0, -30.0, 0.0, 30.0, 45.0):
            for gravity in (0.0, 1.62, G):
                for nozzle, disc in ((0.003, 0.01), (0.008, 0.03), (0.015, 0.08)):
                    s = b.sheet(
                        b.Bell(flow_l_min=flow, angle_deg=angle, gravity_m_s2=gravity, nozzle_m=nozzle, disc_m=disc)
                    )
                    seen.add(s.ends)
                    assert len(s.r_m) < b.MAX_STEPS
                    assert len(s.r_m) == len(s.z_m) == len(s.t_s)
    assert seen == {"closed", "above", "basin", "rim", "none"}


@pytest.mark.parametrize(
    "kwargs",
    [
        {"flow_l_min": 0.4},
        {"flow_l_min": 13.0},
        {"nozzle_m": 0.002},
        {"disc_m": 0.009},
        {"disc_m": 0.09},
        {"disc_m": 0.01, "nozzle_m": 0.009},
        {"angle_deg": -61.0},
        {"angle_deg": 46.0},
        {"tension_n_m": 0.01},
        {"gravity_m_s2": -1.0},
        {"gravity_m_s2": 11.0},
    ],
)
def test_an_impossible_bell_is_refused(kwargs: dict[str, float]):
    with pytest.raises(ValueError):
        b.Bell(**kwargs)


def test_the_five_check_cases_hold():
    results = checks.results("bell")
    assert [r.key for r in results] == ["taylor", "exit_bend", "thickness", "catenary_width", "catenary_depth"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by = {r.key: r for r in results}
    assert by["taylor"].measured == pytest.approx(15.07, abs=0.005)
    assert by["exit_bend"].measured == pytest.approx(7.11, abs=0.005)
    assert by["thickness"].measured == pytest.approx(57.1, abs=0.05)
    assert by["catenary_width"].measured == pytest.approx(8.29, abs=0.005)
    assert by["catenary_depth"].measured == pytest.approx(18.43, abs=0.005)
