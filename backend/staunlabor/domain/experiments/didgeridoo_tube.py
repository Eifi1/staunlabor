"""One pipe, one tone, a hundred colours (the page ``didgeridoo``): lips that buzz on a wooden tube, the mouth behind them
that decides which of the tone's partials get into it, and the breath that keeps the tone going while the player inhales.

The sound is the first-order model of N. H. Fletcher, L. C. L. Hollenberg, J. Smith, A. Z. Tarnopolsky and J. Wolfe, "Vocal
tract resonances and the sound of the Australian didjeridu (yidaki) II. Theory", J. Acoust. Soc. Am. 119 (2006), 1205-1213,
with its Table I: the lips' opening has partials ``s₀/n²`` (measured in part I), the flow through them is
``U_n = 2·p₀·s_n/|√(2·p₀·ρ) + s₀·Z(nf)|`` with ``Z = Z_V + Z_D``, the mouth's impedance just inside the lips and the tube's just
outside (their eq. 23), and what leaves the open end follows from the tube's impedance coefficients (eqs. 24 to 27). The mouth
is their two series resonances in parallel with the glottis and the lungs. The tube is a truncated cone with rough walls;
its resonances are their eq. 1, and the drone lies 3 % above the first. The breath is bookkeeping: what goes out through the
lips has to come in through the nose, and while it comes in only the cheeks' air plays.

The page's own choices, no source's: the mouth's characteristic impedance goes as one over the area of the passage over
the tongue; its two resonances move together; while the player inhales the mouth is a closed pocket of the cheeks' air
(nobody has measured it: part I says it "proved impossible"); the two limits the paper gives for the radiation impedance are
joined by a resistance beside an inertance; the losses are reckoned with the mean diameter; three litres to breathe with;
the mean of 219 people's peak flow through the nose as the most the player reaches, all through the sniff.

Left out: why the lips vibrate and at which frequency they would, their closing, which makes the low partials' levels
rough (the paper says so), the partials' effect on each other, the voice sung into the tube, the noise of the air, the irregular
bore termites leave, the pressure in the cheeks, and everything the body does with the air besides storing it.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

#: Air: density, kg/m³, and speed of sound, m/s, at some 20 °C.
AIR_KG_M3 = 1.2
SOUND_M_S = 343.0
#: The paper's Table I: the tube's diameter at the lips, its wall loss, the quality of the mouth's resonances, their
#: characteristic impedance, Pa·s/m³, the glottis' area, m², and length, m, the blowing pressure, Pa, the lips' opening, m²,
#: and by how much the drone lies above the tube's first resonance.
BLOWING_MM = 40.0
WALL_LOSS = 12.0
MOUTH_Q = 10.0
MOUTH_PA_S_M3 = 4e6
GLOTTIS_M2 = 20e-6
GLOTTIS_M = 5e-3
BLOWING_PA = 1000.0
LIPS_M2 = 50e-6
ABOVE = 1.03
#: The second resonance over the first in Table I, 2.5 kHz over 1.5 kHz.
SECOND = 5 / 3
#: The lungs as the paper has them, a plain resistance, Pa·s/m³.
LUNGS_PA_S_M3 = 2e6
#: The passage over the raised tongue, mm: the one Table I's impedance belongs to.
RAISED_MM = 10.0
#: The open end, for a diameter d, in SI units (the paper's eq. 6): inertance 0.5/d, resistance at high pitch 500/d².
END_INERTANCE = 0.5
END_RESISTANCE = 500.0
#: Partials are reckoned up to here, Hz.
TOP_HZ = 3000.0
#: A formant this much above the valleys beside it is called clear, dB: the page's choice.
CLEAR_DB = 6.0
#: The most air a grown-up draws through the nose, l/s: 137.8 litres a minute, the mean of 219 people.
NOSE_L_S = 137.8 / 60
#: What two reckonings of the cheeks' air may differ by, ml.
ROUNDING_ML = 1e-6
#: The air the player breathes with, l.
LUNGS_L = 3.0


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Player:
    """The tube's length, m, and its diameter at the open end, mm; the height of the passage over the tongue, mm, and the
    formant the mouth is set to, Hz; the air that goes into the tube, l/s, the air the cheeks hold, ml, how long the sniff
    lasts and how long the player blows between two sniffs, s."""

    length_m: float = 1.3
    bell_mm: float = 60.0
    passage_mm: float = 10.0
    formant_hz: float = 1500.0
    flow_l_s: float = 0.2
    cheeks_ml: float = 60.0
    sniff_s: float = 0.2
    blow_s: float = 1.5

    def __post_init__(self) -> None:
        _within("length_m", self.length_m, 1, 2)
        _within("bell_mm", self.bell_mm, 40, 120)
        _within("passage_mm", self.passage_mm, 10, 20)
        _within("formant_hz", self.formant_hz, 1000, 2000)
        _within("flow_l_s", self.flow_l_s, 0.1, 0.3)
        _within("cheeks_ml", self.cheeks_ml, 10, 150)
        _within("sniff_s", self.sniff_s, 0.1, 0.6)
        _within("blow_s", self.blow_s, 0.5, 6)


@dataclass(frozen=True)
class Figures:
    """The page's numbers. The tube: its first two resonances, Hz, their ratio, the drone, Hz. The mouth: where its formant
    is strongest, Hz, which partial of the drone lies nearest, how far the formant stands above the higher one of the two
    valleys beside it, dB, whether that is clear; where the valley below it is, Hz (at most an octave down), and how much more the mouth lets
    through there during a sniff, dB. The breath: the air the cheeks need for a sniff, ml, how long the tone breaks off in
    each sniff, s, the air the nose has to take in, l/s, the longest blow the nose can make good, s, how much each breath
    falls short, l, after how long the lungs are empty, s (``None``: never), and what that makes of it."""

    first_hz: float
    second_hz: float
    ratio: float
    drone_hz: float
    peak_hz: float
    partial: int
    rise_db: float
    clear: bool
    valley_hz: float
    swing_db: float
    cheeks_need_ml: float
    gap_s: float
    nose_l_s: float
    longest_s: float
    short_l: float
    lasts_s: float | None
    breath: str


@dataclass(frozen=True)
class Moment:
    """The breath at one moment: ``blow``, ``sniff``, ``gap`` (still sniffing, the cheeks empty) or ``empty`` (the lungs
    have nothing left), the air in the lungs, l, and in the cheeks, ml."""

    phase: str
    lungs_l: float
    cheeks_ml: float


def _resonance_hz(player: Player, n: int) -> float:
    """Eq. 1, ``k·L' = n·π - arctan(k·d₁·L'/(d₂ - d₁))`` with ``L' = L + 0.3·d₂``, by halving: the root lies between the
    cylinder's and the whole cone's."""
    bell = player.bell_mm / 1000
    length = player.length_m + 0.3 * bell
    low, high = (n - 0.5) * math.pi / length, n * math.pi / length
    for _ in range(60):
        k = (low + high) / 2
        if k * length + math.atan2(k * BLOWING_MM / 1000 * length, bell - BLOWING_MM / 1000) < n * math.pi:
            low = k
        else:
            high = k
    return (low + high) / 2 * SOUND_M_S / math.tau


def drone_hz(player: Player) -> float:
    """The tone the lips play, a little above the tube's first resonance."""
    return ABOVE * _resonance_hz(player, 1)


