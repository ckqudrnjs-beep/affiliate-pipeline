import sys,glob,os,json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src,out=sys.argv[1],sys.argv[2]
H=560
man={}
for f in sorted(glob.glob(src+'/*.png')):
    k=os.path.basename(f)[:-4]
    if k.startswith('pilot-'): continue
    im=np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
    h,w,_=im.shape
    b=np.concatenate([im[:4].reshape(-1,3),im[-4:].reshape(-1,3),im[:,:4].reshape(-1,3),im[:,-4:].reshape(-1,3)])
    # bg = most common bright border colour
    bri=b.sum(1); bb=b[bri>np.percentile(bri,40)]
    bg=np.median(bb,0)
    # allow slow gradient: local bg estimate via blurred border-connected region later; use plain dist
    d=np.sqrt(((im-bg)**2).sum(2))
    T1,T2=16.0,42.0
    core=d<T1
    lab,n=nd.label(core)
    edge=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]))
    edge=edge[edge>0]
    bgm=np.isin(lab,edge)
    # enclosed holes (between hair strands, arms): strict colour match + big enough
    lab2,n2=nd.label((d<9)&~bgm)
    if n2:
        sz=nd.sum(np.ones_like(d),lab2,range(1,n2+1))
        keep=np.where(sz>350)[0]+1
        hole=np.isin(lab2,keep)
        hole=nd.binary_dilation(hole,iterations=1)&(d<T1)
        bgm=bgm|hole
    # grow into the soft band: pixels with d<T2 adjacent (within 2px) to bg region
    near=nd.binary_dilation(bgm,iterations=2)
    soft=near & ~bgm & (d<T2)
    a=np.ones((h,w),np.float32)
    a[bgm]=0
    t=np.clip((d-T1)/(T2-T1),0,1)
    a[soft]=t[soft]
    # tiny feather on hard boundary
    ab=nd.gaussian_filter(a,0.7)
    a=np.minimum(a,np.maximum(ab,a*(a>=0.999)))  # only soften edges outward-ish
    a=np.where(bgm,0,a)
    a=np.clip(nd.gaussian_filter(a,0.6),0,1)*(~bgm | (nd.gaussian_filter(a,0.6)>0)) 
    # decontaminate
    aa=a[...,None]
    rgb=np.where(aa>0.02,(im-(1-aa)*bg)/np.maximum(aa,0.02),im)
    rgb=np.clip(rgb,0,255)
    rgba=np.dstack([rgb,a*255]).astype(np.uint8)
    ys,xs=np.where(a>0.05)
    y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    img=Image.fromarray(rgba).crop((x0,y0,x1,y1))
    s=H/img.height
    img=img.resize((max(1,round(img.width*s)),H),Image.LANCZOS)
    img.save(f'{out}/{k}.webp','WEBP',quality=80,method=4)
    # face anchor-ish: keep crop info; touching bottom?
    man[k]=[img.width,H,int(y1>=h-2)]
    print(k,bg.astype(int),img.size,os.path.getsize(f'{out}/{k}.webp')//1024,'KB')
json.dump(man,open(out+'/portraits.json','w'),separators=(',',':'))
