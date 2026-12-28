"""The sea in the shell (the page ``seashell``): the vessel at the ear against a horn stepped through piece by piece, and
every figure the page's texts state, in seven languages."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.experiments import shell_resonance as engine
from staunlabor.domain.experiments.shell_resonance import Held

SHELL = Held()
CUP = Held("cup", 10, 7)
_LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/seashell"
_COMMA = {"es", "fr", "it", "hu"}
_CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def _texts(code: str) -> dict[str, dict[str, object]]:
    raw = (_LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(raw)
    words = words.get("experiments", words)
    return words["seashell"]


def _stepped_db(held: Held, hz: float) -> float:
    """The boost again, the wave in the vessel stepped from its closed end to its mouth (Webster's horn equation, fourth order)."""
    omega = math.tau * hz
    length, mouth = held.length_cm / 100, held.mouth_cm / 100
    cone = held.vessel == "shell"
    k = complex(
        omega / engine.SOUND_M_S,
        -1e-5 * engine.WALL_LOSS[held.vessel] * math.sqrt(omega) / (mouth / 2 if cone else mouth),
    )
    start = length * 1e-3 if cone else 0.0
    # Near the tip the pressure is even: p = 1 − (kx)²/6.
    p, slope = (1 - (k * start) ** 2 / 6, -(k**2) * start / 3) if cone else (1 + 0j, 0j)

    def bend(x: float, p: complex, slope: complex) -> complex:
        return -(k**2) * p - (2 / x * slope if cone else 0)

    steps = 4000
    h, x = (length - start) / steps, start
    for _ in range(steps):
        a1, b1 = slope, bend(x, p, slope)
        a2, b2 = slope + h / 2 * b1, bend(x + h / 2, p + h / 2 * a1, slope + h / 2 * b1)
        a3, b3 = slope + h / 2 * b2, bend(x + h / 2, p + h / 2 * a2, slope + h / 2 * b2)
        a4, b4 = slope + h * b3, bend(x + h, p + h * a3, slope + h * b3)
        p, slope, x = p + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4), slope + h / 6 * (b1 + 2 * b2 + 2 * b3 + b4), x + h
    area = math.pi * mouth**2 / 4
    # Newton's law at the mouth: jωρu = p′ for the flow inwards.
    admittance = area * slope / p / (1j * omega * engine.AIR_KG_M3)
    if not cone:
        # Fletcher's tube has a wave impedance without a loss, Z₀ = ρc/S: his k is lossy in the angle only.
        admittance *= omega / engine.SOUND_M_S / k
    admittance += area / (engine.AIR_KG_M3 * engine.SOUND_M_S) * held.skin_percent / 400
    gap = held.opening_cm2 / 1e4
    across = math.sqrt(4 * gap / math.pi)
    end = 0.5j * omega / across
    around = 1 / (1 / end + across**2 / 500)
    impedance = 1j * omega * engine.AIR_KG_M3 * 0.003 / gap + end + around
    return -20 * math.log10(abs(1 + admittance * impedance))


@pytest.mark.parametrize("held", [SHELL, CUP, Held("shell", 20, 8, 1, 40), Held("cup", 50, 3, 6, 2)])
@pytest.mark.parametrize("hz", [80.0, 313.0, 700.0, 1900.0])
def test_the_boost_is_what_a_horn_stepped_through_gives(held: Held, hz: float) -> None:
    assert engine.boost_db(held, hz) == pytest.approx(_stepped_db(held, hz), abs=1e-4)


def test_the_shell_lifts_four_tones_and_the_cup_two() -> None:
    shell, cup = engine.tones(SHELL), engine.tones(CUP)
    assert [round(tone.hz) for tone in shell if tone.db >= 3] == [313, 650, 1007, 1375]
    assert [round(tone.db, 1) for tone in shell if tone.db >= 3] == [12.1, 9.7, 6.5, 3.6]
    assert [(round(tone.hz), round(tone.db, 1)) for tone in cup] == [(355, 25.4), (1797, 11.2)]
    # The cup's second tone lies more than two octaves above its first.
    assert cup[1].hz / cup[0].hz > 4
    # No tone is missed between the grid's places: the highest of a fine curve is the strongest.
    fine = max(engine.boost_db(CUP, 60 * 1.0005**i) for i in range(7000))
    assert engine.figures(CUP).strongest_db == pytest.approx(fine, abs=0.01)


def test_between_its_first_two_tones_the_shell_takes_up_to_fourteen_decibels() -> None:
    assert min(engine.boost_db(SHELL, hz) for hz in range(313, 651)) == pytest.approx(-14.3, abs=0.05)


def test_a_wider_gap_raises_the_lowest_tone_and_never_the_other_way() -> None:
    lowest = [engine.figures(replace(SHELL, opening_cm2=gap)).lowest_hz for gap in (0.5, 1, 2, 3, 4, 5, 6)]
    assert lowest == sorted(lowest)
    assert (round(lowest[0]), round(lowest[-1])) == (232, 331)
    # The widest decibels of a rock, for which the page's status line keeps room.
    assert round(engine.figures(replace(SHELL, opening_cm2=0.5)).strongest_db, 1) == 15.5


def test_the_curve_does_not_know_how_loud_the_room_is() -> None:
    silent = replace(SHELL, room_db=-12.4)
    assert engine.tones(silent) == engine.tones(SHELL)
    louder, softer = engine.bands(replace(SHELL, room_db=50)), engine.bands(SHELL)
    assert [a.ear_db - b.ear_db for a, b in zip(louder, softer, strict=True)] == pytest.approx([10] * 14)


