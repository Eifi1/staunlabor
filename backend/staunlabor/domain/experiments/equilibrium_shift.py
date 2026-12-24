"""The reaction that runs back (the page ``lechatelier``): a sealed glass tube of brown
gas under a piston, which turns darker as it is pressed together and then paler again.

``N₂O₄ ⇌ 2 NO₂`` runs both ways at once: pale dinitrogen tetroxide falls apart into brown
nitrogen dioxide, and two of these join up again. It looks at rest once both go equally fast.

**How far** (:func:`constant_bar`, :func:`mixture`). ``ln K = −ΔH/(R·T) + ΔS/R`` with the
enthalpies and entropies of the NIST Chemistry WebBook (Chase, 1998), both kept constant as
Wikipedia's "Van 't Hoff equation" has it, and ``K = p(NO₂)²/p(N₂O₄)`` in bar. NIST's own
JANAF tables, whose heats change with the temperature, give the same at 25 °C and 2 % more at
127 °C. Constant ``ΔH`` and ``ΔS`` ask for a pair's heat capacity to be twice a single's;
JANAF's is 4.5 % more than that at 25 °C.

**The colour** (:func:`colour_through`). Only NO₂ takes light away, by its cross-sections
measured from 400 to 700 nm at 295 K (J. K. Dixon, 1940, as digitised in the MPI-Mainz
UV/VIS Spectral Atlas), ``I/I₀ = e^(−σ·n·ℓ)`` (Beer and Lambert), and :mod:`colour` makes the
rest into a colour on the screen. The pairs are taken as clear.

**How fast** (:func:`catching_up_s`). Two NO₂ join with the low- and high-pressure rate
constants measured in nitrogen by Borrell, Cobos and Luther (1988), put together by
Lindemann's formula; the way back follows from ``K``. A small disturbance is gone to 1/e after
``1/(4·k·n(NO₂) + k·K)`` (derived): two millionths of a second here. The formula is
somewhat too fast: behind Carrington's shock waves (thesis, Caltech 1952) a pair fell apart at a rate
of 8.3·10⁴ a second at 25 °C, half of what it gives there. Beside seconds that is nothing.

**So the seconds are the heat's** (:func:`course`). Pressing does work on the gas and warms it,
and the warm gas gives its heat to the glass. The mixture is taken to be at equilibrium at
every moment, at the temperature it has:
``dU/dt = −p·dV/dt − G·(T − T_wall)``, stepped by Runge and Kutta's rule. ``G`` is assumed: the
gas as filled in, its reaction left out, would lose its warmth with a time constant of half a
second. With the reaction, which sets heat free as the gas cools, it takes a few seconds, as those who
show the experiment say the paling does.

**The tube.** 3 cm across and 6 cm long as filled at 25 °C and 1 bar, a fifth of it NO₂ and
N₂O₄, the rest nitrogen (assumed, so that nothing turns liquid at the ends of the sliders).

**What it leaves out.** Differences of temperature inside the gas, the glass warming, friction
of the piston, real gases' deviations, NO₂ falling apart into NO and oxygen when hot, the
cross-sections' change with the temperature, light below 400 and above 700 nm (taken as at
the ends of the table), and what the eye and a screen do beyond :mod:`colour`.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments import colour

#: NIST WebBook (Chase, 1998), gas at 1 bar and 298.15 K: enthalpies of formation, J/mol, and entropies, J/(mol·K).
H_SINGLE = 33_100.0
H_PAIR = 9_080.0
S_SINGLE = 240.04
S_PAIR = 304.38
#: What it takes to part a mole of pairs.
DELTA_H = 2 * H_SINGLE - H_PAIR
DELTA_S = 2 * S_SINGLE - S_PAIR
#: NO₂'s heat capacity at 298.15 K, J/(mol·K) (NIST-JANAF table N-007); a pair's is taken as twice that.
CP_SINGLE = 36.974

GAS = 8.314462618
AVOGADRO = 6.02214076e23
ICE_K = 273.15
BAR = 1e5
#: Nitrogen's heat capacity at constant volume: a molecule of two atoms.
CV_NITROGEN = 2.5 * GAS

#: The tube as filled: temperature, °C, the pressure of all, of NO₂ and N₂O₄ together, bar; its width and length, cm.
FILLED_C = 25.0
FILLED_BAR = 1.0
BROWN_BAR = 0.2
WIDE_CM = 3.0
LONG_CM = 6.0
#: How long the gas as filled would keep 1/e of its warmth, its reaction left out, s (assumed).
COOLING_S = 0.5

#: Two NO₂ joining at 298 K (Borrell, Cobos, Luther 1988): at low pressure per molecule of nitrogen, cm⁶/s, at high, cm³/s.
JOIN_LOW = 1.4e-33
JOIN_HIGH = 8.3e-13

#: NO₂'s cross-section every 5 nm from 400 to 700 nm at 295 K, 10⁻²⁰ cm²: Dixon (1940), straight between his points.
CROSS_FROM_NM = 400
CROSS_SECTIONS: tuple[float, ...] = (
    *(64.8, 60.2, 63.406, 64.382, 59.082, 61.583, 56.791, 56.529, 56.15, 51.184),
    *(53.89, 49.212, 45.651, 45.677, 39.168, 40.399, 35.118, 30.883, 32.907, 29.589),
    *(25.038, 25.586, 25.6, 21.099, 18.183, 19.775, 18.213, 14.958, 13.171, 14.426),
    *(13.152, 10.47, 9.257, 9.786, 9.399, 7.716, 5.983, 5.7, 6.23, 5.623),
    *(4.627, 3.586, 3.379, 3.618, 3.426, 2.943, 2.333, 1.874, 1.827, 1.999),
    *(1.889, 1.518, 1.124, 1.03, 1.125, 1.176, 1.101, 0.916, 0.704, 0.51),
    0.474,
)
#: Daylight's temperature, K, for the light behind the tube.
LAMP_K = 6500.0
#: The green light the page counts by, where the eye is keen.
GREEN_NM = 550

#: The sliders' ends: the volume pressed to, as a share; the time the piston takes, s; the glass, °C.
VOLUMES = (0.4, 0.9)
PRESSES_S = (0.2, 10.0)
WALLS_C = (15.0, 80.0)
#: How long the gas is followed once the piston stands, s; the steps while it moves and after.
REST_S = 10.0
_MOVING = 60
_RESTING = 200


@dataclass(frozen=True)
class Setup:
    #: The volume pressed to, as a share of the full one.
    volume: float = 0.5
    #: How long the piston takes, s.
    press_s: float = 0.2
    #: The glass's temperature, °C.
    wall_c: float = 25.0
    #: Let go from the pressed volume instead of pressing to it.
    release: bool = False
    #: The moment shown, s after the piston sets off.
    seconds: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.volume) and VOLUMES[0] <= self.volume <= VOLUMES[1]):
            raise ValueError(f"the gas is pressed to {VOLUMES[0]:g} to {VOLUMES[1]:g} of its volume")
        if not (math.isfinite(self.press_s) and PRESSES_S[0] <= self.press_s <= PRESSES_S[1]):
            raise ValueError(f"the piston takes {PRESSES_S[0]:g} to {PRESSES_S[1]:g} s")
        if not (math.isfinite(self.wall_c) and WALLS_C[0] <= self.wall_c <= WALLS_C[1]):
            raise ValueError(f"the glass is {WALLS_C[0]:g} to {WALLS_C[1]:g} °C warm")
        if not (math.isfinite(self.seconds) and 0 <= self.seconds <= self.press_s + REST_S):
            raise ValueError(f"the gas is followed until {REST_S:g} s after the piston stands")


def constant_bar(kelvin: float) -> float:
    """``K = e^(−ΔH/(R·T) + ΔS/R)``, bar: the pressure of NO₂ squared over that of N₂O₄."""
    return math.exp(-DELTA_H / (GAS * kelvin) + DELTA_S / GAS)


def _constant_mol_m3(kelvin: float) -> float:
    """The same constant for amounts in a volume, mol/m³."""
    return constant_bar(kelvin) * BAR / (GAS * kelvin)


def mixture(kelvin: float, units: float) -> tuple[float, float]:
    """NO₂ and N₂O₄ at equilibrium, mol/m³, where ``units`` mol/m³ of NO₂ are there, single or
    in pairs: ``x² = K·y``, ``x + 2·y = units``."""
    k = _constant_mol_m3(kelvin)
    # The root written so that nothing cancels where almost all are single.
    single = 2 * units / (1 + math.sqrt(1 + 8 * units / k))
    return single, (units - single) / 2


def _filled() -> tuple[float, float]:
    """What the tube holds, mol per m³ of its full volume: NO₂, single or paired, and nitrogen."""
    kelvin = FILLED_C + ICE_K
    k = constant_bar(kelvin)
    single_bar = (math.sqrt(k * k + 4 * k * BROWN_BAR) - k) / 2
    per_bar = BAR / (GAS * kelvin)
    return (2 * BROWN_BAR - single_bar) * per_bar, (FILLED_BAR - BROWN_BAR) * per_bar


UNITS, NITROGEN = _filled()


def _heat_capacity(single: float, pair: float) -> float:
    """At constant volume with the reaction left out, J/(m³·K), for amounts in mol/m³ of full volume."""
    return NITROGEN * CV_NITROGEN + single * (CP_SINGLE - GAS) + pair * (2 * CP_SINGLE - GAS)


def _loss() -> float:
    """``G``, W/K per m³ of full volume, from :data:`COOLING_S`."""
    return _heat_capacity(*mixture(FILLED_C + ICE_K, UNITS)) / COOLING_S


LOSS = _loss()


def _warming(kelvin: float, volume: float, speed: float, wall_k: float) -> float:
    """``dT/dt``, K/s, with the piston changing the volume's share by ``speed`` a second."""
    units = UNITS / volume
    single, pair = mixture(kelvin, units)
    part = DELTA_H - GAS * kelvin  # to part a mole of pairs at constant volume
    # How NO₂ in m³ answers, from 2·dx/x − dy/y = d(ln K) and dx + 2·dy = d(units).
    stiff = 2 / single + 1 / (2 * pair)
    per_kelvin = volume * part / (GAS * kelvin * kelvin) / stiff
    per_volume = single - units / (2 * pair) / stiff
    pressure = (NITROGEN / volume + single + pair) * GAS * kelvin
    capacity = _heat_capacity(single * volume, pair * volume) + per_kelvin * part / 2
    return -((per_volume * part / 2 + pressure) * speed + LOSS * (kelvin - wall_k)) / capacity


