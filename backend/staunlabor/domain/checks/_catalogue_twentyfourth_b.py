"""The check cases of the twenty-fourth series' second hundred, merged into ``CASES`` in ``_catalogue``;
that file and ``_catalogue_latest`` are near the size limit: a new exhibit adds its
import and its line here, not there.
"""

from __future__ import annotations

from staunlabor.domain.checks import (
    Case,
)
from staunlabor.domain.checks import basaltcolumns
from staunlabor.domain.checks import birdduet
from staunlabor.domain.checks import blackout
from staunlabor.domain.checks import boubakiki
from staunlabor.domain.checks import brazilnut
from staunlabor.domain.checks import airhockeyspin
from staunlabor.domain.checks import antimatter
from staunlabor.domain.checks import badrandom
from staunlabor.domain.checks import billionbeats
from staunlabor.domain.checks import bloodtype
from staunlabor.domain.checks import brokenline
from staunlabor.domain.checks import bullroarer
from staunlabor.domain.checks import camouflage
from staunlabor.domain.checks import candlepower
from staunlabor.domain.checks import capturefish
from staunlabor.domain.checks import cardanjoint
from staunlabor.domain.checks import causality
from staunlabor.domain.checks import chemgarden
from staunlabor.domain.checks import cloudcharge
from staunlabor.domain.checks import cloudform
from staunlabor.domain.checks import corkpop
from staunlabor.domain.checks import corridor
from staunlabor.domain.checks import corrugated
from staunlabor.domain.checks import crackedglass
from staunlabor.domain.checks import cutdiamond
from staunlabor.domain.checks import dambreak
from staunlabor.domain.checks import dancingpair
from staunlabor.domain.checks import delayedrover
from staunlabor.domain.checks import drone
from staunlabor.domain.checks import eggstrength
from staunlabor.domain.checks import electromagnet
from staunlabor.domain.checks import enigma
from staunlabor.domain.checks import evensexes
from staunlabor.domain.checks import eyejump
from staunlabor.domain.checks import feedbackhowl
from staunlabor.domain.checks import firewheel
from staunlabor.domain.checks import fourweights
from staunlabor.domain.checks import galaxyspiral
from staunlabor.domain.checks import glassfibre
from staunlabor.domain.checks import granitefountain
from staunlabor.domain.checks import greenleaf
from staunlabor.domain.checks import gunshot
from staunlabor.domain.checks import highestmountain
from staunlabor.domain.checks import howmuchbet
from staunlabor.domain.checks import hydrometer
from staunlabor.domain.checks import icecream
from staunlabor.domain.checks import impactodds
from staunlabor.domain.checks import inkthread
from staunlabor.domain.checks import levers
from staunlabor.domain.checks import lightcogwheel
from staunlabor.domain.checks import lighthouse
from staunlabor.domain.checks import lightmill
from staunlabor.domain.checks import hashing
from staunlabor.domain.checks import liquefaction
from staunlabor.domain.checks import liquidnitrogen
from staunlabor.domain.checks import magnetswitch
from staunlabor.domain.checks import magnitude
from staunlabor.domain.checks import memorywire
from staunlabor.domain.checks import meteorradiant
from staunlabor.domain.checks import missingsquare
from staunlabor.domain.checks import morpho
from staunlabor.domain.checks import movingtrain
from staunlabor.domain.checks import musicbox
from staunlabor.domain.checks import newtonprism
from staunlabor.domain.checks import paperclip
from staunlabor.domain.checks import paperplane
from staunlabor.domain.checks import password
from staunlabor.domain.checks import pegboard
from staunlabor.domain.checks import percolate
from staunlabor.domain.checks import perioddoubling
from staunlabor.domain.checks import pianoanswers
from staunlabor.domain.checks import polereversal
from staunlabor.domain.checks import pythagoras
from staunlabor.domain.checks import quorum
from staunlabor.domain.checks import revolvingdoor
from staunlabor.domain.checks import riverwave
from staunlabor.domain.checks import roast
from staunlabor.domain.checks import rocketequation
from staunlabor.domain.checks import rockpaper
from staunlabor.domain.checks import ropeearth
from staunlabor.domain.checks import ruby
from staunlabor.domain.checks import seashell
from staunlabor.domain.checks import shortestflight
from staunlabor.domain.checks import shotput
from staunlabor.domain.checks import snowshoe
from staunlabor.domain.checks import spirograph
from staunlabor.domain.checks import steamlocomotive
from staunlabor.domain.checks import stoutbubbles
from staunlabor.domain.checks import sudoku
from staunlabor.domain.checks import treerings
from staunlabor.domain.checks import triplepoint
from staunlabor.domain.checks import squidjet
from staunlabor.domain.checks import twentytests
from staunlabor.domain.checks import upsidedownface
from staunlabor.domain.checks import valleyfog
from staunlabor.domain.checks import venusphases
from staunlabor.domain.checks import vinegaregg
from staunlabor.domain.checks import voronoi
from staunlabor.domain.checks import wholewords
from staunlabor.domain.checks import zipper

