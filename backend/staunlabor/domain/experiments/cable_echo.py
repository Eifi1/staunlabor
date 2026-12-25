"""A pulse into a buried cable and the echo from its fault (the page ``cableecho``).

**The line.** A uniform pair of conductors without distortion: a pulse runs along it at the speed ``v = k·c`` and loses the
same share on every metre, ``10^(−a·x/20)`` with ``a`` in decibels (Wikipedia, "Telegrapher's equations": on a slightly
lossy line the strength decays as ``e^(−αx)``). Its wave resistance ``Z₀``, the ratio of voltage to current in one wave, is
33 Ω, and ``k`` starts at 0.57: the medium-voltage cable "1/0 AWG XLPE, 15 kV/220 mils" in table 5 of NEETRAC's *Cable
Diagnostic Focused Initiative, Phase II*, chapter 5 (Georgia Tech, 2016).

**The fault.** Where the wave meets a different resistance ``Z``, the share ``ρ = (Z − Z₀)/(Z + Z₀)`` returns (Wikipedia,
"Time-domain reflectometer"; NEETRAC's equation 1): a break +1, a short −1. A bad joint is a resistance in series with the
rest of the cable, ``Z = R + Z₀``; a leak one across it, ``Z = R·Z₀/(R + Z₀)``. What goes on is ``τ = 1 − |ρ|``, derived
here from the voltage and the current at the fault. The far end is open and sends all back; between a fault and that end the
rest runs to and fro, and every return leaves a weaker echo at the device.

**The instrument** reckons the place from the time, ``s = v′·t/2``, with the speed it is set to, ``v′ = k′·c``. If ``k′`` is wrong,
so is the place; measured from both ends the error drops out, ``d = L·s_A/(s_A + s_B)`` (Radiodetection, "The ABCs of TDRs").
Its echo cannot be told from the pulse still going out within ``v·w/2``, the blind spot.

**What it leaves out.** That a real cable takes more from quick pulses than from slow ones and smears them, so the loss
belongs to one width; the noise; joints and branches; the reflections at the device, taken as matched to the cable, whose
leads really ring; a cable that does not lie straight.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The speed of light, m/s.
C_M_S = 299_792_458.0
#: The cable's wave resistance, Ω.
Z0_OHM = 33.0
#: What may be wrong with the cable: broken, shorted, a bad joint, a leak, nothing.
KINDS = ("open", "short", "joint", "leak", "sound")
#: The settings' ends: the cable's length and the fault's place, m, the fault's resistance, Ω, the two speeds as shares of
#: light's, the pulse's width, µs, and the loss, dB/km.
BOUNDS = {
    "length_m": (200.0, 5000.0),
    "place_m": (10.0, 4990.0),
    "ohm": (1.0, 1000.0),
    "factor": (0.4, 0.9),
    "set_factor": (0.4, 0.9),
    "width_us": (0.1, 2.0),
    "loss_db_km": (0.0, 5.0),
}
#: The fault stays this far from the far end, m.
FROM_END_M = 10.0
#: Rounds between fault and far end are followed until less than this share is left.
FAINT = 1e-5


@dataclass(frozen=True)
class Line:
    kind: str = "open"
    #: d and L.
    place_m: float = 1025.0
    length_m: float = 3000.0
    #: R, of a bad joint or a leak.
    ohm: float = 33.0
    #: k of the cable, and k′ the instrument is set to.
    factor: float = 0.57
    set_factor: float = 0.57
    width_us: float = 0.5
    loss_db_km: float = 3.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("a cable is broken, shorted, badly joined, leaking or sound")
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")
        if self.place_m > self.length_m - FROM_END_M:
            raise ValueError(f"the fault lies at least {FROM_END_M:g} m before the far end")


def reflected(line: Line) -> float:
    """``ρ``: the share of the voltage the fault sends back."""
    if line.kind == "open":
        return 1.0
    if line.kind == "short":
        return -1.0
    if line.kind == "sound":
        return 0.0
    after = line.ohm + Z0_OHM if line.kind == "joint" else line.ohm * Z0_OHM / (line.ohm + Z0_OHM)
    return (after - Z0_OHM) / (after + Z0_OHM)


def _speed_m_us(factor: float) -> float:
    return factor * C_M_S / 1e6


def _left(line: Line, path_m: float) -> float:
    """The share of the voltage left after ``path_m`` of cable."""
    return 10 ** (-line.loss_db_km * path_m / 1000 / 20)


def _wave(line: Line, path_m: float, t_us: float) -> float:
    """The pulse, half a sine, ``t_us`` after it set out and ``path_m`` on its way."""
    since = t_us - path_m / _speed_m_us(line.factor)
    if not 0 < since < line.width_us:
        return 0.0
    return _left(line, path_m) * math.sin(math.pi * since / line.width_us)


def voltage(line: Line, x_m: float, t_us: float) -> float:
    """The voltage ``x_m`` from the device ``t_us`` after the pulse set out, as a share of the pulse's: all waves there
    added. At the device (``x_m = 0``) it is what the instrument draws."""
    back = reflected(line)
    on = 1 - abs(back)
    d, end = line.place_m, line.length_m
    before = x_m <= d
    total = _wave(line, x_m, t_us) + back * _wave(line, 2 * d - x_m, t_us) if before else 0.0
    # The waves that got past the fault; each round between it and the open end leaves the share ρ.
    share, round_m = on * on if before else on, 0.0
    while abs(share) > FAINT and (x_m + round_m) <= _speed_m_us(line.factor) * t_us:
        if not before:
            total += share * _wave(line, x_m + round_m, t_us)
        total += share * _wave(line, 2 * end - x_m + round_m, t_us)
        share *= back
        round_m += 2 * (end - d)
    return total


@dataclass(frozen=True)
class CableFigures:
    #: v, m/µs.
    speed_m_us: float
    #: ρ at the fault, and the first echo's height at the device, of the pulse's: from the far end of a sound cable.
    reflected: float
    echo: float
    #: When it arrives, µs, and when the one from the far end does; its height, naught behind a break or a short.
    echo_us: float
    end_us: float
    end_echo: float
    #: Where the instrument puts the echo, from this end and from the other.
    near_m: float
    far_m: float
    #: The height of the echo a device at the other end gets.
    far_echo: float
    #: The place from both readings and the cable's length; None in a sound cable.
    both_m: float | None
    #: How far from the device an echo runs into the pulse still going out.
    blind_m: float


def figures(line: Line) -> CableFigures:
    """The page's numbers for ``line``."""
    v = _speed_m_us(line.factor)
    back = reflected(line)
    sound = line.kind == "sound"
    where = line.length_m if sound else line.place_m
    other = line.length_m if sound else line.length_m - line.place_m
    end_echo = (1 - abs(back)) ** 2 * _left(line, 2 * line.length_m)
    echo_us, other_us = 2 * where / v, 2 * other / v
    shown = _speed_m_us(line.set_factor)
    near, far = shown * echo_us / 2, shown * other_us / 2
    return CableFigures(
        speed_m_us=v,
        reflected=back,
        echo=end_echo if sound else back * _left(line, 2 * line.place_m),
        echo_us=echo_us,
        end_us=2 * line.length_m / v,
        end_echo=end_echo,
        near_m=near,
        far_m=far,
        far_echo=end_echo if sound else back * _left(line, 2 * other),
        both_m=None if sound else line.length_m * near / (near + far),
        blind_m=v * line.width_us / 2,
    )