@dataclass(frozen=True)
class Course:
    """The gas's temperature, K, at the end of every step of a run."""

    times: tuple[float, ...]
    kelvins: tuple[float, ...]


def volume_at(setup: Setup, seconds: float) -> float:
    """The volume's share while the piston moves evenly, and after."""
    done = min(1.0, seconds / setup.press_s)
    start, end = (setup.volume, 1.0) if setup.release else (1.0, setup.volume)
    return start + (end - start) * done


def course(setup: Setup) -> Course:
    """One pressing or letting go, from the gas settled at the glass's temperature."""
    wall_k = setup.wall_c + ICE_K
    speed = ((1 - setup.volume) if setup.release else (setup.volume - 1)) / setup.press_s
    times, kelvins = [0.0], [wall_k]
    for count, span, pace, base in ((_MOVING, setup.press_s, speed, 0.0), (_RESTING, REST_S, 0.0, setup.press_s)):
        h = span / count
        for i in range(count):
            t, k = base + i * h, kelvins[-1]
            begin, middle, end = (volume_at(setup, t + part * h) for part in (0.0, 0.5, 1.0))
            a = _warming(k, begin, pace, wall_k)
            b = _warming(k + h / 2 * a, middle, pace, wall_k)
            c = _warming(k + h / 2 * b, middle, pace, wall_k)
            d = _warming(k + h * c, end, pace, wall_k)
            times.append(base + (i + 1) * h)
            kelvins.append(k + h / 6 * (a + 2 * b + 2 * c + d))
    return Course(tuple(times), tuple(kelvins))


