# Crops the poster illustrations to the drawing itself and saves light WebP copies for the site.
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
P = '../../illustrations/png_300dpi/'
for out, f, y0, y1, w in [
    ('cartridge', '02_cartridge_exploded.png', .085, .905, 1800), ('reader', '05_reader_internal_exploded.png', .078, .955, 2200),
    ('system', '07_system_architecture.png', .105, .915, 2000), ('ewod', '03_ewod_mechanism.png', .09, .96, 1600),
    ('abs', '06a_absorbance_path.png', .33, .88, 1500), ('fl', '06b_fluorescence_path.png', .245, .95, 1500), ('lum', '06c_luminescence_path.png', .32, .88, 1500)]:
    im = Image.open(P + f).convert('RGB'); im = im.crop((0, int(im.height * y0), im.width, int(im.height * y1)))
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'img/{out}.webp', quality=80, method=6)
im = Image.open('../../3d_model/renders/1_Assembly.png').convert('RGB').crop((560, 100, 2100, 1330)); im.resize((1000, 799), Image.LANCZOS).save('img/fallback.webp', quality=80)
