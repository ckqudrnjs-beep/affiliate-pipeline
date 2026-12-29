# 구운 npz → 색 webp(sRGB) + 법선·거칠기 한 장(R=법선x, G=거칠기, B=법선y): python isle_veh_pack.py <npz> <저장 앞이름> <크기,…> [webp 품질] [jpg 품질]
import numpy as np,sys
from PIL import Image
src,dst,sizes=sys.argv[1],sys.argv[2],[int(v) for v in sys.argv[3].split(',')]
d=np.load(src); C,R,N=[d[k].astype(np.float32) for k in 'CRN']
s=np.where(C<=.0031308,C*12.92,1.055*np.clip(C,1e-6,1)**(1/2.4)-.055)
def rs(a,n):
    k=a.shape[0]//n
    return a.reshape(n,k,n,k,-1).mean((1,3))
for n in sizes:
    lin=rs(np.clip(C,0,1),n); c=np.where(lin<=.0031308,lin*12.92,1.055*np.clip(lin,1e-6,1)**(1/2.4)-.055)
    if 'truck' in dst:   # 알파 = 칠 몫(차 색이 곱해질 밝기): .5+.5*sqrt
        gy=np.maximum(0,lin[...,2]-1.13*(lin[...,0]-lin[...,2])); c=np.concatenate([c,(.5+.5*np.sqrt(np.clip(gy,0,1)))[...,None]],2)
    Image.fromarray((np.clip(c,0,1)*255+.5).astype(np.uint8)).save(f'{dst}_c_{n}.webp',quality=int(sys.argv[4]) if len(sys.argv)>4 else 84,method=6,alpha_quality=40)
    nn=rs(N,n)*2-1; nn/=np.maximum(1e-6,np.linalg.norm(nn,axis=2,keepdims=True)); r=rs(np.clip(R[...,:1],0,1),n)
    o=np.concatenate([nn[...,:1]*.5+.5,r,nn[...,1:2]*.5+.5],2); Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(f'{dst}_n_{n}.jpg',quality=int(sys.argv[5]) if len(sys.argv)>5 else 84,subsampling=0,optimize=True)
