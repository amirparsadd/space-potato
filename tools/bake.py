"""Bake the mesh, object-space normals and russet skin. Run from the project root."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter

out = Path("public")
rng = np.random.default_rng(1408)
w, h = 2048, 3072
lat = np.linspace(-np.pi/2, np.pi/2, w+1, dtype='f')[None, :]
angle = np.linspace(np.pi, -np.pi, h+1, dtype='f')[:, None]
x, y, z = np.broadcast_arrays(np.sin(lat), np.cos(lat)*np.sin(angle), np.cos(lat)*np.cos(angle))
# A gently squared, bent body with a fuller shoulder and tapered heel.
width = 1 + .125*x*x - .075*x + .04*np.sin(6*x+.7)
p = np.array([1.58*x, y*width + .12*x*x + .025*x, .903*z*width - .065*x*x])
def noise(freq):
    table = rng.standard_normal((64,64,64), dtype=np.float32)
    return map_coordinates(table, p*freq, order=3 if freq < 40 else 1, mode='grid-wrap') * (1.21 if freq < 40 else 1.8)

def ramp(n, lo, hi):
    u = np.clip((n-lo)/(hi-lo), 0, 1)
    return u*u*(3-2*u)

# Skin grows over irregularities in the flesh at progressively finer scales.
large, mid, small, grain, fine, dust, grit = [noise(f) for f in (2, 4, 9, 22, 56, 122, 290)]
shape = .031*large + .012*mid + .004*small + .0013*grain + .00036*fine
tint = 4*mid + 5*small + 5*grain + 4*fine + 4*dust + 4*grit
# Raised eyelids with an asymmetric depressed crescent and a dark bud.
eyes = [(-.82, .42), (-.54,-.48), (-.41,.92), (-.23,.22), (.14,-.58),
        (.35,.51), (.59,-.12), (.79,1.05), (.96,-.54), (-1.18,-.07)]
for i in range(29):
    eyes.append((rng.uniform(-1.35,1.36), rng.uniform(1.38,4.94)))
for u,v in eyes:
    size = rng.uniform(.066,.129)
    # Work in a local tangent frame, including at the seam.
    a,b = np.searchsorted(lat[0], [u-.43,u+.43])
    s = np.s_[:,a:b]
    dx = (x[s]-np.sin(u))*np.cos(u) - (y[s]*np.sin(v)+z[s]*np.cos(v)-np.cos(u))*np.sin(u)
    dy = y[s]*np.cos(v)-z[s]*np.sin(v)
    spin = rng.uniform(-1.2,1.2)
    U = (dx*np.cos(spin)+dy*np.sin(spin))/size + .031*grain[s]
    V = (dy*np.cos(spin)-dx*np.sin(spin))/size + .03*fine[s] - .15*U**2
    distance = U*U + 1.65*V*V
    front = (y[s]*np.sin(v)+z[s]*np.cos(v)>0)
    bowl = np.exp(-1.75*distance)*front
    lid = np.exp(-((V-.45)**2*30+U**2*2))*front
    slit = np.exp(-((V+.03)**2*40+U**2*4))*front
    bud = np.exp(-((V+.14)**2*75+(U-.10)**2*39))*front
    shape[s] += size*(-.36*bowl+.092*lid-.09*slit+.12*bud)
    tint[s] += (-45*bowl+9*lid-99*slit+18*bud)
    tint[s] -= 47*ramp(fine[s]+.45*dust[s],.8,1.7)*bowl

# Fine cork patches, pitting, freckles, soil and pale lenticels.
cork = ramp(.6*small+.45*grain+.5*fine+.58*dust+.5*grit,-.28,.6)
spots = ramp(.32*grain+.45*fine+dust+.36*grit, 2, 2.85)
pores = ramp(grit+.5*dust, 2.02, 2.92)
scab = ramp(.53*grain+fine+.4*dust+.36*grit,2.62,3.19)
micro = rng.standard_normal(x.shape, dtype=np.float32)
tint += -16*cork - 42*spots - 45*pores - 100*scab + 6*micro + 26*ramp(-grit,2,2.74)
height = shape + .00024*dust + .00017*grit + .00011*micro + .00042*cork - .0009*spots - .00063*pores + .0006*scab
# Small irregular marks with lighter cork rims.
for i in range(650):
    cx, cy = rng.uniform(-1.5,1.5), rng.uniform(-np.pi,np.pi)
    radius = rng.uniform(.005,.022)
    a,b = np.searchsorted(lat[0], [cx-.052,cx+.052])
    s = np.s_[:,a:b]
    r = ((lat[:,a:b]-cx)/radius)**2 + (np.sin((angle-cy)/2)*2*np.cos(cx)*rng.uniform(.72,1.8)/radius)**2
    mark = ramp(r+.23*fine[s]+.34*dust[s]+.19*grit[s],.85,.04)
    tint[s] += rng.uniform(-112,-39)*mark + 12*np.exp(-r*.45)
    height[s] -= .001*mark
base = np.array([200.,142.,79.],dtype='f')
colors = base + tint[...,None]*np.array([1,.95,.79],dtype='f') + (small+fine)[...,None]*np.array([0,2.7,4.2],dtype='f')

def surface(offset):
    points = p + np.array([x,y,z])*offset
    points[:,-1]=points[:,0]
    points[:,:,0]=points[:,0,0,None]
    points[:,:,-1]=points[:,0,-1,None]
    return np.moveaxis(points, 0, -1)

mesh = surface(gaussian_filter(shape,1.6))[::8,::8,:]
np.round(mesh*18000).astype('<i2').tofile(out/'tuber.bin')
points = surface(height)
dv,du = np.gradient(points, axis=(0,1))
normals = np.cross(du,-dv)
normals /= np.maximum(1e-12,np.linalg.norm(normals,axis=-1,keepdims=True))
normals[:,0] = [-1,0,0]
normals[:,-1] = [1,0,0]
for name,data in [('skin',colors),('relief',127.5*normals+127.5)]:
    image = Image.fromarray(np.uint8(np.clip(data[:-1,:-1],0,255)))
    image.save(out/(name+'.webp'), quality=88 if name=='skin' else 83, method=5)

# The compact mesh uses the same UV grid as the grater lanes.
np.round(mesh[::2,::2,:]*18000).astype('<i2').tofile(out/'tuber-lite.bin')
for name in ('skin','relief'):
    with Image.open(out/(name+'.webp')) as full:
        full.resize((768,1152),Image.Resampling.LANCZOS).save(
            out/(name+'-lite.webp'),quality=85,method=5)