TWENTYFOURTH_B_CASES: dict[str, tuple[Case, ...]] = {
    # One line per exhibit, the last one last.
    "rocketequation": rocketequation.CASES,
    "antimatter": antimatter.CASES,
    "voronoi": voronoi.CASES,
    "squidjet": squidjet.CASES,
    "magnetswitch": magnetswitch.CASES,
    "bullroarer": bullroarer.CASES,
    "feedbackhowl": feedbackhowl.CASES,
    "treerings": treerings.CASES,
    "cloudcharge": cloudcharge.CASES,
    "corkpop": corkpop.CASES,
    "stoutbubbles": stoutbubbles.CASES,
    "seashell": seashell.CASES,
    "pianoanswers": pianoanswers.CASES,
    "cardanjoint": cardanjoint.CASES,
    "eyejump": eyejump.CASES,
    "granitefountain": granitefountain.CASES,
    "roast": roast.CASES,
    "glassfibre": glassfibre.CASES,
    "wholewords": wholewords.CASES,
    "brokenline": brokenline.CASES,
    "upsidedownface": upsidedownface.CASES,
    "causality": causality.CASES,
    "boubakiki": boubakiki.CASES,
    "perioddoubling": perioddoubling.CASES,
    "newtonprism": newtonprism.CASES,
    "hashing": hashing.CASES,
    "cutdiamond": cutdiamond.CASES,
    "lightmill": lightmill.CASES,
    "riverwave": riverwave.CASES,
    "rockpaper": rockpaper.CASES,
    "candlepower": candlepower.CASES,
    "lightcogwheel": lightcogwheel.CASES,
    "lighthouse": lighthouse.CASES,
    "pythagoras": pythagoras.CASES,
    "cloudform": cloudform.CASES,
    "airhockeyspin": airhockeyspin.CASES,
    "percolate": percolate.CASES,
    "badrandom": badrandom.CASES,
    "howmuchbet": howmuchbet.CASES,
    "pegboard": pegboard.CASES,
    "twentytests": twentytests.CASES,
    "electromagnet": electromagnet.CASES,
    "galaxyspiral": galaxyspiral.CASES,
    "shotput": shotput.CASES,
    "spirograph": spirograph.CASES,
    "missingsquare": missingsquare.CASES,
    "gunshot": gunshot.CASES,
    "bloodtype": bloodtype.CASES,
    "ropeearth": ropeearth.CASES,
    "shortestflight": shortestflight.CASES,
    "vinegaregg": vinegaregg.CASES,
    "ruby": ruby.CASES,
    "liquefaction": liquefaction.CASES,
    "snowshoe": snowshoe.CASES,
    "zipper": zipper.CASES,
    "magnitude": magnitude.CASES,
    "valleyfog": valleyfog.CASES,
    "morpho": morpho.CASES,
    "corridor": corridor.CASES,
    "crackedglass": crackedglass.CASES,
    "basaltcolumns": basaltcolumns.CASES,
    "quorum": quorum.CASES,
    "brazilnut": brazilnut.CASES,
    "capturefish": capturefish.CASES,
    "greenleaf": greenleaf.CASES,
    "revolvingdoor": revolvingdoor.CASES,
    "billionbeats": billionbeats.CASES,
    "evensexes": evensexes.CASES,
    "delayedrover": delayedrover.CASES,
    "password": password.CASES,
    "dancingpair": dancingpair.CASES,
    "meteorradiant": meteorradiant.CASES,
    "highestmountain": highestmountain.CASES,
    "inkthread": inkthread.CASES,
    "dambreak": dambreak.CASES,
    "firewheel": firewheel.CASES,
    "venusphases": venusphases.CASES,
    "paperplane": paperplane.CASES,
    "paperclip": paperclip.CASES,
    "impactodds": impactodds.CASES,
    "polereversal": polereversal.CASES,
    "triplepoint": triplepoint.CASES,
    "icecream": icecream.CASES,
    "memorywire": memorywire.CASES,
    "blackout": blackout.CASES,
    "chemgarden": chemgarden.CASES,
    "birdduet": birdduet.CASES,
    "movingtrain": movingtrain.CASES,
    "camouflage": camouflage.CASES,
    "musicbox": musicbox.CASES,
    "levers": levers.CASES,
    "hydrometer": hydrometer.CASES,
    "liquidnitrogen": liquidnitrogen.CASES,
    "corrugated": corrugated.CASES,
    "steamlocomotive": steamlocomotive.CASES,
    "eggstrength": eggstrength.CASES,
    "fourweights": fourweights.CASES,
    "drone": drone.CASES,
    "sudoku": sudoku.CASES,
    "enigma": enigma.CASES,
}
