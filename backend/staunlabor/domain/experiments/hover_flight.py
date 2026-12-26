"""The bird that stands still (the page ``hummingbird``): what it takes a bird to hang in the air, beat by beat.

**The air it needs.** Beating on the spot, two wings sweep over a fan each, ``A = Φ·R²`` for both, ``R`` half the span and ``Φ`` the
angle of a beat (Skandalis and others, *Nature Communications* 8, 1047, 2017: "the disc area swept out by the wings (A = φR²)").
What carries the bird is the air it pushes down through them; momentum theory gives that air ``v = √(m·g/(2·ρ·A))`` and the power
``m·g·v`` (Wikipedia, "Disk loading"). A real wing's wake is uneven: ``k = 1.2`` times that, the value Pennycuick uses (*J. Exp.
Biol.* 204, 3283, 2001); for cruising birds he and others lowered it to 0.9 later (*J. R. Soc. Interface* 10, 20130419, 2013), with
which the swan would come out just under the limit below. The page says how near the line it is.

**The beats.** Pennycuick's formula for birds in cruising flight, ``f = m^(3/8)·g^(1/2)·b^(−23/24)·S^(−1/3)·ρ^(−3/8)`` (the same
paper, equation 2), ``b`` the span and ``S`` the area of both wings. It was made for level flight and is used here for hovering:
Jensen, Dyre and Hecksher (*PLoS ONE* 19, e0303834, 2024) take the two frequencies as roughly the same. For hummingbirds it gives too
few beats: 25.5 a second for fifteen hovering ones of one species, where 31.5 were measured. So their work a beat comes out too large,
and the swan's lead over them too small.

**The muscle.** A muscle shortens once a beat, so what counts is the work of one beat for each kilogram of it, ``W = P/(m_M·f)``.
Pennycuick puts the most a flight muscle can give at about 45 J/kg, from a stress of 240 kN/m² and a shortening by a fifth, and calls
both "best-guess" values. Measured are 206 W/kg at 9.8 beats a second in doves taking off (Deetjen and others, eLife 2023),
21 J/kg. The flight muscle is taken as a fifth of every bird, the middle of Wikipedia's 15 to 25 %.

**The food.** What a wild hummingbird turns over in a day, ``ln E = 2.04 + 0.96·ln m`` in kJ and g (Shankar and others, *J. Anim.
Ecol.* 89, 1254, 2020), over the 16.48 kJ of a gram of sucrose and a nectar with a quarter of sugar. Measured over whole days, most of
which the bird sits; none for a bird heavier than hummingbirds are.

**What it leaves out.** The drag of the wings and the work of throwing them to and fro, so the work is the least a beat can cost. How
long a muscle keeps it up: its supply of oxygen sets that, not one beat. Other birds hover with a slanting stroke of another
angle than the hummingbirds' 142°, and one that beats faster than the formula says spreads the work over more beats.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.80665
#: Air at the sea in the standard atmosphere, kg/m³.
RHO = 1.225
#: The angle of a wing's beat: the mean of the 64 hovering hummingbirds in the data of Pohly, Kang and Aono (2025).
STROKE_RAD = math.radians(142)
#: How much more the uneven wake costs than an even one.
WAKE = 1.2
#: The flight muscle's share of the body.
MUSCLE = 0.2
#: The most a flight muscle gives in one beat, J/kg: stress, shortening, density (Pennycuick 2001, equation 12).
LIMIT_J_KG = 240e3 * 0.2 / 1060
#: What a dove's flight muscle gives in one beat of a take-off, J/kg: 206 W/kg at 9.8 beats a second.
DOVE_J_KG = 206 / 9.8
#: The energy of a gram of sucrose, kJ, and the sugar in the page's nectar.
SUGAR_KJ_G = 16.48
NECTAR = 0.25
#: The heaviest bird that is asked for its nectar, g: the giant hummingbird weighs 18 to 24.
HUMMINGBIRD_G = 24.0

#: The sliders' ends.
MASS_G = (2.0, 25_000.0)
SPAN_CM = (8.0, 300.0)
WIDTH_CM = (0.6, 45.0)


@dataclass(frozen=True)
class Bird:
    """A bird: its mass, g, its span and the mean width of its wings, cm. The page's is *Thalurania glaucopis*, the mean of fifteen.

    The width is the area of both wings over the span, which is also the mean width of one wing."""

    mass_g: float = 5.03
    span_cm: float = 11.6
    width_cm: float = 1.62

    def __post_init__(self) -> None:
        for value, (low, high), message in (
            (self.mass_g, MASS_G, "the mass is 2 g to 25 kg"),
            (self.span_cm, SPAN_CM, "the span is 8 to 300 cm"),
            (self.width_cm, WIDTH_CM, "the wings are 0.6 to 45 cm wide"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


#: The page's birds: Pohly's data for the two hummingbirds (its areas are of one wing, so twice that here), Pennycuick, Åkesson and Hedenström (2013), table 1, for the others.
BIRDS: dict[str, Bird] = {
    "hummingbird": Bird(),
    "giant": Bird(20.4, 26.0, 4.3),
    "starling": Bird(85.0, 38.4, 6.54),
    "mallard": Bird(1140.0, 89.0, 12.0),
    "goose": Bird(3650.0, 160.0, 20.8),
    "swan": Bird(8940.0, 230.0, 29.7),
}


@dataclass(frozen=True)
class HoverFigures:
    #: How fast the air goes down through the wings, m/s.
    air_m_s: float
    #: What pushing it down costs, W, and that for each kilogram of the bird.
    power_w: float
    power_w_kg: float
    #: How often the wings beat in a second.
    beats_hz: float
    #: The work of one beat for each kilogram of flight muscle, J/kg.
    work_j_kg: float
    #: ``easy``: no more than a dove's muscle gives; ``edge``: more, but under the limit; ``never``: over it.
    verdict: str
    #: How many times as long a bird of this shape could be before one beat asks for the limit.
    room: float
    #: What a hummingbird of this mass turns over in a day, kJ, the nectar for it, g, and that over its own mass.
    day_kj: float | None
    nectar_g: float | None
    nectar_share: float | None


def figures(bird: Bird) -> HoverFigures:
    """The page's numbers for one bird."""
    mass, span = bird.mass_g / 1000, bird.span_cm / 100
    area = span * bird.width_cm / 100
    swept = STROKE_RAD * (span / 2) ** 2
    air = math.sqrt(mass * G / (2 * RHO * swept))
    power = WAKE * mass * G * air
    beats = mass ** (3 / 8) * math.sqrt(G) * span ** (-23 / 24) * area ** (-1 / 3) * RHO ** (-3 / 8)
    work = power / (MUSCLE * mass * beats)
    drinks = bird.mass_g <= HUMMINGBIRD_G
    day = math.exp(2.04 + 0.96 * math.log(bird.mass_g))
    nectar = day / (SUGAR_KJ_G * NECTAR)
    return HoverFigures(
        air_m_s=air,
        power_w=power,
        power_w_kg=power / mass,
        beats_hz=beats,
        work_j_kg=work,
        verdict="easy" if work <= DOVE_J_KG else "edge" if work <= LIMIT_J_KG else "never",
        # Twice as long, eight times as heavy: twice the work in a beat.
        room=LIMIT_J_KG / work,
        day_kj=day if drinks else None,
        nectar_g=nectar if drinks else None,
        nectar_share=nectar / bird.mass_g if drinks else None,
    )
