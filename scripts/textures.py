"""Tạo bản đồ WebP cục bộ: python scripts/textures.py ne_110m_land.geojson"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

out = Path(__file__).resolve().parents[1] / 'public' / 'maps'
out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(12898)
w, h = 1024, 512
y, x = np.mgrid[0:h, 0:w].astype('f')
lat = np.abs(y/h*2-1)


def noise(scale, stretch=1, yy=y, xx=x):
    ny, nx = max(3, round(h/scale)), max(3, round(w/(scale*stretch)))
    a = rng.standard_normal((ny, nx), dtype='f')
    return map_coordinates(a, [yy*ny/h, xx*nx/w], mode='grid-wrap', order=1)


def clouds(scale, stretch=1, yy=y, xx=x):
    return sum(noise(scale/2**i, stretch, yy, xx)*0.65**i for i in range(6))


def palette(t, colors):
    rgb = np.array([list(bytes.fromhex(c)) for c in colors.split()])
    return np.stack([np.interp(t, np.linspace(0,1,len(rgb)), ch) for ch in rgb.T], axis=-1)


def save(name, data):
    Image.fromarray(np.clip(data,0,255).astype('uint8')).save(out/f'{name}.webp', quality=90)


# Natural Earth 1:110m, public domain. Synthetic relief and vegetation.
mask = Image.new('L',(w,h))
draw = ImageDraw.Draw(mask)
for feature in json.loads(Path(sys.argv[1]).read_text())['features']:
    for i, ring in enumerate(feature['geometry']['coordinates']):
        draw.polygon([((lon+180)*w/360,(90-latitude)*h/180) for lon,latitude in ring], fill=0 if i else 255)
land = np.array(mask)/255
dry = np.exp(-((lat-.29)/.125)**2)*.67 + .19*clouds(27) + .1
ground = palette(dry,'1e493a 47714b 8c945b b59562 dac390 ecd8a4')
sea = palette(gaussian_filter(land,6)*1.55+.07*clouds(36),'082554 0d4383 10729b 48b1ae')
earth = np.where(land[:,:,None]>0, ground, sea)
ice = np.clip((lat + clouds(20)*.035 - .76)*10,0,1)[:,:,None]
save(399,earth*(1-ice)+ice*np.array([203,225,235])+clouds(4)[:,:,None]*6)
swirl = clouds(64,2)
cloud = clouds(32,2,y+swirl*12,x+noise(42)*20)
save('clouds',np.clip((cloud-.1)*135,0,255))

for key, colors in [(301,'3a3639 858184 cac6bc f7f0dc'), (199,'31272a 786962 b39b85 e2d6c3'),
                    (499,'401f1c 9e422c cf6741 e69764 f9c090')]:
    rock = .53 + clouds(56)*.145 + clouds(4)*.055
    for _ in range(1600):
        r = 1+int(rng.power(.37)*11)
        a,b = rng.integers(r,w-r),rng.integers(r,h-r)
        region = np.s_[b-r:b+r,a-r:a+r]
        d = np.hypot(x[region]-a,y[region]-b)/r
        rock[region] += (.16*np.exp(-((d-.76)*9)**2)-.1*(d<.69))*(.42 if key==499 else 1)
    pixels = palette(rock,colors)
    if key == 499:
        pixels[lat+noise(4)*.016>.91] = 227
    save(key,pixels)

for key,colors in [(299,'985427 d4934b edc282 fff2c1'), (599,'704336 aa6145 c78661 edc398 f7eddb'),
                   (699,'916243 c5996c dab57e e8d09d ffeeca'),(799,'438da5 74c5cd a5e5e2 c9fafa'),
                   (899,'182f78 2251b5 457edb 8ac8fb')]:
    warp = clouds(30,2)* (11 if key==299 else 2)
    stripes = y+warp
    if key == 599:
        storm = np.hypot((x-530)/48,(y-318)/19)
        stripes += np.sign(y-318)*np.exp(-storm**2)*27
    band = np.sin(stripes/12)+.34*np.sin(stripes/4)+.2*np.sin(stripes*1.8)
    pattern = .59 + (band*.19+clouds(9,10,stripes)*.085)*(.45 if key in (799,899) else 1)-.17*lat
    pixels = palette(pattern,colors)
    if key == 599:
        pixels[storm<1] = palette((storm*.7+noise(3)*.09)[storm<1],'b74d28 db7044 f7ce97')
    save(key,pixels)

save(10,palette(.54+.11*clouds(18)+.16*clouds(2),'ae2712 f76607 ffa817 ffe277 fff3ba'))
band = (y-h*.5 + 7*clouds(40,2))/h
gas = clouds(48,2)
dust = clouds(22,3)
lum = np.exp(-np.abs(band)*14)*(.42+.125*gas+.09*dust)*(.75-.39*np.exp(-np.abs(band+.012*dust)*65))
sky = palette(lum,'030611 10182e 243050 4c516d 887780 d4b4a4 fce5c9')
sky += (np.exp(-np.abs(band)*10)*rng.random((h,w))**30)[:,:,None]*70
save('galaxy',sky)
