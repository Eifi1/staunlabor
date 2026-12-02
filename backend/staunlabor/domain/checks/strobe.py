"""The stroboscope, checked: a wheel seen under flashes against the examples
the literature works through, an object at 60 turns a second under 60 and 61
flashes, a wheel of 12 spokes filmed at 24 frames, a four-spoke wheel whose
spoke moves from 9 to 11:30, the marked spoke that tells one spoke from
another, and the alias the sampling of a turn makes.

What is measured is what the page computes through its port
(``simulate/strobe.ts``): the turn seen, :func:`seen_hz`, and the step seen
from flash to flash in the figures it prints, :func:`figures`. The expected
values are the sources' examples worked by hand, or the alias found by
trying every whole number of flash rates, never the engine's nearest whole
number.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import strobe as engine

_SIXTY = Source(
    cite="Wikipedia, “Stroboscopic effect”, §Explanation",
    url="https://en.wikipedia.org/wiki/Stroboscopic_effect",
    quote="For example, an object is rotating at 60 revolutions per second: if it is viewed with a series of short "
    "flashes at 60 times per second, each flash illuminates the object at the same position in its rotational "
    "cycle, so it appears that the object is stationary.",
)
_SIXTY_ONE = Source(
    cite="Wikipedia, “Stroboscopic effect”, §Explanation",
    url="https://en.wikipedia.org/wiki/Stroboscopic_effect",
    quote="If the same rotating object is viewed at 61 flashes per second, each flash will illuminate it at a "
    "slightly earlier part of its rotational cycle. Sixty-one flashes will occur before the object is seen in the "
    "same position again, and the series of images will be perceived as if it is rotating backwards once per "
    "second.",
)
_TWELVE = Source(
    cite="Wikipedia, “Stroboscopic effect”, §Wagon-wheel effect",
    url="https://en.wikipedia.org/wiki/Stroboscopic_effect",
    quote="Motion-picture cameras conventionally film at 24 frames per second. Although the wheels of a vehicle are "
    "not likely to be turning at 24 revolutions per second (as that would be extremely fast), suppose each wheel "
    "has 12 spokes and rotates at only two revolutions per second. Filmed at 24 frames per second, the spokes in "
    "each frame will appear in exactly the same position. Hence, the wheel will be perceived to be stationary.",
)
_OTHER_SPOKE = Source(
    cite="Wikipedia, “Stroboscopic effect”, §Wagon-wheel effect",
    url="https://en.wikipedia.org/wiki/Stroboscopic_effect",
    quote="In fact, each photographically captured spoke in any one position will be a different actual spoke in "
    "each successive frame, but since the spokes are close to identical in shape and color, no difference will be "
    "perceived.",
)
_FOUR_SPOKES = Source(
    cite="Wikipedia, “Wagon-wheel effect”, §Under stroboscopic conditions",
    url="https://en.wikipedia.org/wiki/Wagon-wheel_effect",
    quote="Imagine that the true rotation of a four-spoke wheel is clockwise. The first instance of visibility of "
    "the wheel may occur when one spoke is at 12 o'clock. If by the time the next instance of visibility occurs, "
    "the spoke previously at 9 o'clock has moved into the 12-o'clock position, then a viewer will perceive the "
    "wheel to be stationary. If at the second instance of visibility, the next spoke has moved to the 11:30 "
    "position, then a viewer will perceive the wheel to be rotating backwards.",
)
_NEAREST = Source(
    cite="Wikipedia, “Wagon-wheel effect”, §Under stroboscopic conditions",
    url="https://en.wikipedia.org/wiki/Wagon-wheel_effect",
    quote="The effect relies on a motion perception property called beta movement: motion is seen between two "
    "objects in different positions in the visual field at different times providing the objects are similar "
    "(which is true of spoked wheels—each spoke is essentially identical to the others) and providing the objects "
    "are close (which is true of the originally 9-o'clock spoke in the second instant—it is closer to 12 o'clock "
    "than the originally 12-o'clock spoke).",
)
_ALIASES = Source(
    cite="Wikipedia, “Aliasing”, §Sampling sinusoidal functions, Complex sinusoids",
    url="https://en.wikipedia.org/wiki/Aliasing",
    quote="Complex sinusoids are waveforms whose samples are complex numbers (z = Ae^{iθ} = A(cos θ + i sin θ)), "
    "and the concept of negative frequency is necessary to distinguish them. In that case, the frequencies of the "
    "aliases are given by just: f_N(f) = f + N f_s.",
)
_BACKWARDS = Source(
    cite="Wikipedia, “Aliasing”, §Description",
    url="https://en.wikipedia.org/wiki/Aliasing",
    quote="In video or cinematography, temporal aliasing results from the limited frame rate, and causes the "
    "wagon-wheel effect, whereby a spoked wheel appears to rotate too slowly or even backwards. Aliasing has "
    "changed its apparent frequency of rotation. A reversal of direction can be described as a negative "
    "frequency.",
)

#: The object of the first two cases: 60 turns a second, one picture a turn.
_OBJECT_RPM = 3600.0
#: The film's wheel: 12 spokes, two turns a second, 24 frames a second.
_FILM = engine.Strobe(rpm=120.0, flash_hz=24.0, spokes=12)
#: A four-spoke wheel turning 75° a flash, from 9 o'clock to 11:30: five turns
#: a second under 24 flashes.
_FOUR = engine.Strobe(rpm=300.0, flash_hz=24.0, spokes=4)
#: The page's wheel as it starts.
_PAGE = engine.Strobe()


def _seen(wheel: engine.Strobe, symmetry: int | None = None) -> float:
    """The turn the page shows, turns a second, through the function its port copies."""
    return engine.seen_hz(wheel.rpm / 60, wheel.flash_hz, wheel.spokes if symmetry is None else symmetry)


def _four_spokes_deg() -> float:
    """By the clock: the spoke at 9 o'clock moves to 11:30, two and a half
    hours of the dial, 75°; the spoke the eye takes for the one at 12 is the
    nearest, now 15° short of 12."""
    hour_deg = 360 / 12
    moved = 2.5 * hour_deg
    spacing = 360 / 4
    return moved - spacing


def _marked_hz() -> float:
    """The marked spoke is one actual spoke: each frame it stands where the
    next spoke stood, a twelfth of a turn on, 24 times a second."""
    return (1 / _FILM.spokes) * _FILM.flash_hz


def _nearest_alias_hz(wheel: engine.Strobe) -> float:
    """The picture's own frequency, ``k·f``, is a complex sinusoid; of its
    aliases ``k·f + N·f_s`` the eye takes the one nearest naught (the nearest
    spoke), found by trying ``N`` from −50 to 50; divided by ``k`` for the
    wheel's turn."""
    k = wheel.spokes
    picture = k * wheel.rpm / 60
    aliases = [picture + n * wheel.flash_hz for n in range(-50, 51)]
    return min(aliases, key=abs) / k


