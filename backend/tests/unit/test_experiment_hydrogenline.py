"""Hydrogen's whisper: every figure the page's words state, the speeds and places against each other, the arms against the paper
they are from, the gas against its mean and against thin gas, and the bounds."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.hydrogenline import CASES
from staunlabor.domain.experiments import hyperfine_21cm as engine
from staunlabor.domain.experiments.hyperfine_21cm import Setup

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/hydrogenline"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
MEASURED = engine.MEASURED_KMS


def words(code: str) -> str:
    """All of the page's words in a language, decimal points and plain spaces."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8")
    return json.dumps(json.loads(text), ensure_ascii=False).replace("\u00a0", " ").replace(",", ".")


def rounded(setup: Setup) -> list[float]:
    return [round(distance, 1) for distance in engine.places(setup)[1]]


def test_the_wave_and_how_a_speed_shifts_it() -> None:
    assert round(engine.LINE_MHZ, 1) == 1420.4
    assert round(engine.LINE_MHZ, 3) == 1420.406
    assert round(engine.LIGHT_KMS / engine.LINE_MHZ / 10) == 21
    assert round(1000 * engine.LINE_MHZ / engine.LIGHT_KMS, 1) == 4.7
    assert engine.figures(Setup(speed=100.0)).mhz < engine.LINE_MHZ < engine.figures(Setup(speed=-100.0)).mhz


def test_an_atom_waits_eleven_million_years_and_a_nanogram_is_enough() -> None:
    assert round(1 / engine.RATE_PER_S / 3.15576e7 / 1e6) == 11
    atoms = engine.atoms_per_wave()
    assert round(atoms / 1e14, 1) == 4.7
    # An atom of hydrogen weighs 1.6735e-27 kg.
    assert 0.7e-9 < atoms * 1.6735e-24 < 1e-9
    # The step is 0.068 K high: three quarters stand on it in any gas between the stars.
    step_k = 6.62607015e-34 * engine.LINE_MHZ * 1e6 / 1.380649e-23
    for kelvin in (25.0, 250.0, 8000.0):
        upper = 3 * math.exp(-step_k / kelvin)
        assert upper / (1 + upper) == pytest.approx(engine.READY, rel=1e-3)


def test_the_two_places_of_one_speed_and_the_single_ones() -> None:
    assert rounded(Setup(30.0, 42.0)) == [2.6, 11.5]
    assert rounded(Setup(50.0, -32.0)) == [12.9]
    assert rounded(Setup(50.0, -22.0)) == [12.1]
    assert rounded(Setup(50.0, -42.0)) == [13.8]
    assert rounded(Setup(120.0, -32.0)) == [2.5]
    assert rounded(Setup(120.0, -59.5)) == [5.0]
    # No faster than at the nearest point to the centre, where the two places are one.
    assert rounded(Setup(30.0, 118.0)) == [7.1]
    assert engine.places(Setup(30.0, 119.0)) == (None, ())
    assert engine.places(Setup(120.0, 30.0)) == (None, ())
    # Speed naught is the Sun's ring: here, and once more on its other side.
    assert rounded(Setup(50.0, 0.0)) == [0.0, 10.5]
    for longitude in (90.0, 120.0, 180.0 + 90.0):
        assert engine.places(Setup(longitude, 0.0)) == (pytest.approx(engine.SUN_KPC), (pytest.approx(0, abs=1e-9),))


@pytest.mark.parametrize("longitude", [10.0, 50.0, 100.0, 200.0, 290.0, 340.0])
@pytest.mark.parametrize("rotation", [150.0, 236.0])
def test_the_gas_at_a_place_has_the_speed_the_place_was_found_by(longitude: float, rotation: float) -> None:
    found = 0
    for speed in range(-200, 201, 5):
        ring, cuts = engine.places(Setup(longitude, float(speed), rotation))
        assert (ring is None) == (not cuts)
        for distance in cuts:
            radius = engine.radius_at(distance, longitude)
            if len(cuts) == 2 or distance > 1e-6:
                assert radius == pytest.approx(ring, abs=0.001)
                assert engine.speed_at(radius, longitude, rotation) == pytest.approx(speed, abs=0.1)
            found += 1
    assert found > 5


