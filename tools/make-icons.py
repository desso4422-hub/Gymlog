"""
Génère les icônes de l'app à partir du logo Fonte : un disque de musculation
vu de face, posé sur une tuile ambre.

Géométrie reprise de la maquette (viewBox 120) : disque sombre r=40, anneau
ambre r=27 d'épaisseur 3, moyeu ambre r=9. Relancer après toute retouche :

    python tools/make-icons.py
"""

from PIL import Image, ImageDraw

AMBER = (255, 159, 28, 255)  # #FF9F1C
DARK = (26, 18, 4, 255)  # #1A1204
WHITE = (255, 255, 255, 255)
CLEAR = (0, 0, 0, 0)

# Proportions, en fractions du rayon du disque (r=40 dans la maquette).
RING_R = 27 / 40
RING_W = 3 / 40
HUB_R = 9 / 40
# Coin de la tuile : rx=30 sur 120.
TILE_R = 30 / 120
# Le disque occupe les deux tiers de la tuile.
DISC_IN_TILE = 80 / 120
# Android ne montre que ~72 % de l'avant-plan : pour que le disque garde la
# même proportion qu'ailleurs une fois rogné, on le dessine plus petit.
DISC_IN_FOREGROUND = DISC_IN_TILE * 0.72

SUPERSAMPLE = 4  # Pillow ne lisse pas les bords : on dessine grand, on réduit


def circle(draw, cx, cy, r, **kw):
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], **kw)


def render(size, disc_d, tile=None, mono=False):
    """`disc_d` est le diamètre du disque, en fraction de l'image."""
    big = size * SUPERSAMPLE
    img = Image.new("RGBA", (big, big), CLEAR)
    draw = ImageDraw.Draw(img)
    c = big / 2
    r = disc_d * big / 2

    if tile is not None:
        corner, fill = tile
        if corner:
            draw.rounded_rectangle([0, 0, big - 1, big - 1], radius=TILE_R * big, fill=fill)
        else:
            draw.rectangle([0, 0, big, big], fill=fill)

    if mono:
        # Silhouette d'une seule couleur : anneau plein, vide, moyeu. Le creux
        # doit être réellement transparent, d'où le collage plutôt qu'un tracé.
        circle(draw, c, c, r, fill=WHITE)
        circle(draw, c, c, RING_R * r, fill=CLEAR)
        circle(draw, c, c, HUB_R * r, fill=WHITE)
    else:
        circle(draw, c, c, r, fill=DARK)
        circle(draw, c, c, RING_R * r, outline=AMBER, width=max(1, round(RING_W * r)))
        circle(draw, c, c, HUB_R * r, fill=AMBER)

    return img.resize((size, size), Image.LANCZOS)


OUTPUTS = [
    # iOS refuse la transparence et arrondit lui-même : tuile carrée, pleine.
    ("assets/images/icon.png", 1024, DISC_IN_TILE, (False, AMBER), False),
    # Android rogne l'avant-plan : le disque reste loin du bord, le fond ambre
    # est posé par app.json.
    ("assets/images/android-icon-foreground.png", 1024, DISC_IN_FOREGROUND, None, False),
    ("assets/images/android-icon-monochrome.png", 1024, DISC_IN_FOREGROUND, None, True),
    ("assets/images/splash-icon.png", 1024, DISC_IN_TILE, (True, AMBER), False),
    ("assets/images/favicon.png", 96, DISC_IN_TILE, (True, AMBER), False),
]

if __name__ == "__main__":
    for path, size, disc_d, tile, mono in OUTPUTS:
        render(size, disc_d, tile, mono).save(path)
        print(f"{path}  {size}x{size}")