def _throat(player: Player, hz: float) -> complex:
    """``Z_V`` while blowing: two series resonances in parallel, beside the glottis' inertance and the lungs' resistance."""
    omega = math.tau * hz
    size = MOUTH_PA_S_M3 * (RAISED_MM / player.passage_mm) ** 2
    admittance = 1 / complex(LUNGS_PA_S_M3, omega * AIR_KG_M3 * GLOTTIS_M / GLOTTIS_M2)
    for at in (player.formant_hz, SECOND * player.formant_hz):
        admittance += 1 / (size * complex(1 / MOUTH_Q, hz / at - at / hz))
    return 1 / admittance


def _pocket(player: Player, hz: float) -> complex:
    """``Z_V`` during a sniff: the cheeks' air, shut off from the throat, springs, ``ρ·c²/(j·ω·V)``."""
    return complex(0.0, -AIR_KG_M3 * SOUND_M_S**2 / (math.tau * hz * player.cheeks_ml * 1e-6))


def mouth_pa_s_m3(player: Player, hz: float, sniffing: bool) -> float:
    """How much the mouth stands in the way of a partial at ``hz``: ``|Z_V|`` just inside the lips."""
    return abs(_pocket(player, hz) if sniffing else _throat(player, hz))


def _flow(player: Player, hz: float, tube: complex, sniffing: bool) -> float:
    """Eq. 23 for an opening of the lips' whole area, m³/s: ``2·p₀·s₀/|√(2·p₀·ρ) + s₀·(Z_V + Z_D)|``."""
    mouth = _pocket(player, hz) if sniffing else _throat(player, hz)
    return 2 * BLOWING_PA * LIPS_M2 / abs(math.sqrt(2 * BLOWING_PA * AIR_KG_M3) + LIPS_M2 * (mouth + tube))