@pytest.mark.parametrize("longitude", [150.0, 210.0, 120.0])
def test_outwards_every_speed_has_one_place(longitude: float) -> None:
    speeds = [engine.speed_at(engine.radius_at(k / 10, longitude), longitude, MEASURED) for k in range(1, 170)]
    assert speeds in (sorted(speeds), sorted(speeds, reverse=True))


def test_without_rotation_or_across_the_sight_the_speed_tells_no_place() -> None:
    assert not engine.figures(Setup(rotation=0.0)).tells
    for longitude in (0.0, 1.0, 180.0, 359.0):
        figures = engine.figures(Setup(longitude, 0.0))
        assert not figures.tells
        assert figures.places_kpc == ()
    still = engine.spectrum(50.0, 0.0)
    assert engine.SPEED_KMS[0] + engine.STEP_KMS * still.index(max(still)) == 0
    assert still == pytest.approx(still[::-1], rel=1e-9, abs=1e-9)


def test_a_slow_rotation_tells_no_place_in_a_direction_that_otherwise_does() -> None:
    for longitude, rotation in ((90.0, 9.0), (90.0, 5.0), (50.0, 10.0)):
        assert not engine.figures(Setup(longitude, 0.0, rotation)).tells
        assert engine.figures(Setup(longitude, 0.0, MEASURED)).tells


def test_the_jostling_shines_at_speeds_no_circle_has() -> None:
    for speed, brightness in ((125.0, 152), (130.0, 93)):
        figures = engine.figures(Setup(30.0, speed))
        assert figures.places_kpc == ()
        assert round(figures.brightness_k) == brightness
    assert engine.figures(Setup(120.0, 30.0)).places_kpc == ()
    assert engine.figures(Setup(120.0, 30.0)).brightness_k < 0.5


def test_a_kiloparsec_is_3260_light_years() -> None:
    light_year_cm = engine.LIGHT_KMS * 1e5 * 365.25 * 86_400
    assert round(engine.KPC_CM / light_year_cm, -1) == 3260
    for code in CODES:
        # Commas have become points.
        assert ("1 kpc is 3.260 " if code == "en" else "3260 ") in words(code), code


def test_the_arms_are_seen_edge_on_where_the_paper_has_them() -> None:
    """Table 2 names a direction for the arms' edges in the fourth quadrant; the page's own arms give the same."""
    named = {"scutum": 306.1, "sagittarius": 285.6}
    for arm in engine.ARMS:
        if arm.key not in named:
            continue
        seen = []
        for tenth in range(-900, 0):
            angle, radius = math.radians(tenth / 10), engine.arm_radius(arm, tenth / 10)
            seen.append(math.atan2(radius * math.sin(angle), engine.SUN_KPC - radius * math.cos(angle)))
        assert 360 + math.degrees(min(seen)) == pytest.approx(named[arm.key], abs=0.4)


def test_the_arms_have_no_step_at_their_bends() -> None:
    for arm in engine.ARMS:
        assert arm.drawn[0] <= arm.measured[0] < arm.measured[1] <= arm.drawn[1]
        for bend in (arm.bend_deg, arm.far_bend_deg):
            if bend is not None:
                assert engine.arm_radius(arm, bend - 1e-6) == pytest.approx(
                    engine.arm_radius(arm, bend + 1e-6), rel=1e-6
                )


def test_the_start_runs_through_three_arms_that_the_spectrum_keeps_apart() -> None:
    crossed = engine.figures(Setup()).crossings
    assert [(c.arm, round(c.distance, 1), round(c.speed)) for c in crossed] == [
        ("perseus", 10.2, 3),
        ("outer", 12.9, -32),
        ("scutum", 20.4, -91),
    ]
    received = engine.spectrum(50.0, MEASURED)
    peaks = [
        round(engine.SPEED_KMS[0] + engine.STEP_KMS * k)
        for k in range(1, len(received) - 1)
        if received[k - 1] < received[k] >= received[k + 1] and received[k] > 5
    ]
    assert peaks == [-90, -32, 4, 52]


