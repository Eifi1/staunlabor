"""The check cases of the twenty-fourth series' first hundred, merged into ``CASES`` in ``_catalogue``;
that file and ``_catalogue_latest`` are near the size limit: a new exhibit adds its
import and its line here, not there.
"""

from __future__ import annotations

from staunlabor.domain.checks import (
    Case,
)
from staunlabor.domain.checks import atomhop
from staunlabor.domain.checks import applause
from staunlabor.domain.checks import backspinhoop
from staunlabor.domain.checks import baton
from staunlabor.domain.checks import blocktower
from staunlabor.domain.checks import bubblecolours
from staunlabor.domain.checks import buckywave
from staunlabor.domain.checks import buttress
from staunlabor.domain.checks import carpet
from staunlabor.domain.checks import chairoplane
from staunlabor.domain.checks import collider
from staunlabor.domain.checks import contrail
from staunlabor.domain.checks import coolingfins
from staunlabor.domain.checks import craneload
from staunlabor.domain.checks import deadball
from staunlabor.domain.checks import diabolo
from staunlabor.domain.checks import didgeridoo
from staunlabor.domain.checks import dropjet
from staunlabor.domain.checks import eightrules
from staunlabor.domain.checks import emptyforce
from staunlabor.domain.checks import exitcrowd
from staunlabor.domain.checks import fallingapple
from staunlabor.domain.checks import fallinglight
from staunlabor.domain.checks import faradaywaves
from staunlabor.domain.checks import fermisea
from staunlabor.domain.checks import firewalk
from staunlabor.domain.checks import fishbladder
from staunlabor.domain.checks import freereturn
from staunlabor.domain.checks import freethrow
from staunlabor.domain.checks import giantatom
from staunlabor.domain.checks import giantswing
from staunlabor.domain.checks import glassmaking
from staunlabor.domain.checks import glasstear
from staunlabor.domain.checks import graphene
from staunlabor.domain.checks import greystrip
from staunlabor.domain.checks import hairraiser
from staunlabor.domain.checks import hollowwire
from staunlabor.domain.checks import jumpoff
from staunlabor.domain.checks import lavalamp
from staunlabor.domain.checks import leaningcoin
from staunlabor.domain.checks import lidar
from staunlabor.domain.checks import liftsafety
from staunlabor.domain.checks import lightstring
from staunlabor.domain.checks import loopingpendulum
from staunlabor.domain.checks import magicnuclei
from staunlabor.domain.checks import magnetpendulum
from staunlabor.domain.checks import microscopelimit
from staunlabor.domain.checks import moonface
from staunlabor.domain.checks import motojump
from staunlabor.domain.checks import neutronbrake
from staunlabor.domain.checks import nylonrope
from staunlabor.domain.checks import ollie
from staunlabor.domain.checks import nuclearbattery
from staunlabor.domain.checks import numbersound
from staunlabor.domain.checks import oneminute
from staunlabor.domain.checks import outfielder
from staunlabor.domain.checks import pairmaking
from staunlabor.domain.checks import papersize
from staunlabor.domain.checks import patina
from staunlabor.domain.checks import poissonrain
from staunlabor.domain.checks import polevault
from staunlabor.domain.checks import potlid
from staunlabor.domain.checks import propeller
from staunlabor.domain.checks import protonmass
from staunlabor.domain.checks import randomparking
from staunlabor.domain.checks import ringingearth
from staunlabor.domain.checks import risingland
from staunlabor.domain.checks import rollingtyre
from staunlabor.domain.checks import roundabout
from staunlabor.domain.checks import rowingboat
from staunlabor.domain.checks import sauna
from staunlabor.domain.checks import seasalt
from staunlabor.domain.checks import shakerfeed
from staunlabor.domain.checks import shortestnet
from staunlabor.domain.checks import shunting
from staunlabor.domain.checks import silentchain
from staunlabor.domain.checks import skijump
from staunlabor.domain.checks import slipperyice
from staunlabor.domain.checks import slipstream
from staunlabor.domain.checks import spacegyros
from staunlabor.domain.checks import spamfilter
from staunlabor.domain.checks import spidersilk
from staunlabor.domain.checks import spinningplate
from staunlabor.domain.checks import spinup
from staunlabor.domain.checks import stackedballs
from staunlabor.domain.checks import stallcurrent
from staunlabor.domain.checks import standbypower
from staunlabor.domain.checks import superheavy
from staunlabor.domain.checks import swingingmasses
from staunlabor.domain.checks import tanker
from staunlabor.domain.checks import tiredbattery
from staunlabor.domain.checks import trickroping
from staunlabor.domain.checks import tumbledryer
from staunlabor.domain.checks import wedge
from staunlabor.domain.checks import wheelbarrow
from staunlabor.domain.checks import winterrange
from staunlabor.domain.checks import woodpecker
from staunlabor.domain.checks import writingdoll
from staunlabor.domain.checks import wrongpresent
from staunlabor.domain.checks import xrayvision