def kelvin_at(run: Course, seconds: float) -> float:
    """The temperature at any moment, straight between the steps."""
    k = 1
    while k < len(run.times) - 1 and run.times[k] < seconds:
        k += 1
    before, after = run.times[k - 1], run.times[k]
    share = min(1.0, max(0.0, (seconds - before) / (after - before)))
    return run.kelvins[k - 1] + share * (run.kelvins[k] - run.kelvins[k - 1])


def _passes(nm: int, single: float, cm: float) -> float:
    """``I/I₀ = e^(−σ·n·ℓ)`` at ``nm``, one of the table's wavelengths or beyond its ends."""
    k = min(len(CROSS_SECTIONS) - 1, max(0, (nm - CROSS_FROM_NM) // 5))
    return math.exp(-CROSS_SECTIONS[k] * 1e-20 * single * AVOGADRO * 1e-6 * cm)


def colour_through(single: float, cm: float) -> tuple[float, float, float]:
    """Daylight's colour on the screen after ``cm`` of gas with ``single`` mol/m³ of NO₂."""
    passed = [_passes(nm, single, cm) for nm in colour.WAVELENGTHS_NM]
    return colour.on_screen(colour.seen(colour.lamp(LAMP_K), passed))


def catching_up_s(kelvin: float, volume: float) -> float:
    """``1/(4·k·n(NO₂) + k·K)``: how soon a small disturbance of the balance is gone to 1/e, the
    rate constants taken as at 25 °C and every molecule as good a partner as nitrogen."""
    to_cm3 = AVOGADRO * 1e-6
    single, pair = mixture(kelvin, UNITS / volume)
    low = JOIN_LOW * (NITROGEN / volume + single + pair) * to_cm3
    joining = low * JOIN_HIGH / (low + JOIN_HIGH)
    return 1 / (joining * to_cm3 * (4 * single + _constant_mol_m3(kelvin)))


@dataclass(frozen=True)
class ShiftFigures:
    #: The gas now: its volume's share, temperature, pressure.
    volume: float
    celsius: float
    bar: float
    #: The equilibrium constant at that temperature, bar.
    constant_bar: float
    #: NO₂, mol/m³, and the share of all NO₂ that is single.
    single: float
    single_share: float
    #: Green light of 550 nm that comes through the tube's width, as a share.
    green: float
    #: Daylight's colour on the screen after the tube's width: red, green, blue, 0 to 1.
    colour: tuple[float, float, float]
    #: NO₂ in a cubic centimetre, against the gas at rest before the piston moved.
    denser: float
    #: The same at its extreme, and with the gas settled at the glass's temperature.
    extreme: float
    settled: float
    #: The highest or lowest temperature on the way, °C.
    extreme_c: float
    #: How soon the reaction catches up, s.
    catching_up_s: float


def figures(setup: Setup, run: Course) -> ShiftFigures:
    """The page's numbers at ``setup.seconds`` of ``run``, the course of ``setup``."""
    volume, kelvin = volume_at(setup, setup.seconds), kelvin_at(run, setup.seconds)
    single, pair = mixture(kelvin, UNITS / volume)
    before = mixture(run.kelvins[0], UNITS / volume_at(setup, 0.0))[0]
    after = UNITS / volume_at(setup, setup.press_s)
    # Usually where the piston stops; let go slowly, the gas turns back before that.
    furthest = min if setup.release else max
    singles = [mixture(k, UNITS / volume_at(setup, t))[0] for t, k in zip(run.times, run.kelvins, strict=True)]
    return ShiftFigures(
        volume=volume,
        celsius=kelvin - ICE_K,
        bar=(NITROGEN / volume + single + pair) * GAS * kelvin / BAR,
        constant_bar=constant_bar(kelvin),
        single=single,
        single_share=single * volume / UNITS,
        green=_passes(GREEN_NM, single, WIDE_CM),
        colour=colour_through(single, WIDE_CM),
        denser=single / before,
        extreme=furthest(singles) / before,
        settled=mixture(setup.wall_c + ICE_K, after)[0] / before,
        extreme_c=furthest(run.kelvins) - ICE_K,
        catching_up_s=catching_up_s(kelvin, volume),
    )
