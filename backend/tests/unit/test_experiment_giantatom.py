"""An atom as thick as a hair (the page ``giantatom``): the figures its texts state, the tearing against the well itself, the status
line's cases, the refusals and the check cases."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import giantatom as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rydberg_giant as e
from staunlabor.domain.experiments.rydberg_giant import Setup, diameter_m, figures, reach, well

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: Boltzmann's constant, eV/K, and what air withstands, V/m (Wikipedia, "Atmospheric electricity": "three million volts per meter").
BOLTZMANN_EV_K = 8.617333262e-5
AIR_V_M = 3e6
#: Stepkin and others (arXiv astro-ph/0610407), introduction: "Alkali and alkaline earth metals like potassium and barium have been excited to
#: high quantum levels (up to n ∼ 1,100) in the laboratory".
LABORATORY_LEVEL = 1100
#: Carbon's nucleus and inner electrons over the electron: 12 atomic mass units less one electron.
CARBON_CORE = 12 * 1822.888486 - 1


def at(level: int, field: float = 0.0, jump: int = 1) -> e.Figures:
    return figures(Setup(level, jump, field))


def test_the_page_starts_outdoors_with_the_first_atom_heard_from_space() -> None:
    assert Setup() == Setup(90, 1, 100.0)
    shown = figures(Setup())
    assert not shown.torn
    assert f"{shown.diameter_m * 1e9:.0f} {shown.times} {shown.tear_v_m:.0f}" == "857 8100 490"


def test_the_widths_the_texts_state() -> None:
    assert f"{at(1).diameter_m * 1e9:.3f}" == "0.106"
    assert f"{at(137).diameter_m * 1e6:.2f}" == "1.99"
    assert f"{at(1009).diameter_m * 1e6:.0f}" == "108"
    assert f"{at(1700).diameter_m * 1e3:.1f}" == "0.3"
    assert at(1009).times == pytest.approx(1e6, rel=0.02)
    assert at(20).diameter_m == pytest.approx(4 * at(10).diameter_m)
    # So the giants of space are not the largest of all.
    assert at(LABORATORY_LEVEL).diameter_m > at(1009).diameter_m


def test_the_things_beside_it_run_from_a_buckyball_to_a_hair() -> None:
    seen = list(dict.fromkeys(at(level).thing for level in range(1, e.MOST_LEVEL + 1)))
    assert seen == list(e.THINGS_M)
    # The nearest is never so far off that one of the two is lost in the drawing.
    assert all(1 / 10 < at(level).times_thing < 5 for level in range(1, e.MOST_LEVEL + 1))
    assert 17e-6 < at(1009).diameter_m < 181e-6 and e.THINGS_M["hair"] == 75e-6
    assert at(1009).thing == "hair"
    # The caption: at the very bottom even the buckyball is much wider than the atom.
    assert [at(level).thing for level in (1, 2)] == ["buckyball"] * 2
    assert at(1).times_thing < at(2).times_thing < 0.5


def test_the_electron_hangs_ever_more_loosely() -> None:
    assert f"{at(1).binding_ev:.1f} {at(300).binding_ev * 1000:.2f}" == "13.6 0.15"
    warm = BOLTZMANN_EV_K * 300
    assert f"{warm:.3f}" == "0.026"
    assert at(23).binding_ev < warm < at(22).binding_ev


def test_the_waves_go_from_ultraviolet_to_radio() -> None:
    assert f"{at(1).wavelength_m * 1e9:.0f} {at(90).wavelength_m * 100:.1f}" == "122 3.4"
    assert f"{at(1009, jump=4).frequency_hz / 1e6:.1f}" == "25.5"
    # The jump written out, on a level where nothing is lost to rounding.
    r_h = e.RYDBERG_HZ / (1 + e.ELECTRON_PROTON)
    assert at(3, jump=2).frequency_hz == pytest.approx(r_h * (1 / 9 - 1 / 25), rel=1e-12)
    # With a nucleus that stays put the first wave received would lie 5 MHz higher.
    first = at(90).frequency_hz
    assert round(first * e.ELECTRON_PROTON / 1e6) == 5
    # Carbon's lie 0.05 % higher than hydrogen's.
    assert f"{100 * ((1 + e.ELECTRON_PROTON) / (1 + 1 / CARBON_CORE) - 1):.2f}" == "0.05"


def test_high_up_the_atom_sends_in_time_with_its_electron() -> None:
    high = at(1009)
    turns, sent = 1 / high.orbit_s, high.frequency_hz
    assert f"{high.orbit_s * 1e6:.3f} {turns / 1e6:.2f} {sent / 1e6:.2f}" == "0.156 6.41 6.39"
    low = at(1)
    assert 1 / low.orbit_s > 2 * low.frequency_hz


@pytest.mark.parametrize("level", [14, 90, 1009, 1700])
def test_it_tears_when_the_wells_rim_has_sunk_to_the_electron(level: int) -> None:
    tear = at(level).tear_v_m
    # The rim, found on the well itself: −1 is the electron's height, at four orbit radii.
    rims = [(well(Setup(level, 1, tear), -k / 1000), k / 1000) for k in range(500, 20_000)]
    height, radii = max(rims)
    assert height == pytest.approx(-1, abs=1e-9) and radii == 4


def test_without_a_field_the_rim_lies_at_naught_on_both_sides() -> None:
    free = Setup(500, 1, 0.0)
    assert well(free, -1e6) == well(free, 1e6) == pytest.approx(0, abs=1e-5)
    assert well(free, 1) == -2


def test_the_field_that_tears_it_is_the_cores_pull_at_four_radii() -> None:
    for level in (2, 90, 1009):
        pull = 1.439964548e-9 / (4 * diameter_m(level) / 2) ** 2
        assert at(level).tear_v_m == pytest.approx(pull, rel=1e-6)
    # The unit of the field is the core's own on the lowest orbit.
    assert pytest.approx(1.439964548e-9 / e.BOHR_M**2, rel=1e-6) == e.FIELD_UNIT_V_M


def test_the_fields_the_texts_state() -> None:
    lowest = at(1).tear_v_m
    assert f"{lowest / 1e9:.0f}" == "32"
    assert lowest / AIR_V_M == pytest.approx(10_000, rel=0.1)
    assert at(10).tear_v_m == pytest.approx(16 * at(20).tear_v_m)
    fair = figures(Setup())
    assert f"{fair.largest} {fair.largest_m * 1e6:.2f}" == "133 1.87"
    assert at(300, 0.005).largest == 1592
    # A hundred times weaker a field, ten times wider an atom.
    assert diameter_m(reach(1.0)) == pytest.approx(10 * diameter_m(reach(100.0)))


def test_it_holds_up_to_its_highest_level_and_no_further() -> None:
    for field in (0.005, 1.0, 100.0, e.STRONGEST_V_M):
        last = at(1, field).largest
        assert not at(last, field).torn and field < at(last, field).tear_v_m
        assert at(last + 1, field).torn and field > at(last + 1, field).tear_v_m
    assert not at(e.MOST_LEVEL).torn and at(1).largest == e.MOST_LEVEL


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"level": 0}, "1 to 1700"),
        ({"level": 1701}, "1 to 1700"),
        ({"level": 1.5}, "1 to 1700"),
        ({"level": math.nan}, "1 to 1700"),
        ({"jump": 0}, "1 to 4"),
        ({"jump": 5}, "1 to 4"),
        ({"field_v_m": -1.0}, "0 to 1000000"),
        ({"field_v_m": math.nan}, "0 to 1000000"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Setup(**change)
    with pytest.raises(ValueError, match="more than naught"):
        reach(0)
    with pytest.raises(ValueError, match="no place in the well"):
        well(Setup(), 0)


def test_the_checks_hold_and_have_the_values_the_texts_state() -> None:
    held = {r.key: r for r in results("giantatom")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["tear"]
    assert f"{held['first'].measured / 1e6:.1f} {held['tear'].measured:.0f}" == "8872.6 490"
    # What the texts take from the papers, as they have it.
    assert "about 108 µ" in checks._WIDTH.quote and "near 26 MHz" in checks._NEAR_26.quote


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    text = (LOCALES / f"exhibits/giantatom/{code}.json").read_text(encoding="utf8")
    words = json.loads(text)["experiments"]["giantatom"]
    comma = code in ("es", "fr", "it", "hu")

    def has(said: str, *stated: str) -> None:
        for figure in stated:
            assert (figure.replace(".", ",") if comma else figure) in said, f"{code}: {figure}"

    model = words["model"]
    has(model["width_numbers"], "0.106", "137", "1009", "108", "17", "181", "75")
    has(model["binding_numbers"], "13.6", "23", "0.026")
    has(model["wave_numbers"], "122", "91", "3.4", "1964")
    has(model["tear_numbers"], "32", "100", "133", "1.87", "300", "500", "1592", str(LABORATORY_LEVEL))
    has(model["space"], "2000", "2004", "26", "1009", "108")
    has(words["computed"]["same"], "0.156", "641" if code == "zh" else "6.41", "6.39")
    has(words["computed"]["left_out"], "0.05")
    has(words["sweet"]["space"], "1700", "0.3")