def test_every_direction_meets_an_arm_and_no_gas_leaves_the_scale() -> None:
    for longitude in range(361):
        assert 1 <= len(engine.crossings(float(longitude), MEASURED)) <= 8
    for longitude in range(0, 361, 5):
        received = engine.spectrum(float(longitude), engine.ROTATION_KMS[1])
        assert max(received) <= engine.SPIN_K
        # At the ends of the scale there is nothing left to receive.
        assert max(received[0], received[-1]) < 15


def test_the_gas_is_on_average_what_was_measured_and_the_arms_hold_the_rest() -> None:
    held = mean = 0.0
    for step in range(120):
        radius = 7 + 13 * (step + 0.5) / 120
        smooth = engine.ATOMS_CM3 * math.exp(-(radius - engine.SUN_KPC) / engine.FALL_KPC)
        for angle in range(-180, 180, 4):
            held += radius * engine.density(radius, angle)
            mean += radius * smooth
    assert held / mean == pytest.approx(1, abs=0.15)
    assert engine.GAP_SHARE == 0.2
    assert round(engine.GAP_SHARE + engine.ARM_SHARE, 1) == 2.9
    assert engine.density(2.9, 0.0) == engine.density(25.1, 0.0) == 0


def test_thin_gas_shines_as_brightly_as_there_is_gas(monkeypatch: pytest.MonkeyPatch) -> None:
    """With a hundredth of the gas the spectrum's area is the column over the constant."""
    monkeypatch.setattr(engine, "ATOMS_CM3", engine.ATOMS_CM3 / 1000)
    column = 0.0
    for k in range(663):
        distance = (k + 0.5) * engine.STEP_KPC
        radius = engine.radius_at(distance, 120.0)
        angle = math.degrees(
            math.atan2(distance * math.sin(math.radians(120)), engine.SUN_KPC - distance * math.cos(math.radians(120)))
        )
        column += engine.density(radius, angle) * engine.STEP_KPC * engine.KPC_CM
    area = sum(engine.spectrum(120.0, MEASURED)) * engine.STEP_KMS
    assert area == pytest.approx(column / engine.COLUMN, rel=2e-3)


def test_what_dust_leaves_of_visible_light() -> None:
    assert round(100 * engine.light_left(1.0)) == 19
    assert round(1 / engine.light_left(5.0), -3) == 4000


def test_what_the_sources_say_stands_in_them() -> None:
    quotes = " ".join(source.quote for case in CASES for source in case.sources)
    for quoted in ("1420.405751768", "306.1", "8.15", "236", "1.8 magnitudes", "2.85 × 10⁻¹⁵", "d ≈ 20 kpc"):
        assert quoted in quotes
    assert (engine.SUN_KPC, engine.MEASURED_KMS, engine.DUST_MAG) == (8.15, 236.0, 1.8)
    assert (engine.JOSTLE_KMS, engine.ATOMS_CM3, engine.STEP_KPC, engine.INNER_KPC) == (9.2, 0.9, 0.05, 3.0)


FIGURES = "1420.4 MHz|4.7 kHz|236 km/s|−32 km/s|12.9 kpc|12.1|13.8 kpc|2.6|11.5 kpc|0.9|9.2 km/s|0.05 kpc|250 K|8000 K|2.9|8.15 kpc|306.3°"


@pytest.mark.parametrize("figure", [*FIGURES.split("|"), "1944", "1951", "1958", "2003", "2019", "21 cm"])
def test_the_figures_stand_in_all_seven_languages(figure: str) -> None:
    for code in CODES:
        assert figure in words(code), code


@pytest.mark.parametrize(
    "change",
    [
        {name: value}
        for name, values in (("longitude", (-1, 361)), ("speed", (-221, 221)), ("rotation", (-1, 301)))
        for value in (*values, math.nan)
    ],
)
def test_a_setup_out_of_bounds_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match=r"direction|speed|rotation"):
        Setup(**change)


def test_the_checks_hold() -> None:
    found = {result.key: result for result in results("hydrogenline")}
    assert list(found) == ["wave", "edge", "far", "pair", "dust", "atoms"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert round(found["edge"].measured, 1) == 306.3
    assert round(found["far"].measured, 1) == 19.3
    assert round(found["dust"].expected, 3) == 0.025
