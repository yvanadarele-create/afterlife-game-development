"""Body and face recipes: MakeHuman target names and amounts for each base and morph."""
M = 'macrodetails'
SPECS = {
    'female': {
        'base': [
            (f'{M}/universal-female-young-averagemuscle-averageweight', 1),
            (f'{M}/african-female-young', 1 / 3), (f'{M}/asian-female-young', 1 / 3), (f'{M}/caucasian-female-young', 1 / 3),
            (f'{M}/proportions/female-young-averagemuscle-averageweight-idealproportions', 1),
            (f'{M}/height/female-young-averagemuscle-averageweight-maxheight', .15),
            ('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness', .25),
            # stylization: open, expressive face; delicate features
            ('eyes/l-eye-scale-incr', .55), ('eyes/r-eye-scale-incr', .55),
            ('nose/nose-scale-horiz-decr', .35), ('nose/nose-scale-vert-decr', .2), ('nose/nose-point-width-decr', .4),
            ('nose/nose-point-up', .25), ('chin/chin-width-decr', .3), ('chin/chin-prominent-decr', .15),
            ('cheek/l-cheek-bones-incr', .3), ('cheek/r-cheek-bones-incr', .3),
            ('mouth/mouth-lowerlip-volume-incr', .35), ('mouth/mouth-cupidsbow-incr', .4), ('mouth/mouth-scale-horiz-decr', .1),
            ('neck/neck-scale-horiz-decr', .25), ('neck/neck-scale-depth-decr', .2),
            ('hip/hip-scale-horiz-incr', .15), ('hip/hip-waist-up', .1), ('stomach/stomach-tone-incr', .5),
            ('eyebrows/eyebrows-trans-up', .2), ('head/head-scale-vert-incr', .05), ('head/head-oval', .3),
        ],
        'body_keys': {
            'Slim': [(f'{M}/universal-female-young-averagemuscle-minweight', .55), (f'{M}/universal-female-young-averagemuscle-averageweight', -.55)],
            'Athletic': [(f'{M}/universal-female-young-maxmuscle-averageweight', .55), (f'{M}/universal-female-young-averagemuscle-averageweight', -.55)],
            'Curvy': [(f'{M}/universal-female-young-averagemuscle-maxweight', .35), (f'{M}/universal-female-young-averagemuscle-averageweight', -.35),
                      ('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness', .3), ('hip/hip-scale-horiz-incr', .35),
                      ('buttocks/buttocks-volume-incr', .5), ('stomach/stomach-tone-incr', .3)],
            'Plus': [(f'{M}/universal-female-young-averagemuscle-maxweight', .7), (f'{M}/universal-female-young-averagemuscle-averageweight', -.7),
                     ('stomach/stomach-tone-incr', -.3)],
        },
    },
    'male': {
        'base': [
            (f'{M}/universal-male-young-averagemuscle-averageweight', 1),
            (f'{M}/african-male-young', 1 / 3), (f'{M}/asian-male-young', 1 / 3), (f'{M}/caucasian-male-young', 1 / 3),
            (f'{M}/proportions/male-young-averagemuscle-averageweight-idealproportions', 1),
            (f'{M}/height/male-young-averagemuscle-averageweight-maxheight', .2),
            ('eyes/l-eye-scale-incr', .4), ('eyes/r-eye-scale-incr', .4),
            ('nose/nose-scale-horiz-decr', .2), ('nose/nose-point-width-decr', .25),
            ('torso/torso-vshape-incr', .45), ('torso/torso-muscle-pectoral-incr', .2), ('stomach/stomach-tone-incr', .6),
            ('chin/chin-width-incr', .1), ('chin/chin-prominent-incr', .15), ('cheek/l-cheek-bones-incr', .25), ('cheek/r-cheek-bones-incr', .25),
            ('head/head-oval', .2),
        ],
        'body_keys': {
            'Slim': [(f'{M}/universal-male-young-averagemuscle-minweight', .5), (f'{M}/universal-male-young-averagemuscle-averageweight', -.5)],
            'Athletic': [(f'{M}/universal-male-young-maxmuscle-averageweight', .6), (f'{M}/universal-male-young-averagemuscle-averageweight', -.6)],
            'Broad': [(f'{M}/universal-male-young-maxmuscle-maxweight', .45), (f'{M}/universal-male-young-averagemuscle-averageweight', -.45), ('torso/torso-vshape-incr', .3)],
            'Plus': [(f'{M}/universal-male-young-averagemuscle-maxweight', .7), (f'{M}/universal-male-young-averagemuscle-averageweight', -.7),
                     ('stomach/stomach-tone-incr', -.4)],
        },
    },
}
FACE_KEYS = {
    'FaceSoft': [('head/head-round', .5), ('chin/chin-width-decr', .25), ('cheek/l-cheek-volume-incr', .4), ('cheek/r-cheek-volume-incr', .4)],
    'FaceSharp': [('head/head-invertedtriangular', .5), ('cheek/l-cheek-bones-incr', .45), ('cheek/r-cheek-bones-incr', .45), ('chin/chin-prominent-incr', .25)],
    'NoseSmall': [('nose/nose-scale-horiz-decr', .4), ('nose/nose-scale-vert-decr', .3), ('nose/nose-scale-depth-decr', .3)],
    'LipsFull': [('mouth/mouth-lowerlip-volume-incr', .6), ('mouth/mouth-cupidsbow-incr', .4), ('mouth/mouth-scale-vert-incr', .3)],
    'EarsPointed': [('ears/l-ear-shape-pointed', 1), ('ears/r-ear-shape-pointed', 1), ('ears/l-ear-scale-vert-incr', .5), ('ears/r-ear-scale-vert-incr', .5)],
    'Blink': [('expression/units/caucasian/eye-left-closure', 1), ('expression/units/caucasian/eye-right-closure', 1)],
    'MouthOpen': [('expression/units/caucasian/mouth-open', .75)],
    'BrowUp': [(f'expression/units/caucasian/eyebrows-{s}-up', 1) for s in ('left', 'right')],
    'BrowDown': [(f'expression/units/caucasian/eyebrows-{s}-down', 1) for s in ('left', 'right')],
    'Smile': [('expression/units/caucasian/mouth-corner-puller', .8), ('expression/units/caucasian/mouth-elevation', .15)],
}
