"""The fence that sings back (the page ``picketfence``): a clap in front of a row of evenly spaced pickets comes back as a tone that
falls towards one lowest note.

**The pickets as a train of echoes.** J. J. Oppel heard shots by the railing of a railway bridge at Frankfurt come back as a falling
tone in 1848 or 1849 and worked it out ("Beobachtungen über eine neue Entstehungsweise des Tons, und Versuch einer Theorie
derselben", *Annalen der Physik und Chemie* 94, 357 and 530, 1855, read in the Internet Archive's scan): every bar sends the bang back
as a small echo of its own, each a little later than the one before, and echoes so close together are heard as a tone whose wavelength
is the difference of two neighbouring ways there and back. F. S. Crawford ("Chirped Handclaps", *Am. J. Phys.* 38, 378, 1970, read as
the preprint UCRL-19240) says the same of claps at a corrugated factory wall in Stockholm, "a note having frequency ν₀ = 1/T".

**The place.** Seen from above: the clapper, whose ear is where the hands are, stands ``a`` in front of the fence's line
(:attr:`Fence.distance_m`); the first picket stands ``b`` along the line from the point nearest to the clapper
(:attr:`Fence.beside_m`), the others ``d`` apart, ``x_n = b + n·d``. The way to picket ``n`` is ``r_n = √(a² + x_n²)``, its echo is
back after ``2·r_n/c``. Two neighbours differ by ``Δr = r_{n+1} − r_n = d·(x_n + x_{n+1})/(r_n + r_{n+1})`` (the difference of the two
squares; it keeps the digits the bare difference of two long ways loses), that is ``d·sin θ``, ``θ`` the angle between the line of
sight and straight ahead. The tone is ``c/(2·Δr)`` (:func:`pitch_hz`).

**The floor.** ``sin θ`` is at most 1, so no tone is lower than ``c/(2d)`` (Oppel's § 3: the wavelength "bleibt stets kleiner als der
doppelte Abstand zweier Stäbe"); in the fence's own line, ``a = 0``, every pair gives just that note (his § 21: "die ganze Wellenlänge
= 2", in spacings). The spacing sets the lowest note, the place how the tone gets there.

**What it leaves out.** How loud each echo is: Oppel heard the tone fade; every picket scatters differently with the frequency and
the angle, and seen along the fence the near pickets stand in front of the far ones, so a real fence answers much more weakly there
than this model has it. The pickets' width and rails, the ground, the wind, the air's warmth (the speed of sound is 343 m/s, the air at
20 °C). The clap's own sound and length. How the ear makes a tone of a few echoes whose spacing changes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: c: the speed of sound in air at 20 °C, m/s.
SOUND_M_S = 343.0
#: Where human hearing is commonly said to end, Hz.
HEARING_HZ = 20_000.0
#: The most pickets the engine counts: Oppel's railing had 1177 bars.
MOST_PICKETS = 1200


@dataclass(frozen=True)
class Fence:
    """The fence and the clapper's place; the start is the page's own choice, no particular fence."""

    #: d: from picket to picket, middle to middle, m.
    spacing_m: float = 0.15
    #: N: how many pickets.
    pickets: int = 100
    #: a: how far the clapper stands in front of the fence's line, m.
    distance_m: float = 3.0
    #: b: how far along the line the first picket stands from the point nearest to the clapper, m.
    beside_m: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.spacing_m) and 0.03 <= self.spacing_m <= 1):
            raise ValueError("spacing_m must be 0.03 to 1")
        n = self.pickets
        if isinstance(n, bool) or not isinstance(n, int) or not 2 <= n <= MOST_PICKETS:
            raise ValueError(f"pickets must be a whole number from 2 to {MOST_PICKETS}")
        if not (math.isfinite(self.distance_m) and 0 <= self.distance_m <= 100):
            raise ValueError("distance_m must be 0 to 100")
        if not (math.isfinite(self.beside_m) and 0 <= self.beside_m <= 100):
            raise ValueError("beside_m must be 0 to 100")
        if math.hypot(self.distance_m, self.beside_m) < 0.5:
            raise ValueError("the first picket must be at least 0.5 m away")


def path_m(f: Fence, n: int) -> float:
    """``r_n = √(a² + x_n²)``: from the clapper to picket ``n``, the first being 0."""
    return math.hypot(f.distance_m, f.beside_m + n * f.spacing_m)


def arrivals_s(f: Fence) -> tuple[float, ...]:
    """``2·r_n/c``: when every picket's echo is back, after the clap."""
    return tuple(2 * path_m(f, n) / SOUND_M_S for n in range(f.pickets))


def sight(f: Fence, n: int) -> float:
    """``sin θ = (x_n + x_{n+1})/(r_n + r_{n+1})``: how much of the spacing between pickets ``n`` and ``n + 1`` lies along the line
    of sight; 1 in the fence's own line."""
    along = 2 * f.beside_m + (2 * n + 1) * f.spacing_m
    return along / (path_m(f, n) + path_m(f, n + 1))


def pitch_hz(f: Fence, n: int) -> float:
    """``c/(2·d·sin θ)``: the tone the echoes of pickets ``n`` and ``n + 1`` make."""
    if isinstance(n, bool) or not isinstance(n, int) or not 0 <= n < f.pickets - 1:
        raise ValueError(f"a pair of pickets is one of 0 to {f.pickets - 2}")
    return SOUND_M_S / (2 * f.spacing_m * sight(f, n))


@dataclass(frozen=True)
class FenceFigures:
    #: The first and the last picket's echo, after the clap, s, and the time between them.
    first_s: float
    last_s: float
    span_s: float
    #: The tone of the first two pickets, of the two in the middle and of the last two, Hz.
    first_hz: float
    middle_hz: float
    last_hz: float
    #: c/(2d): the note the tone cannot fall below, Hz.
    floor_hz: float
    #: How many pairs, from the first on, give a tone above human hearing.
    unheard: int
    #: From the first picket to the last, m.
    length_m: float


def figures(f: Fence) -> FenceFigures:
    """The page's numbers for ``f``."""
    times = arrivals_s(f)
    pairs = f.pickets - 1
    tones = [pitch_hz(f, n) for n in range(pairs)]
    return FenceFigures(
        first_s=times[0],
        last_s=times[-1],
        span_s=times[-1] - times[0],
        first_hz=tones[0],
        middle_hz=tones[pairs // 2],
        last_hz=tones[-1],
        floor_hz=SOUND_M_S / (2 * f.spacing_m),
        unheard=sum(1 for tone in tones if tone > HEARING_HZ),
        length_m=pairs * f.spacing_m,
    )
