"""The tone that carries a drop, its engine against what its page says.

Every figure in the page's catalogue sentences is asserted here: the page's drop at 165 dB;
the softest and the loudest level of the three liquids and of other sizes; the shape that
gives way and what was measured; the spheroid's formulas against integrals of their own;
the refusals; and the checks' words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import acoustic_levitation, sound_drop_figures
from staunlabor.domain.experiments import sound_drop as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
#: What the page says others found: the Weber number at which Saroj and Thaokar's drops burst, the aspect ratio at
#: which Andrade and Marzo's drop of 1 mm radius did, and the width over the round drop's in Anilkumar's levitator.
SAROJ_BURST = 1.36
ANDRADE_ASPECT = 2.1
MEASURED_WIDTHS = (1.4, 1.5)


def _w(aspect: float) -> float:
    return 1 - 1 / aspect**2


def _skin(w: float) -> float:
    """The spheroid's surface over the round drop's (Wikipedia, "Spheroid", at the round drop's volume)."""
    e = math.sqrt(w)
    return ((1 - w) ** (-1 / 3) + (1 - w) ** (2 / 3) * math.atanh(e) / e) / 2


def _integral(f, n: int = 20_000) -> float:
    """``∫₀¹ f`` by midpoints."""
    return sum(f((i + 0.5) / n) for i in range(n)) / n


def test_the_page_s_drop_floats_flat_at_165_db():
    f = sound_drop_figures(PAGE)
    assert f.state == "floats"
    assert f"{f.amplitude_pa:.0f}" == "5030"
    assert f"{f.wind_m_s:.1f}" == "12.2"
    assert f"{f.wind_m_s * 3.6:.0f}" == "44"
    assert f"{f.bond:.2f}" == "1.84"
    assert (f"{f.aspect:.2f}", f"{f.width_m * 1000:.2f}", f"{f.height_m * 1000:.2f}") == ("1.41", "1.68", "1.19")
    assert f"{f.carry:.1f}" == "9.2"
    assert f"{f.sag_m * 1e6:.0f}" == "75"
    # The volume is kept.
    assert math.isclose(f.width_m**2 * f.height_m, PAGE.diameter_m**3)
    # The mean suction at a round drop's waist, 9/16·ρv², against the pressure the skin keeps up, 2σ/a.
    stiff = 1.4 * 101_325.0
    assert f"{9 / 16 * f.amplitude_pa**2 / stiff:.0f}" == "100"
    assert f"{2 * engine.LIQUIDS['water'][1] / (PAGE.diameter_m / 2):.0f}" == "194"


def test_between_too_soft_and_too_loud_lie_twelve_decibels():
    f = sound_drop_figures(PAGE)
    assert (f"{f.least_db:.1f}", f"{f.most_db:.1f}") == ("155.8", "167.5")
    assert f"{f.most_db - f.least_db:.0f}" == "12"
    # Not quite four times the pressure.
    assert f"{10 ** ((f.most_db - f.least_db) / 20):.1f}" == "3.9"
    for level, state in ((f.least_db - 1e-6, "falls"), (f.least_db + 1e-6, "floats"), (f.most_db - 1e-6, "floats")):
        assert sound_drop_figures(replace(PAGE, level_db=level)).state == state
    burst = sound_drop_figures(replace(PAGE, level_db=f.most_db + 1e-6))
    assert burst.state == "bursts"
    assert (burst.aspect, burst.width_m, burst.height_m, burst.carry, burst.sag_m) == (None,) * 5
    assert f.most_db - f.least_db < 12
    # At the softest level the drop is almost round.
    assert f"{sound_drop_figures(replace(PAGE, level_db=f.least_db + 1e-6)).aspect:.2f}" == "1.03"
    assert f"{sound_drop_figures(replace(PAGE, level_db=167.0)).aspect:.1f}" == "2.1"
    assert f"{sound_drop_figures(replace(PAGE, level_db=150.0)).carry * 100:.0f}" == "26"


def test_the_size_moves_the_loudest_level_and_hardly_the_softest():
    at = {d: sound_drop_figures(replace(PAGE, diameter_m=d / 1000)) for d in (0.4, 0.75, 1.5, 3.0)}
    assert {d: f"{f.least_db:.1f}" for d, f in at.items()} == {0.4: "155.8", 0.75: "155.8", 1.5: "155.8", 3.0: "155.7"}
    assert {d: f"{f.most_db:.1f}" for d, f in at.items()} == {0.4: "173.2", 0.75: "170.5", 1.5: "167.5", 3.0: "164.5"}
    assert math.isclose(at[0.75].most_db - at[1.5].most_db, 10 * math.log10(2))
    # Past 1.7 mm across the drop is more than a tenth of the wavelength in radius.
    assert sound_drop_figures(replace(PAGE, diameter_m=0.0017)).small
    assert not sound_drop_figures(replace(PAGE, diameter_m=0.0018)).small


def test_ethanol_stands_less_and_mercury_more():
    limits = {}
    for liquid in engine.LIQUIDS:
        f = sound_drop_figures(replace(PAGE, liquid=liquid))
        limits[liquid] = (f"{f.least_db:.1f}", f"{f.most_db:.1f}")
    assert limits == {"water": ("155.8", "167.5"), "ethanol": ("154.7", "162.4"), "mercury": ("167.0", "175.8")}
    # Every drop the engine takes has a level that carries it and leaves it whole.
    for liquid in engine.LIQUIDS:
        for d in (engine.SMALLEST_M, engine.LARGEST_M):
            f = sound_drop_figures(engine.Setup(liquid, d, 160.0))
            assert engine.QUIETEST_DB < f.least_db < f.most_db < engine.LOUDEST_DB


def test_louder_than_a_measure_of_3_27_no_spheroid_is_at_rest():
    assert f"{engine.BOND_BURST:.2f}" == "3.27"
    for step in (1e-5, 1e-3, 0.03):
        assert engine.bond_at(engine.W_BURST - step) < engine.BOND_BURST
        assert engine.bond_at(engine.W_BURST + step) < engine.BOND_BURST
    assert f"{engine.aspect(engine.W_BURST):.2f}" == "3.72"
    assert f"{engine.aspect(engine.W_BURST) ** (1 / 3):.2f}" == "1.55"
    rising = [engine.bond_at(i * engine.W_BURST / 300) for i in range(301)]
    assert rising == sorted(rising)
    assert engine.flatness(engine.BOND_BURST + 1e-9) is None


def test_the_measured_drops_burst_near_there_and_elsewhere_earlier():
    low, high = engine.MEASURED_BONDS
    assert (low, high) == (2.6, 3.6)
    assert low < engine.BOND_BURST < high
    seen = sound_drop_figures(PAGE).measured_db
    assert seen is not None
    assert [f"{db:.1f}" for db in seen] == ["166.5", "167.9"]
    # Only for water, and for the sizes they name.
    assert sound_drop_figures(replace(PAGE, liquid="ethanol")).measured_db is None
    assert sound_drop_figures(replace(PAGE, diameter_m=0.0005)).measured_db is None
    assert sound_drop_figures(replace(PAGE, diameter_m=0.0025)).measured_db is None
    assert f"{engine.level_at(PAGE, SAROJ_BURST):.1f}" == "163.7"
    # Anilkumar's drops at 40 kHz: 0.7 to 2.0 mm across.
    assert [f"{2000 * kr / engine.wavenumber():.1f}" for kr in engine.MEASURED_SIZES] == ["0.7", "2.0"]
    # The model's last shape is flatter than those measured.
    last = engine.aspect(engine.W_BURST)
    assert last > ANDRADE_ASPECT
    assert last ** (1 / 3) > max(MEASURED_WIDTHS)


def test_a_slightly_flat_drop_follows_the_round_drop_s_suction():
    """``χ ≈ 1 + (9/64)·Ba``: the suction ``(9/16)ρv²sin²θ`` on the sphere against the skin's
    ``4σε/a`` for a bulge ``ε·P₂``."""
    for measure in (1e-4, 1e-3):
        w = engine.flatness(measure)
        assert w is not None
        assert math.isclose(engine.aspect(w) - 1, 9 / 64 * measure, rel_tol=2 * measure + 1e-6)


def test_the_spheroid_s_skin_and_the_air_it_carries_match_their_integrals():
    for ratio in (1.02, 1.1, 1.12, 1.5, 2.0, 3.7):
        w = _w(ratio)
        # The skin by rings: z = c·u, the ring's radius A·√(1 − u²), for the round drop's radius 1.
        wide, high = ratio ** (1 / 3), ratio ** (-2 / 3)
        ring = _integral(lambda u, a=wide, c=high: a * math.sqrt(c * c * (1 - u * u) + a * a * u * u))
        assert math.isclose(_skin(w), ring, rel_tol=1e-7)
        # α = ∫₀^∞ χ²dt/((1 + t)^(3/2)(χ² + t)) with 1 + t = 1/u².
        alpha = _integral(lambda u, x=ratio: 2 * x * x * u * u / (1 + (x * x - 1) * u * u))
        assert math.isclose(engine.added_mass(w), alpha / (2 - alpha), rel_tol=1e-7)
    # The sphere's half, and the thin disc's (8/3)ρR³ over the drop's volume.
    assert math.isclose(engine.added_mass(0.0), 0.5)
    thin = 1000.0
    assert math.isclose(engine.added_mass(_w(thin)), 8 / 3 * thin / (4 / 3 * math.pi), rel_tol=5e-3)


def test_the_shape_is_the_one_of_least_energy():
    for measure in (0.05, 0.58, 1.84, 3.0):
        rest = engine.flatness(measure)
        assert rest is not None

        def energy(w: float, ba: float = measure) -> float:
            return _skin(w) - ba / 12 * (1 + engine.added_mass(w))

        assert energy(rest) < min(energy(rest * 0.99), energy(rest * 1.005))
        h = 1e-5
        slope = (_skin(rest + h) - _skin(rest - h)) / (engine.added_mass(rest + h) - engine.added_mass(rest - h))
        assert 12 * slope == pytest.approx(measure, rel=1e-5)


def test_the_series_and_the_closed_forms_meet():
    below, above = engine.SERIES_W - 1e-12, engine.SERIES_W
    for f in (engine.added_mass, engine.bond_at):
        assert math.isclose(f(below), f(above), rel_tol=1e-10)


def test_a_round_drop_is_carried_as_the_bead_in_sound_is():
    """The page ``acoustic``'s water bead, which has the air's lift besides, 0.01 dB apart."""
    bead = acoustic_levitation.figures(acoustic_levitation.Levitator(level_db=160.0, material="water"))
    drop = sound_drop_figures(engine.Setup(diameter_m=1e-4, level_db=160.0))
    assert drop.least_db == pytest.approx(bead.threshold_db, abs=0.01)
    assert math.isclose(engine.contrast(0.0), 5 / 6)


def test_the_page_s_liquids_are_the_sources_():
    assert engine.LIQUIDS == {"water": (1000.0, 0.0728), "ethanol": (789.45, 0.02227), "mercury": (13_546.0, 0.4865)}


def test_what_is_no_drop_is_refused():
    for change, words in (
        ({"liquid": "honey"}, "water, ethanol or mercury"),
        ({"diameter_m": 0.00009}, "0.1 mm to 4 mm"),
        ({"diameter_m": 0.0041}, "0.1 mm to 4 mm"),
        ({"diameter_m": math.nan}, "0.1 mm to 4 mm"),
        ({"level_db": 139.0}, "140 dB to 190 dB"),
        ({"level_db": math.inf}, "140 dB to 190 dB"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    for measure in (-1.0, math.nan):
        with pytest.raises(ValueError, match="naught or more"):
            engine.flatness(measure)


def test_the_checks_hold_and_say_what_the_page_says():
    from staunlabor.domain.checks import soundlift

    found = {r.key: (r.expected, r.measured, r.tolerance) for r in results("soundlift")}
    assert list(found) == ["burst", "wide", "wind", "least", "twice", "half"]
    for key, (expected, measured, tolerance) in found.items():
        assert abs(measured - expected) <= tolerance * abs(expected), key
    shown = {key: (f"{expected:.2f}", f"{measured:.2f}") for key, (expected, measured, _) in found.items()}
    assert shown == {
        "burst": ("3.10", "3.27"),
        "wide": ("1.45", "1.55"),
        "wind": ("5.78", "5.81"),
        "least": ("155.80", "155.79"),
        "twice": ("2.00", "2.00"),
        "half": ("3.01", "3.01"),
    }
    twice = soundlift.CASES[4].setting["level_db"]
    assert f"{twice:.1f}" == "166.8"
    assert f"{engine.bond(engine.Setup(level_db=float(twice))):.2f}" == "2.80"
    assert f"{soundlift.CASES[2].setting['level_db']:.1f}" == "158.6"
    assert f"{sound_drop_figures(engine.Setup(level_db=167.505)).width_m * 1000:.2f}" == "2.32"