def _power(player: Player, n: int, sniffing: bool) -> float:
    """What partial ``n`` radiates from the open end, up to a common factor (eqs. 24 to 27), through the cone's two-port.

    The two-port is worked out from the spherical waves in a cone. The paper's eq. 5 for the same has, as printed, both of
    its angles with the wrong sign for a tube that widens (``test_experiment_didgeridoo.py``)."""
    hz = n * drone_hz(player)
    omega = math.tau * hz
    lips, bell, length = BLOWING_MM / 1000, player.bell_mm / 1000, player.length_m
    k = complex(omega / SOUND_M_S, -1e-5 * WALL_LOSS * math.sqrt(omega) / ((lips + bell) / 2))
    # One over the distance of each end from the cone's tip: naught for a cylinder.
    u1 = (bell / lips - 1) / length
    u2 = u1 * lips / bell
    sine, cosine = cmath.sin(k * length), cmath.cos(k * length)
    wave = AIR_KG_M3 * SOUND_M_S / (math.pi * lips * bell / 4)
    a = bell / lips * cosine - u1 / k * sine
    b = 1j * wave * sine
    c = 1j / wave * ((1 + u1 * u2 / k**2) * sine - u1 * u2 * length / k * cosine)
    d = lips / bell * cosine + u2 / k * sine
    inertance = complex(0.0, omega * END_INERTANCE / bell)
    end = inertance * END_RESISTANCE / bell**2 / (inertance + END_RESISTANCE / bell**2)
    flow = _flow(player, hz, (a * end + b) / (c * end + d), sniffing) / n**2 / abs(c * end + d)
    return end.real * flow**2


def partials_db(player: Player, sniffing: bool) -> list[float]:
    """How strong each partial up to ``TOP_HZ`` leaves the tube, dB against the first partial while blowing."""
    against = _power(player, 1, sniffing=False)
    count = math.floor(TOP_HZ / drone_hz(player))
    return [10 * math.log10(_power(player, n, sniffing) / against) for n in range(1, count + 1)]


def mask_db(player: Player, hz: float, sniffing: bool) -> float:
    """What the mouth lets through at ``hz``, dB against no resistance at all, on a tube without resonances of its own
    (``Z_D = ρ·c/S``): the colour without the tube's ripple."""
    if not (math.isfinite(hz) and hz > 0):
        raise ValueError("hz must be more than naught")
    tube = AIR_KG_M3 * SOUND_M_S / (math.pi * (BLOWING_MM / 2000) ** 2)
    free = LIPS_M2 * math.sqrt(2 * BLOWING_PA / AIR_KG_M3)
    return 20 * math.log10(_flow(player, hz, complex(tube), sniffing) / free)


