"""The scales for atoms: the half circles stepped by hand against the closed form, the
plate's lines and bands, the even sequence of atoms, every figure the page's words
state, what the engine refuses, and the six checks.
"""

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import mass_spectrometer as ms

NEON = ms.ELEMENTS["neon"]
START = ms.Look()


def places(**setting) -> list[str]:
    return [f"{d / 10:.1f}" for d in ms.landings_mm(ms.Look(**setting))]


def test_the_shares_are_whole_and_the_means_are_the_tables():
    for isotopes in ms.ELEMENTS.values():
        assert sum(share for _, _, share in isotopes) == pytest.approx(1, abs=1e-12)
        assert all(round(mass) == number for number, mass, _ in isotopes)
    means = {name: f"{ms.mean_u(name):.2f}" for name in ms.ELEMENTS}
    assert means == {"neon": "20.18", "chlorine": "35.45", "krypton": "83.80", "sodium": "22.99"}
    # 90.5, 0.3 and 9.2 of a hundred neon atoms; 76 and 24 of chlorine; krypton has six kinds.
    assert [f"{100 * share:.1f}" for _, _, share in NEON] == ["90.5", "0.3", "9.2"]
    assert [f"{100 * share:.0f}" for _, _, share in ms.ELEMENTS["chlorine"]] == ["76", "24"]
    assert len(ms.ELEMENTS["krypton"]) == 6 and len(ms.ELEMENTS["sodium"]) == 1


def test_a_half_turn_stepped_by_hand_ends_where_the_formula_says():
    mass, volts, tesla = NEON[0][1], 1000.0, 0.2
    push = ms.E_C * tesla / (mass * ms.U_KG)
    steps, x, y, vx, vy = 20_000, 0.0, 0.0, 0.0, ms.speed_m_s(mass, volts)
    dt = math.pi / push / steps
    for _ in range(steps):
        # Leapfrog's exact rotation is not used: the midpoint rule, so the two ways differ.
        mx, my = vx + push * vy * dt / 2, vy - push * vx * dt / 2
        x, y = x + mx * dt, y + my * dt
        vx, vy = vx + push * my * dt, vy - push * mx * dt
    assert x == pytest.approx(ms.landings_mm(START)[0] / 1000, rel=1e-6)
    assert y == pytest.approx(0, abs=1e-6)
    assert dt * steps * 1e6 == pytest.approx(ms.figures(START).half_turn_us)


def test_the_page_s_neon_lands_in_three_lines():
    assert places() == ["20.4", "20.9", "21.4"]
    f = ms.figures(START)
    assert (f.state, f.lines, f.isotopes) == ("apart", 3, 3)
    assert f"{f.gap_mm:.1f}" == "9.9" and f"{f.resolving:.0f}" == "102"
    assert f"{f.speed_km_s:.0f}" == "98" and f"{f.half_turn_us:.1f}" == "3.3"
    assert f"{f.weighed_u:.2f}" == "19.99"
    # One neon atom weighs 33 of the 27th decimal: 0.000 000 000 000 000 000 000 000 033 kg.
    assert f"{NEON[0][1] * ms.U_KG:.2e}" == "3.32e-26"


def test_the_place_gives_the_mass_back_and_the_heavier_lands_farther():
    for look in (START, ms.Look("krypton", 700, 0.35, 0.4)):
        found = ms.landings_mm(look)
        assert list(found) == sorted(found)
        masses = [mass for _, mass, _ in ms.ELEMENTS[look.element]]
        for d, mass in zip(found, masses, strict=True):
            assert ms.weigh_u(d / 1000, look.volts, look.tesla) == pytest.approx(mass, rel=1e-12)
    # Four times the voltage or half the field: twice as far.
    base = ms.radius_m(20, 500, 0.2)
    assert ms.radius_m(20, 2000, 0.2) == pytest.approx(2 * base) == ms.radius_m(20, 500, 0.1)
    # The heavier one is slower and still has more momentum: 98, 96 and 94 km/s.
    speeds = [ms.speed_m_s(mass, 1000) for _, mass, _ in NEON]
    assert [f"{v / 1000:.0f}" for v in speeds] == ["98", "96", "94"]
    assert NEON[2][1] * speeds[2] / (NEON[0][1] * speeds[0]) == pytest.approx(math.sqrt(NEON[2][1] / NEON[0][1]))
    # 10 % more mass, 5 % more way.
    assert f"{100 * (NEON[2][1] / NEON[0][1] - 1):.0f}" == "10"
    assert f"{100 * (speeds[0] / speeds[2] - 1):.0f}" == "5"


def test_an_atom_that_lacks_two_electrons_lands_where_half_the_mass_would():
    assert ms.radius_m(20, 1000, 0.2, charges=2) == pytest.approx(ms.radius_m(10, 1000, 0.2))