TWENTYFOURTH_A_CASES: dict[str, tuple[Case, ...]] = {
    "writingdoll": writingdoll.CASES,
    # One line per exhibit, the last one last.
    "baton": baton.CASES,
    "patina": patina.CASES,
    "sauna": sauna.CASES,
    "risingland": risingland.CASES,
    "ringingearth": ringingearth.CASES,
    "poissonrain": poissonrain.CASES,
    "standbypower": standbypower.CASES,
    "spinup": spinup.CASES,
    "fermisea": fermisea.CASES,
    "roundabout": roundabout.CASES,
    "moonface": moonface.CASES,
    "jumpoff": jumpoff.CASES,
    "exitcrowd": exitcrowd.CASES,
    "giantswing": giantswing.CASES,
    "motojump": motojump.CASES,
    "leaningcoin": leaningcoin.CASES,
    "spamfilter": spamfilter.CASES,
    "trickroping": trickroping.CASES,
    "wheelbarrow": wheelbarrow.CASES,
    "ollie": ollie.CASES,
    "loopingpendulum": loopingpendulum.CASES,
    "spinningplate": spinningplate.CASES,
    "diabolo": diabolo.CASES,
    "spacegyros": spacegyros.CASES,
    "shortestnet": shortestnet.CASES,
    "xrayvision": xrayvision.CASES,
    "lightstring": lightstring.CASES,
    "liftsafety": liftsafety.CASES,
    "spidersilk": spidersilk.CASES,
    "rowingboat": rowingboat.CASES,
    "carpet": carpet.CASES,
    "applause": applause.CASES,
    "oneminute": oneminute.CASES,
    "fishbladder": fishbladder.CASES,
    "neutronbrake": neutronbrake.CASES,
    "graphene": graphene.CASES,
    "emptyforce": emptyforce.CASES,
    "atomhop": atomhop.CASES,
    "magicnuclei": magicnuclei.CASES,
    "buckywave": buckywave.CASES,
    "bubblecolours": bubblecolours.CASES,
    "glasstear": glasstear.CASES,
    "craneload": craneload.CASES,
    "pairmaking": pairmaking.CASES,
    "fallinglight": fallinglight.CASES,
    "fallingapple": fallingapple.CASES,
    "rollingtyre": rollingtyre.CASES,
    "wrongpresent": wrongpresent.CASES,
    "nuclearbattery": nuclearbattery.CASES,
    "collider": collider.CASES,
    "superheavy": superheavy.CASES,
    "giantatom": giantatom.CASES,
    "propeller": propeller.CASES,
    "skijump": skijump.CASES,
    "freereturn": freereturn.CASES,
    "stackedballs": stackedballs.CASES,
    "wedge": wedge.CASES,
    "outfielder": outfielder.CASES,
    "seasalt": seasalt.CASES,
    "shunting": shunting.CASES,
    "numbersound": numbersound.CASES,
    "woodpecker": woodpecker.CASES,
    "backspinhoop": backspinhoop.CASES,
    "papersize": papersize.CASES,
    "glassmaking": glassmaking.CASES,
    "deadball": deadball.CASES,
    "freethrow": freethrow.CASES,
    "dropjet": dropjet.CASES,
    "silentchain": silentchain.CASES,
    "swingingmasses": swingingmasses.CASES,
    "magnetpendulum": magnetpendulum.CASES,
    "didgeridoo": didgeridoo.CASES,
    "lidar": lidar.CASES,
    "greystrip": greystrip.CASES,
    "potlid": potlid.CASES,
    "polevault": polevault.CASES,
    "shakerfeed": shakerfeed.CASES,
    "buttress": buttress.CASES,
    "protonmass": protonmass.CASES,
    "tanker": tanker.CASES,
    "slipperyice": slipperyice.CASES,
    "microscopelimit": microscopelimit.CASES,
    "tumbledryer": tumbledryer.CASES,
    "winterrange": winterrange.CASES,
    "randomparking": randomparking.CASES,
    "firewalk": firewalk.CASES,
    "blocktower": blocktower.CASES,
    "faradaywaves": faradaywaves.CASES,
    "eightrules": eightrules.CASES,
    "tiredbattery": tiredbattery.CASES,
    "lavalamp": lavalamp.CASES,
    "slipstream": slipstream.CASES,
    "coolingfins": coolingfins.CASES,
    "stallcurrent": stallcurrent.CASES,
    "chairoplane": chairoplane.CASES,
    "nylonrope": nylonrope.CASES,
    "contrail": contrail.CASES,
    "hollowwire": hollowwire.CASES,
    "hairraiser": hairraiser.CASES,
}