def test_in_a_silent_room_nothing_is_heard_by_any_vessel() -> None:
    for held in (SHELL, CUP, Held("cup", 60, 8, 0.5, 2)):
        shown = engine.figures(replace(held, room_db=-12.4))
        assert shown.heard == 0
        assert not shown.strongest_heard
    assert engine.figures(SHELL).heard == 14


def test_the_room_is_spread_over_thirty_thirds() -> None:
    room = engine.bands(SHELL)[0].room_db
    assert room == pytest.approx(40 - 14.8, abs=0.05)
    assert 10 * math.log10(30 * 10 ** (room / 10)) == pytest.approx(40)
    assert [round(engine.bands(SHELL)[i].hz) for i in (0, -1)] == [99, 2000]


def test_a_cone_holds_a_third_of_a_cylinder() -> None:
    shell, tube = engine.figures(SHELL), engine.figures(replace(SHELL, vessel="cup"))
    assert tube.volume_cm3 == pytest.approx(3 * shell.volume_cm3)


def test_the_pressure_swings_most_at_the_closed_end() -> None:
    for held in (SHELL, CUP):
        hz = engine.figures(held).strongest_hz
        shares = [engine.pressure_share(held, hz, i / 20) for i in range(21)]
        assert shares[0] == 1
        assert max(shares) == 1
        assert shares == sorted(shares, reverse=True)


def test_the_page_holds_a_shell_as_long_as_one_that_was_measured() -> None:
    # Rath and Naik 2009, eq. (11) and Table 2: L = 4πR, and a radius of 3.6 cm.
    assert round(4 * math.pi * 3.6) == SHELL.length_cm


def _helmholtz_hz(held: Held) -> float:
    """Helmholtz's formula, the gap a round hole with 0.3 of its diameter added at each end."""
    gap = held.opening_cm2 / 1e4
    neck = engine.RIM_M + 0.6 * math.sqrt(4 * gap / math.pi)
    return engine.SOUND_M_S / math.tau * math.sqrt(gap / (engine.figures(held).volume_cm3 / 1e6 * neck))


def test_the_long_shells_lowest_tone_is_a_standing_wave_and_the_cups_a_spring() -> None:
    lowest = engine.figures(SHELL).lowest_hz
    assert round(_helmholtz_hz(SHELL), -2) == 500
    assert round(lowest) == 313
    # Below the wide-open cone's first standing wave, and hardly any pressure left at the mouth: no air that springs as a whole.
    assert 0.8 < lowest / (engine.SOUND_M_S / 2 / 0.45) < 1
    assert engine.pressure_share(SHELL, lowest, 1) == pytest.approx(0.21, abs=0.01)
    # In the cup and in short vessels with a small gap the air does so.
    for held in (CUP, Held("shell", 10, 4.5, 0.5), Held("shell", 15, 4.5, 0.5)):
        hz = engine.figures(held).lowest_hz
        assert _helmholtz_hz(held) == pytest.approx(hz, rel=0.13)
        assert engine.pressure_share(held, hz, 1) > 0.75


def test_at_most_one_tone_lies_below_300_hz() -> None:
    held = [Held("shell", length, mouth, gap) for length in (45, 60) for mouth in (3, 5, 8) for gap in (0.5, 2, 6)]
    assert max(sum(tone.hz < 300 for tone in engine.tones(one)) for one in held) == 1


def test_the_air_in_the_widest_vessel_does_not_yet_swing_across() -> None:
    # The first wave across a round tube: ka = 1.8412.
    assert 1.8412 * engine.SOUND_M_S / (math.pi * 0.08) > engine.TOP_HZ


def test_it_refuses_what_it_was_not_made_for() -> None:
    for wrong, says in (
        ({"vessel": "hand"}, "vessel"),
        ({"length_cm": 4}, "length_cm"),
        ({"mouth_cm": 9}, "mouth_cm"),
        ({"opening_cm2": 0}, "opening_cm2"),
        ({"skin_percent": 51}, "skin_percent"),
        ({"room_db": math.nan}, "room_db"),
    ):
        with pytest.raises(ValueError, match=says):
            replace(SHELL, **wrong)
    with pytest.raises(ValueError, match="hz"):
        engine.boost_db(SHELL, 0)
    with pytest.raises(ValueError, match="share"):
        engine.pressure_share(SHELL, 300, 1.1)


@pytest.mark.parametrize("code", _CODES)
def test_the_texts_state_these_figures(code: str) -> None:
    def said(value: float, digits: int) -> str:
        text = f"{value:.{digits}f}"
        return text.replace(".", ",") if code in _COMMA else text

    texts = _texts(code)
    shell, cup = engine.tones(SHELL), engine.tones(CUP)
    for tone in shell[:4]:
        for part in (texts["sweet"]["caption"], texts["model"]["numbers"]):
            assert said(tone.hz, 0) in str(part)
        assert said(tone.db, 1) in str(texts["model"]["numbers"])
    for tone in cup:
        assert f"{said(tone.hz, 0)} Hz" in str(texts["sweet"]["caption"])
        assert said(tone.db, 1) in str(texts["sweet"]["caption"])
    for gap in (0.5, 6):
        assert said(engine.figures(replace(SHELL, opening_cm2=gap)).lowest_hz, 0) in str(texts["sweet"]["swell"])
    assert said(10 * math.log10(engine.THIRDS), 1) in str(texts["computed"]["noise"])
    assert "500" in str(texts["model"]["lowest"])
    assert said(engine.figures(SHELL).lowest_hz, 0) in str(texts["model"]["lowest"])
    for loss in engine.WALL_LOSS.values():
        assert f"β = {loss:g}".replace(".", "," if code in _COMMA else ".") in str(texts["computed"]["chosen"])
