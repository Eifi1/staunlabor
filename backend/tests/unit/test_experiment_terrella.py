"""The terrella: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math
from functools import cache

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import terrella as e

pytestmark = pytest.mark.unit

START = e.Terrella()
#: The stream's first electrons, as the page and the checks fly them.
FIRST = 3000


@cache
def _stream(field_t: float = e.FIELD_T, energy_ev: float = e.ENERGY_EV, tilt_deg: float = 0.0) -> tuple:
    t = e.Terrella(field_t, energy_ev, tilt_deg)
    return t, e.stream(t, e.SEED, 0, FIRST)


def _latitudes(field_t: float = e.FIELD_T, energy_ev: float = e.ENERGY_EV, tilt_deg: float = 0.0) -> list[float]:
    t, flights = _stream(field_t, energy_ev, tilt_deg)
    return [e.latitude_deg(t, f.strike) for f in flights if f.strike is not None]


def test_the_page_s_globe_magnet_and_electrons():
    assert (e.GLOBE_RADIUS_M, e.FIELD_T, e.ENERGY_EV, e.TILT_DEG) == (0.05, 0.034, 1000.0, 0.0)
    assert (e.MIN_FIELD_T, e.MAX_FIELD_T, e.MIN_ENERGY_EV, e.MAX_ENERGY_EV, e.MOST_TILT_DEG) == (
        0.005,
        0.06,
        250.0,
        5000.0,
        60.0,
    )
    assert round(e.REST_EV / 1e6, 8) == 0.51099895
    f = e.figures(START)
    # 1 keV: 18.7 Mm/s, γ = 1.002; a gyroradius of 3.1 mm at the equator, half at the poles.
    assert round(f.speed_m_s / 1e6, 1) == 18.7 and round(f.gamma, 3) == 1.002
    assert round(f.gyroradius_m * 1000, 2) == 3.14 and f.pole_gyroradius_m == f.gyroradius_m / 2
    # The globe 15.9 gyroradii across its radius; the magnet 42.5 A·m²; Störmer's length 20 cm.
    assert round(f.kappa, 1) == 15.9 and round(f.moment_a_m2, 1) == 42.5
    assert round(f.stormer_m * 100, 1) == 20.0
    # The forbidden ring reaches 8.3 cm out on the equator, 0.414 Störmer lengths; it meets the globe at 42.3°.
    assert round(f.equator_boundary_m * 100, 1) == 8.3 and round(f.equator_boundary_m / f.stormer_m, 3) == 0.414
    assert round(f.stormer_latitude_deg, 1) == 42.3


def test_stormer_s_length_is_the_globe_s_radius_times_root_kappa():
    for t in (START, e.Terrella(0.005, 5000.0), e.Terrella(0.06, 250.0, 20.0)):
        moment = e.moment_a_m2(t.field_t)
        by_hand = math.sqrt(moment * e.ELEMENTARY_CHARGE_C * e.MU0_OVER_4PI / e.momentum(t.energy_ev))
        assert e.stormer_length_m(t) == pytest.approx(by_hand, rel=1e-14)
        assert e.frame(t).stormer == pytest.approx(by_hand / e.GLOBE_RADIUS_M, rel=1e-14)


def test_the_series_gives_cosine_and_sine_to_the_last_bits():
    for deg in range(-90, 91):
        c, s = e.cos_sin(math.radians(deg))
        # Over the tilt's 60° either way to a bit or two, a right angle to 4 · 10⁻¹⁶.
        near = 3e-16 if abs(deg) <= 60 else 1e-15
        assert c == pytest.approx(math.cos(math.radians(deg)), abs=near)
        assert s == pytest.approx(math.sin(math.radians(deg)), abs=near)


def test_the_field_is_the_dipole_s_twice_as_strong_at_the_poles_and_leaning_with_the_tilt():
    f = e.frame(START)
    assert math.hypot(*e.field(f, 1.0, 0.0, 0.0)) == pytest.approx(1.0, rel=1e-15)
    top = e.field(f, 0.0, 0.0, 1.0)
    # Out of the globe at the top: the magnet's north pole is up.
    assert top == pytest.approx((0.0, 0.0, 2.0), abs=1e-15)
    tilted = e.frame(e.Terrella(tilt_deg=30.0))
    pole = (tilted.mx, 0.0, tilted.mz)
    assert pole == pytest.approx((-0.5, 0.0, math.sqrt(3) / 2), abs=1e-15)
    assert e.field(tilted, *pole) == pytest.approx(tuple(2 * c for c in pole), abs=1e-15)
    # In tesla, at the globe's equator: 34 mT.
    assert math.hypot(*e.field_t(START, (0.0, -e.GLOBE_RADIUS_M, 0.0))) == pytest.approx(0.034, rel=1e-15)


def test_stormer_s_boundary_meets_the_globe_where_its_equation_says():
    for t in (START, e.Terrella(0.06, 250.0), e.Terrella(0.017, 1000.0)):
        c = math.cos(math.radians(e.stormer_latitude_deg(t)))
        assert e.frame(t).stormer * c * c / (1 + math.sqrt(1 + c**3)) == pytest.approx(1.0, rel=1e-12)
    # A magnet so weak that the boundary lies inside the globe: every latitude is open.
    weak = e.Terrella(0.005, 5000.0)
    assert e.stormer_latitude_deg(weak) == 0.0 and round(e.stormer_length_m(weak) * 100, 1) == 5.1
    assert e.stormer_cosine(1 / (1 + math.sqrt(2))) == 1.0
    assert round(e.stormer_latitude_deg(e.Terrella(0.06, 250.0)), 1) == 58.3


def test_a_stream_s_electrons_are_drawn_each_from_its_own_seed():
    f = e.frame(START)
    near, far, high = e.window(f)
    assert (round(near, 2), round(far, 2), round(high, 2)) == (-3.5, 9.48, 5.49)
    for n in range(200):
        (x, y, z), u = e.launch(f, e.SEED, n)
        assert x == -e.LAUNCH_X and near <= y <= far and -high <= z <= high
        assert math.sqrt(sum(c * c for c in u)) == pytest.approx(1.0, rel=1e-15)
        assert math.hypot(u[1], u[2]) / u[0] <= e.SPREAD + 1e-15
    # Electron 7 is the same whichever stretch of the stream it is flown in.
    assert e.stream(START, e.SEED, 5, 4)[2] == e.electron(START, e.SEED, 7)
    assert e.launch(f, 2**32 - 1, 1) == e.launch(f, 0, 0)
    first = next(e.uniforms(1))
    assert first == pytest.approx(0.6270739405881613, rel=1e-15)


def test_the_step_keeps_the_speed_and_stormer_s_integral():
    f = e.frame(START)
    worst = 0.0
    for n in range(FIRST):
        flight = e.electron(START, e.SEED, n)
        if flight.strike is None:
            continue
        start, u = e.launch(f, e.SEED, n)
        assert math.sqrt(sum(c * c for c in flight.direction)) == pytest.approx(1.0, abs=1e-14)
        q0 = e.stormer_integral(f, start, u)
        worst = max(worst, abs(e.stormer_integral(f, flight.strike, flight.direction) - q0) / abs(q0))
    # Within half a percent at the end of every flight that strikes.
    assert worst < 0.005


def _plain_step(f: e.Frame, p: tuple[float, float, float], u: tuple[float, float, float]):
    """The same flight, the turn over this step's own length: Boris with a
    changing step done plainly, which the engine does not do. Where it ends."""
    for _ in range(e.MOST_STEPS):
        bx, by, bz = e.field(f, *p)
        h = min(e.TURN / (f.kappa * math.hypot(bx, by, bz)), e.REACH * math.hypot(*p))
        tx, ty, tz = (-f.kappa * h / 2 * b for b in (bx, by, bz))
        ux, uy, uz = u
        px, py, pz = ux + (uy * tz - uz * ty), uy + (uz * tx - ux * tz), uz + (ux * ty - uy * tx)
        k = 2 / (1 + tx * tx + ty * ty + tz * tz)
        u = (ux + k * (py * tz - pz * ty), uy + k * (pz * tx - px * tz), uz + k * (px * ty - py * tx))
        p = (p[0] + h * u[0], p[1] + h * u[1], p[2] + h * u[2])
        if math.hypot(*p) <= 1:
            return p, u
    raise AssertionError("the plain step's electron did not strike")


def test_the_step_s_own_length_for_the_turn_lets_electrons_strike_where_stormer_forbids():
    """Why the engine turns over the mean of two steps: with the step's own
    length, two of the start's electrons strike at 38.9° north and 34.6° south,
    below Störmer's 42.3°, their integral 20 % and 30 % off; the engine's do
    not strike below it."""
    f = e.frame(START)
    limit = e.stormer_latitude_deg(START)
    drifts = []
    for n, lat in ((101, 38.9), (2466, -34.6)):
        start, u = e.launch(f, e.SEED, n)
        end, last = _plain_step(f, start, u)
        assert round(e.latitude_deg(START, end), 1) == lat and abs(lat) < limit
        drifts.append(abs(e.stormer_integral(f, end, last) / e.stormer_integral(f, start, u) - 1))
        flight = e.electron(START, e.SEED, n)
        assert flight.strike is None or abs(e.latitude_deg(START, flight.strike)) >= limit
    assert [round(d, 2) for d in drifts] == [0.2, 0.3]


def test_a_flight_s_path_runs_from_its_launch_to_where_it_struck():
    t, flights = _stream()
    n = next(i for i, fl in enumerate(flights) if fl.strike is not None)
    kept = e.electron(t, e.SEED, n, keep=10)
    assert kept.path[0] == e.launch(e.frame(t), e.SEED, n)[0] and kept.path[-1] == kept.strike
    assert len(kept.path) == kept.steps // 10 + 2 - (kept.steps % 10 == 0)
    assert math.sqrt(sum(c * c for c in kept.strike)) == pytest.approx(1.0, abs=1e-12)
    missed = next(i for i, fl in enumerate(flights) if fl.kind == "escaped")
    gone = e.electron(t, e.SEED, missed, keep=7)
    assert math.sqrt(sum(c * c for c in gone.path[-1])) > e.ESCAPE


def test_the_page_s_stream_comes_down_in_two_bands_above_stormer_s_latitude():
    t, flights = _stream()
    lats = _latitudes()
    # Of the first 3000 electrons 40 strike, 19 in the north and 21 in the south, the rest fly on.
    assert len(lats) == 40 and sum(1 for x in lats if x > 0) == 19
    assert sum(1 for fl in flights if fl.kind == "escaped") == 2960
    # Between 43.6° and 64.5°: none below Störmer's 42.3°.
    assert round(min(abs(x) for x in lats), 1) == 43.6 and round(max(abs(x) for x in lats), 1) == 64.5
    assert e.lowest_latitude_deg(t, flights) == min(abs(x) for x in lats)
    assert e.lowest_latitude_deg(t, ()) is None


def test_no_electron_strikes_below_stormer_s_latitude():
    for setting in ((e.FIELD_T, e.ENERGY_EV, 0.0), (0.06, 1000.0, 0.0), (0.06, 250.0, 0.0), (0.017, 1000.0, 0.0)):
        t, _ = _stream(*setting)
        lats = _latitudes(*setting)
        assert lats and min(abs(x) for x in lats) >= e.stormer_latitude_deg(t), setting
    # 60 mT: 50.8°, at 0.25 keV 58.3°; 17 mT: 24.9°.
    assert round(e.stormer_latitude_deg(e.Terrella(0.06, 1000.0)), 1) == 50.8
    assert round(e.stormer_latitude_deg(e.Terrella(0.017, 1000.0)), 1) == 24.9


def test_a_weak_magnet_lets_them_strike_down_to_the_equator():
    lats = _latitudes(0.005, 5000.0)
    assert len(lats) == 402 and min(abs(x) for x in lats) < 1


def test_the_tilted_magnet_takes_the_strikes_to_the_pole_it_leans_to_the_stream():
    towards = _latitudes(tilt_deg=30.0)
    away = _latitudes(tilt_deg=-30.0)
    # Leant 30° towards the stream: 7 strikes, all in the north; away: 9, all in the south.
    assert len(towards) == 7 and all(x > 0 for x in towards)
    assert len(away) == 9 and all(x < 0 for x in away)
    assert round(min(towards)) == 68 and round(max(towards)) == 71


def test_electrons_from_beyond_the_window_never_strike():
    f = e.frame(START)
    near, far, high = e.window(f)
    for k in range(60):
        side = k % 3
        y = far + 0.5 + k * 0.2 if side == 0 else near - 0.5 - k * 0.05 if side == 1 else 0.5 * (near + far)
        z = 0.0 if side < 2 else high + 0.5 + k * 0.1
        assert e.fly(f, (-e.LAUNCH_X, y, z), (1.0, 0.0, 0.0)).strike is None


def test_the_engine_refuses_what_the_terrella_cannot_be():
    with pytest.raises(ValueError, match="5 to 60 mT"):
        e.Terrella(field_t=0.1)
    with pytest.raises(ValueError, match=r"0\.25 to 5 keV"):
        e.Terrella(energy_ev=10.0)
    with pytest.raises(ValueError, match="60°"):
        e.Terrella(tilt_deg=70.0)
    with pytest.raises(ValueError, match="right angle"):
        e.cos_sin(2.0)
    with pytest.raises(ValueError, match="more than nothing"):
        e.stormer_cosine(0.0)
    with pytest.raises(ValueError, match="needs a field"):
        e.gyroradius_m(1000.0, 0.0)
    with pytest.raises(ValueError, match="2³² − 1"):
        next(e.uniforms(-1))
    with pytest.raises(ValueError, match="from naught"):
        e.launch(e.frame(START), 1, -1)
    with pytest.raises(ValueError, match="100 000"):
        e.stream(START, 1, 0, 100_001)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("terrella")
    assert [r.key for r in results] == ["gyroradius", "dipole", "stormer", "ring", "speed"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by = {r.key: r for r in results}
    # The numbers the cases' words give.
    assert round(by["gyroradius"].measured, 3) == 3.138
    assert round(by["dipole"].measured, 2) == 56.49
    assert round(by["stormer"].measured, 2) == 19.96
    assert round(by["ring"].expected, 2) == 42.28 and round(by["ring"].measured, 2) == 43.59
    assert round(by["ring"].deviation * 100, 1) == 3.1
    assert round(by["speed"].measured, 3) == 18.728 and by["speed"].deviation < 1e-13
    assert [r.derived for r in results] == [False, False, False, True, True]
    # The longest of the first 3000 flights: 3161 steps.
    assert max(fl.steps for fl in _stream()[1]) == 3161


def test_the_sources_say_what_the_page_says_of_them():
    said = " ".join(s.quote for c in checks.cases("terrella") for s in c.sources)
    for words in (
        "r_c = p⊥/(|q| B)",
        "is called the Störmer length",
        "cos²λ/(1 + √(1 + cos³λ))",
        "the speed of the particle is therefore constant",
        "s = 2h/(1 + h²)",
        "9.109 383 7139",
    ):
        assert words in said, words
