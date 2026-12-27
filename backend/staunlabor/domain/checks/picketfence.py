"""The fence that sings back, checked against J. J. Oppel's paper of 1855: the lowest note of a railing, two neighbouring ways he
works out, the octave at twice the distance, how long the tone at the Frankfurt bridge lasted, and the wavelength in the fence's own
line (all sourced); the page's last tone against the two ways by Pythagoras (derived).

The duration is held to 10 % only: Oppel says "a little less than a second" on average and does not say from where each shot was
heard; the page takes the nearest mark on his measuring line, 70 Frankfurt feet. The text on the page says so.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import picket_echo as engine

_OPPEL = "J. J. Oppel, “Beobachtungen über eine neue Entstehungsweise des Tons, und Versuch einer Theorie derselben”, Annalen der Physik und Chemie 94 (1855)"
_SCAN = "https://archive.org/details/bub_gb_wR4AAAAAMAAJ"
_FLOOR = Source(
    cite=f"{_OPPEL}, § 3, p. 368",
    url=_SCAN,
    quote="die Wellenlänge des Reflexionstones bleibt stets kleiner als der doppelte Abstand zweier Stäbe. … Nimmt man diese Länge "
    "beiläufig = 1 Pariser Fuß an, (was ungefähr stimmen wird, da unser hiesiges Werkmaaß etwas kleiner ist, als das Pariser), so "
    "wäre dieß ein Ton von 1024 Schwingungen in der Sekunde",
)
_WAYS = Source(
    cite=f"{_OPPEL}, § 2, p. 366",
    url=_SCAN,
    quote="Nehmen wir beispielsweise gh = 20, also gi = 21, gk = 22, und den Abstand ge (in derselben Einheit gemessen) = 50 an … "
    "√2941 = 54,23098, √2900 = 53,85165, also die zweite Differenz = 0,37933",
)
_OCTAVE = Source(
    cite=f"{_OPPEL}, § 16, p. 387",
    url=_SCAN,
    quote="Wenn der Hörer stets beim Schießenden bleibt, so ist die Tonhöhe direct proportional der Entfernung Beider vom Anfange des "
    "Gitters. … Entfernen sich also Beide um das Doppelte vom Gitter, so wird der Ton um eine Octave … höher werden müssen",
)
_RAILING = Source(
    cite=f"{_OPPEL}, p. 359",
    url=_SCAN,
    quote="Es ergiebt sich daraus für den Abstand je zweier benachbarten Stäbe die Größe … von 6,3636 … Zoll hiesigen Maaßes. Die "
    "Anzahl der Stäbe … beträgt nach Obigem in jedem Gitter (8.12 + 11) . 11 = 1177",
)
_LASTED = Source(
    cite=f"{_OPPEL}, § 22, footnote",
    url=_SCAN,
    quote="Diese Dauer … betrug durchschnittlich etwas weniger als eine Sekunde, und war desto geringer, je weiter wir uns von der "
    "Brücke entfernten",
)
_LINE = Source(
    cite=f"{_OPPEL}, § 21",
    url=_SCAN,
    quote="wenn Beide am Anfange des Gitters stehen, die ganze Wellenlänge = 2",
)
_FEET = Source(
    cite="Wikipedia (de), “Fuß (Einheit)”, table",
    url="https://de.wikipedia.org/wiki/Fu%C3%9F_(Einheit)",
    quote="1 Frankfurter Fuß | 126,162 | 284,6 … 1 Pariser Fuß | 144,00 | 324,8394",
)
_CRAWFORD = Source(
    cite="F. S. Crawford, “Chirped Handclaps”, preprint UCRL-19240 (1969); American Journal of Physics 38, 378 (1970)",
    url="https://escholarship.org/uc/item/66r5j2tv",
    quote="My ear then receives a rapid sequence of reflected claps from successive corrugations. Thus I hear a note having frequency "
    "ν₀ = 1/T, where T is the time interval between two successive reflected claps.",
)
_SOUND = Source(
    cite="Wikipedia, “Speed of sound”",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="At 20 °C (68 °F), the speed of sound in air is about 343 m/s",
)

_START = engine.Fence()
#: Bars half a Paris foot apart.
_PARIS = engine.Fence(spacing_m=0.1624)
#: Fifty spacings in front of the first bar.
_FIFTY = engine.Fence(distance_m=7.5)
#: 132 spacings, the nearest mark on Oppel's measuring line, and twice as far.
_NEAR = engine.Fence(distance_m=19.8)
_FAR = engine.Fence(distance_m=39.6)
#: The railing: 1177 bars, 6.3636 inches of a Frankfurt foot apart, from 70 of those feet.
_BRIDGE = engine.Fence(spacing_m=0.1509, pickets=1177, distance_m=19.9)
_IN_LINE = engine.Fence(distance_m=0.0, beside_m=3.0)


def _last_tone() -> float:
    """The last two pickets of a hundred, 14.7 and 14.85 m along: Pythagoras for each, the difference there and back."""
    return 343 / (2 * (math.sqrt(9 + 14.85**2) - math.sqrt(9 + 14.7**2)))


CASES: tuple[Case, ...] = (
    Case(
        key="floor",
        unit="Hz",
        expected=lambda: 1024.0,
        measured=lambda: engine.figures(_PARIS).floor_hz,
        # He lets sound run 1024 Paris feet a second, 333 m/s; the page has the air at 20 °C.
        tolerance=0.035,
        sources=(_FLOOR, _FEET, _SOUND),
        setting=dict(asdict(_PARIS)),
    ),
    Case(
        key="ways",
        unit="",
        expected=lambda: 0.37933,
        measured=lambda: engine.sight(_FIFTY, 20),
        # Five digits are given.
        tolerance=3e-5,
        sources=(_WAYS,),
        setting=dict(asdict(_FIFTY)),
    ),
    Case(
        key="octave",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: engine.pitch_hz(_FAR, 0) / engine.pitch_hz(_NEAR, 0),
        # His law leaves out terms of the order of (1/132)².
        tolerance=2e-5,
        sources=(_OCTAVE,),
        setting=dict(asdict(_NEAR)),
    ),
    Case(
        key="lasted",
        unit="s",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_BRIDGE).span_s,
        # "A little less than a second", from a place he does not give; see above.
        tolerance=0.1,
        sources=(_LASTED, _RAILING, _FEET),
        setting=dict(asdict(_BRIDGE)),
    ),
    Case(
        key="line",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: engine.SOUND_M_S / engine.figures(_IN_LINE).last_hz / _IN_LINE.spacing_m,
        tolerance=1e-9,
        sources=(_LINE,),
        setting=dict(asdict(_IN_LINE)),
    ),
    Case(
        key="last",
        unit="Hz",
        expected=_last_tone,
        measured=lambda: engine.figures(_START).last_hz,
        tolerance=1e-9,
        sources=(_CRAWFORD, _SOUND),
        setting=dict(asdict(_START)),
        derived=True,
    ),
)
