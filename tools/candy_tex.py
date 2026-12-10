# Genera le texture "dolci marci" della casa (512x512, ripetibili)
import numpy as np
from PIL import Image, ImageFilter
N=512; rng=np.random.default_rng(7)
def fbm(oct=5, base=4, seed=0):
    r=np.random.default_rng(seed); out=np.zeros((N,N)); amp=1; tot=0
    for o in range(oct):
        s=base*2**o; g=r.random((s,s))
        im=Image.fromarray((g*255).astype(np.uint8)).resize((s*3,s*3),Image.NEAREST)
        t=np.tile(g,(3,3)); im=Image.fromarray((t*255).astype(np.uint8)).resize((N*3,N*3),Image.BICUBIC)
        a=np.asarray(im,dtype=float)[N:2*N,N:2*N]/255
        out+=a*amp; tot+=amp; amp*=.5
    return out/tot
def save(name,a):
    a=np.clip(a,0,255).astype(np.uint8); Image.fromarray(a).save(f'www/tex/{name}_col.jpg',quality=88)
def col(c): return np.array(c,dtype=float)[None,None,:]
def mold(a, k=.35, seed=9):
    m=fbm(5,3,seed); m=np.clip((m-.62)*5,0,1)[...,None]
    return a*(1-m*k)+col((70,80,40))*m*k
yy,xx=np.mgrid[0:N,0:N]
# pan di zenzero (muri)
n=fbm(6,4,1)[...,None]; sp=(fbm(2,64,2)>.78)[...,None]
a=col((150,82,38))*(.75+.5*n); a=a*(1-sp*.35); a=mold(a,.25); save('candy_ginger',a)
# carta da parati glassata rosa a righe con pois, macchiata
st=((xx//32)%2==0)[...,None]; base=np.where(st,col((214,140,160)),col((236,186,196)))
dots=(((xx%64-32)**2+((yy+((xx//64)%2)*32)%64-32)**2)<36)[...,None]
a=np.where(dots,col((250,240,230)),base)*(.85+.25*fbm(5,4,3)[...,None])
drip=np.clip((fbm(4,8,4)-.55)*3,0,1)[...,None]*(yy[...,None]<N*.25+fbm(3,8,5)[...,None]*N*.5)
a=a*(1-drip*.35)+col((120,60,50))*drip*.35; a=mold(a,.3,11); save('candy_wallpaper',a)
# carta da parati menta con caramelle
st=((xx+yy)//40%2==0)[...,None]; a=np.where(st,col((150,205,180)),col((180,225,200)))*(.85+.25*fbm(5,4,6)[...,None]); a=mold(a,.3,12); save('candy_mint',a)
# piastrelle di cioccolato (pavimento)
gx=xx%128; gy=yy%128; edge=np.minimum(np.minimum(gx,127-gx),np.minimum(gy,127-gy))[...,None]
hi=np.clip(1-edge/10,0,1); a=col((70,38,20))*(.85+.3*fbm(5,4,7)[...,None]); a=a+hi*col((40,22,10)); a=np.where(edge<2,col((35,18,8)),a); save('candy_choco',a)
# wafer (soffitto/pannelli)
d1=(xx+yy)%48; d2=(xx-yy)%48; g=((d1<5)|(d2<5))[...,None]
a=col((222,180,120))*(.88+.2*fbm(4,8,8)[...,None]); a=np.where(g,a*.72,a); save('candy_wafer',a)
# biscotti a listelli (pavimento camere)
row=yy//64; off=(row%2)*90; pl=((xx+off)%180)
seam=((yy%64)<3)|(pl<3); a=col((196,140,78))*(.8+.35*fbm(6,4,9)[...,None])
a=a*(.92+.08*np.sin(xx/9.0+row*3)[...,None]); a=np.where(seam[...,None],col((110,70,35)),a); a=mold(a,.2,13); save('candy_biscuit',a)
# bastoncino di zucchero
s=((xx+yy)//48%2==0)[...,None]; a=np.where(s,col((200,30,40)),col((245,240,235)))*(.9+.15*fbm(3,8,10)[...,None]); save('candy_stripe',a)
# glassa crema (soffitti)
a=col((240,226,205))*(.85+.2*fbm(6,4,14)[...,None]); a=mold(a,.25,15); save('candy_cream',a)
# liquirizia
a=col((28,18,26))*(.8+.5*fbm(5,8,16)[...,None]); save('candy_licorice',a)
# piastrelle bagno (zucchero rosa)
gx=xx%64; gy=yy%64; g=((gx<3)|(gy<3))[...,None]; a=np.where(g,col((200,190,185)),col((245,205,215))*(.9+.15*fbm(4,8,17)[...,None])); a=mold(a,.3,18); save('candy_tiles',a)
# legno scuro (porte, mobili della strega)
a=col((90,55,35))*(.7+.5*fbm(6,4,19)[...,None]); a=a*(.9+.1*np.sin(xx/5.0+fbm(3,4,20)*20)[...,None]); save('candy_darkwood',a)
print('ok')