def test_a_wide_slit_runs_the_lines_together():
    seen = {slit: ms.figures(ms.Look(slit_mm=slit)) for slit in (1.0, 4.8, 5.0, 5.1, 15.0)}
    assert [seen[s].state for s in seen] == ["apart", "apart", "partly", "merged", "merged"]
    assert [ms.lines(ms.Look("krypton", slit_mm=s)) for s in (1, 2.4, 2.5, 3, 5, 5.2)] == [6, 6, 5, 4, 3, 1]
    assert ms.figures(ms.Look("chlorine", slit_mm=7.5)).state == "apart"
    assert ms.figures(ms.Look("chlorine", slit_mm=7.6)).state == "merged"
    assert ms.figures(ms.Look("sodium", slit_mm=15)).state == "one"
    # A beam a degree off to either side would land 0.03 mm short, far less than a slit of 1 mm.
    assert f"{ms.landings_mm(START)[0] * (1 - math.cos(math.radians(1))):.2f}" == "0.03"


def test_what_flies_too_wide_misses_the_plate():
    far = ms.Look("krypton", tesla=0.1)
    assert (ms.on_plate(far), ms.lines(far), ms.figures(far).state) == (0, 0, "beyond")
    assert ms.profile(far, ms.counts("krypton", 1000)) == ()
    edge = ms.Look("krypton", volts=2040)
    assert 0 < ms.on_plate(edge) < 6 and ms.figures(edge).state == "beyond"


def test_of_a_thousand_atoms_the_shares_come_out():
    assert ms.counts("neon", 1000) == (905, 2, 93)
    assert ms.counts("chlorine", 1000) == (758, 242)
    assert ms.counts("neon", 0) == (0, 0, 0)
    for name, isotopes in ms.ELEMENTS.items():
        found = ms.counts(name, 1000)
        assert sum(found) == 1000
        assert all(abs(n - 1000 * share) < 1.5 for n, (_, _, share) in zip(found, isotopes, strict=True))
    across = [ms.ion("neon", k)[1] for k in range(1000)]
    assert -0.5 <= min(across) < -0.49 and 0.49 < max(across) < 0.5 and abs(sum(across)) < 1.5


def test_the_plate_adds_up_lines_that_overlap():
    found = ms.counts("neon", 1000)
    narrow = ms.profile(START, found)
    assert [n for _, _, n in narrow] == list(found)
    assert all(high - low == pytest.approx(1) for low, high, _ in narrow)
    wide = ms.profile(ms.Look(slit_mm=15), found)
    assert [n for _, _, n in wide] == [905, 907, 1000, 95, 93]
    # Every atom is somewhere: height times width.
    assert sum((high - low) * n for low, high, n in wide) == pytest.approx(15 * 1000)


def test_the_race_through_the_straight_tube():
    times = [ms.tube_us(mass, 1000) for _, mass, _ in NEON]
    assert [f"{t:.1f}" for t in times] == ["15.3", "15.6", "16.0"]
    assert ms.figures(START).tube_us == times[0]


def test_the_engine_refuses_what_the_page_cannot_be():
    for bad in ({"element": "gold"}, {"volts": 499}, {"volts": math.nan}, {"tesla": 0.61}, {"slit_mm": 0}):
        with pytest.raises(ValueError, match=r"the (element|voltage|field|slit) is"):
            ms.Look(**bad)
    for bad in (-1, 1001):
        with pytest.raises(ValueError, match="naught to 1000"):
            ms.counts("neon", bad)


def test_the_six_checks_hold_and_are_what_their_words_state():
    found = {r.key: r for r in results("massspec")}
    assert list(found) == ["sodium", "slit", "gap", "neon", "chlorine", "tube"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["gap"]
    assert f"{found['sodium'].measured:.2f}" == "22.76" and found["sodium"].expected == 22.8
    assert f"{found['slit'].measured:.1f}" == "100.5" and found["slit"].expected == 100
    assert f"{found['gap'].expected:.2f}" == "9.94" and f"{found['gap'].measured:.2f}" == "9.93"
    assert f"{found['neon'].measured:.4f}" == "20.1800" and f"{found['chlorine'].measured:.4f}" == "35.4529"
    assert f"{found['tube'].measured:.2f}" == "27.88"
    # Dempster's sodium at his settings: 10.05 cm away on the page.
    assert f"{ms.figures(ms.Look('sodium', 1433, 0.52, 0.5)).landing_cm:.2f}" == "10.05"
    # Aston's ten in a hundred of 22: 20.2.
    assert pytest.approx(20.2) == 0.9 * 20 + 0.1 * 22