def _setting(wheel: engine.Strobe, mark: bool = False) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the wheel's speed, the lamp, the spokes, the mark."""
    return {
        "rpm": wheel.rpm,
        "flash_hz": wheel.flash_hz,
        "spokes": float(wheel.spokes),
        "mark": "on" if mark else "off",
    }


CASES: tuple[Case, ...] = (
    Case(
        key="still",
        unit="1/s",
        expected=lambda: 0.0,
        measured=lambda: _seen(engine.Strobe(rpm=_OBJECT_RPM, flash_hz=60.0, spokes=1)),
        # 60 − 1·60 in floating point: naught exactly.
        tolerance=1e-12,
        sources=(_SIXTY,),
        setting=_setting(engine.Strobe(rpm=_OBJECT_RPM, flash_hz=60.0, spokes=1)),
    ),
    Case(
        key="backwards",
        unit="1/s",
        expected=lambda: -1.0,
        measured=lambda: _seen(engine.Strobe(rpm=_OBJECT_RPM, flash_hz=61.0, spokes=1)),
        # 60 − 1·61: exact.
        tolerance=1e-12,
        sources=(_SIXTY_ONE,),
        setting=_setting(engine.Strobe(rpm=_OBJECT_RPM, flash_hz=61.0, spokes=1)),
    ),
    Case(
        key="twelve_spokes",
        unit="1/s",
        expected=lambda: 0.0,
        measured=lambda: _seen(_FILM),
        # (12·2 − 1·24)/12: exact.
        tolerance=1e-12,
        sources=(_TWELVE,),
        setting=_setting(_FILM),
    ),
    Case(
        key="four_spokes",
        unit="°",
        expected=_four_spokes_deg,
        measured=lambda: engine.figures(_FOUR).seen_step_deg,
        # A sixth of a spoke a flash times 90°: 4·10⁻¹⁵ of rounding.
        tolerance=1e-12,
        sources=(_FOUR_SPOKES, _NEAREST),
        derived=True,
        setting=_setting(_FOUR),
    ),
    Case(
        key="marked",
        unit="1/s",
        expected=_marked_hz,
        measured=lambda: _seen(_FILM, symmetry=1),
        # 2 − 0·24: exact.
        tolerance=1e-12,
        sources=(_TWELVE, _OTHER_SPOKE),
        derived=True,
        setting=_setting(_FILM, mark=True),
    ),
    Case(
        key="alias",
        unit="1/s",
        expected=lambda: _nearest_alias_hz(_PAGE),
        measured=lambda: _seen(_PAGE),
        # The same two products and a difference, in another order: exact or a last bit.
        tolerance=1e-12,
        sources=(_ALIASES, _BACKWARDS, _NEAREST),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