def _formant(player: Player) -> tuple[float, float, float]:
    """The mask's peak near the formant, Hz, how far it stands above the higher of its two valleys, dB, and the lower
    valley's place, Hz: read off at a hundred places on either side."""

    def read(low: float, high: float) -> list[tuple[float, float]]:
        places = [player.formant_hz * (low + (high - low) * i / 100) for i in range(101)]
        return [(mask_db(player, hz, sniffing=False), hz) for hz in places]

    below, above = min(read(0.5, 1.0)), min(read(1.0, SECOND))
    top = max(read(0.8, 1.2))
    return top[1], top[0] - max(below[0], above[0]), below[1]


def _breath(player: Player) -> tuple[float, float]:
    """The air one round of blowing and sniffing sends into the tube, l, and by how much the nose falls short of it, l."""
    out = player.flow_l_s * player.blow_s + min(player.flow_l_s * player.sniff_s, player.cheeks_ml / 1000)
    return out, max(0.0, out - NOSE_L_S * player.sniff_s)


def _empty_after(player: Player) -> tuple[int, float] | None:
    """In which round the lungs run empty, counted from naught, and after how long, s."""
    out, short = _breath(player)
    if short == 0:
        return None
    # The first round that begins with less than it needs.
    rounds = math.floor((LUNGS_L - out) / short) + 1
    left = LUNGS_L - rounds * short
    return rounds, rounds * (player.blow_s + player.sniff_s) + player.blow_s * left / out


def figures(player: Player) -> Figures:
    """The page's numbers for ``player``."""
    first, second = _resonance_hz(player, 1), _resonance_hz(player, 2)
    peak, rise, valley = _formant(player)
    out, short = _breath(player)
    need = player.flow_l_s * player.sniff_s * 1000
    missing = need - player.cheeks_ml
    # Less than a drop is the rounding's: 0.1 s at 0.3 l/s and 30 ml are the same air.
    gap = missing / 1000 / player.flow_l_s if missing > ROUNDING_ML else 0.0
    empty = _empty_after(player)
    holds = "steady" if empty is None else "drains"
    from_cheeks = min(need, player.cheeks_ml) / 1000
    return Figures(
        first_hz=first,
        second_hz=second,
        ratio=second / first,
        drone_hz=ABOVE * first,
        peak_hz=peak,
        partial=round(peak / (ABOVE * first)),
        rise_db=rise,
        clear=rise >= CLEAR_DB,
        valley_hz=valley,
        swing_db=mask_db(player, valley, sniffing=True) - mask_db(player, valley, sniffing=False),
        cheeks_need_ml=need,
        gap_s=gap,
        nose_l_s=out / player.sniff_s,
        longest_s=(NOSE_L_S * player.sniff_s - from_cheeks) / player.flow_l_s,
        short_l=short,
        lasts_s=None if empty is None else empty[1],
        breath="gap" if gap > 0 else holds,
    )


def moment(player: Player, t_s: float) -> Moment:
    """The breath ``t_s`` seconds after the first blow began, with full lungs and with the cheeks as a sniff leaves them."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("t_s must be naught or more")
    out, short = _breath(player)
    used = min(player.flow_l_s * player.sniff_s * 1000, player.cheeks_ml)
    turn = player.blow_s + player.sniff_s
    empty = _empty_after(player)
    if empty is not None and t_s >= empty[1]:
        share = (empty[1] - empty[0] * turn) / player.blow_s
        return Moment("empty", 0.0, player.cheeks_ml - used * (1 - share))
    rounds = math.floor(t_s / turn)
    now = t_s - rounds * turn
    lungs = LUNGS_L - rounds * short
    if now < player.blow_s:
        share = now / player.blow_s
        return Moment("blow", lungs - out * share, player.cheeks_ml - used * (1 - share))
    sniffed = min(1.0, (now - player.blow_s) / player.sniff_s)
    left = player.cheeks_ml - player.flow_l_s * sniffed * player.sniff_s * 1000
    return Moment(
        "sniff" if left >= -ROUNDING_ML else "gap",
        lungs - out + (out - short) * sniffed,
        max(0.0, left),
    )
