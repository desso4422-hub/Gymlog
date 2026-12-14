"""
Génère les icônes de GymLog à partir de l'haltère de la barre d'onglets,
en ambre sur fond encre : les mêmes couleurs que les actions dans l'app.

Le tracé est celui de `src/components/TabIcon.tsx` (viewBox 24), redessiné
ici en traits épais à bouts ronds. Relancer après toute retouche :

    python tools/make-icons.py
"""

from PIL import Image, ImageDraw

INK = (14, 15, 17, 255)  # #0E0F11
AMBER = (255, 159, 28, 255)  # #FF9F1C
WHITE = (255, 255, 255, 255)

# Segments de l'haltère, en unités du viewBox 24 de la maquette.
SEGMENTS = [
    ((6, 7), (6, 17)),  # disque intérieur gauche
    ((3, 9.5), (3, 14.5)),  # disque extérieur gauche
    ((18, 7), (18, 17)),  # disque intérieur droit
    ((21, 9.5), (21, 14.5)),  # disque extérieur droit
    ((6, 12), (18, 12)),  # barre
]

SPAN = 18  # de x=3 à x=21
STROKE_RATIO = 2.2  # épaisseur du trait, en unités du viewBox
SUPERSAMPLE = 4  # Pillow ne lisse pas les bords : on dessine grand, on réduit


def stroke(draw, a, b, width, fill):
    """Trait à bouts ronds. Tous les segments sont horizontaux ou verticaux :
    un rectangle arrondi donne des bouts nets, là où line() les laisse carrés."""
    r = width / 2
    box = [min(a[0], b[0]) - r, min(a[1], b[1]) - r,
           max(a[0], b[0]) + r, max(a[1], b[1]) + r]
    draw.rounded_rectangle(box, radius=r, fill=fill)


def draw_mark(size, mark_width, color, background=None):
    big = size * SUPERSAMPLE
    img = Image.new("RGBA", (big, big), background or (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    k = mark_width * SUPERSAMPLE / (SPAN + STROKE_RATIO)  # échelle d'une unité
    w = STROKE_RATIO * k
    ox = (big - SPAN * k) / 2
    oy = big / 2  # l'haltère est centré sur y=12

    def point(p):
        return (ox + (p[0] - 3) * k, oy + (p[1] - 12) * k)

    for a, b in SEGMENTS:
        stroke(draw, point(a), point(b), w, color)
    return img.resize((size, size), Image.LANCZOS)


# Les icônes adaptatives Android sont rognées : le motif reste dans les 60 %
# centraux. L'icône iOS est affichée entière, elle peut respirer un peu moins.
OUTPUTS = [
    ("assets/images/icon.png", 1024, 0.66, AMBER, INK),
    ("assets/images/android-icon-foreground.png", 1024, 0.58, AMBER, None),
    ("assets/images/android-icon-monochrome.png", 1024, 0.58, WHITE, None),
    ("assets/images/splash-icon.png", 1024, 0.72, AMBER, None),
    ("assets/images/favicon.png", 96, 0.70, AMBER, INK),
]

if __name__ == "__main__":
    for path, size, ratio, color, background in OUTPUTS:
        draw_mark(size, size * ratio, color, background).save(path)
        print(f"{path}  {size}x{size}")
