"""에잇섬 단청 한 벌(군복·헬멧)에 쓰는 그림 한 장(tex/pat/danset_512.jpg)을 코드로 그린다(12/27 BK '헬멧, 군복을 단청 … 세트를 만들어줘'). 0원, 가져온 그림 없음.
쓰는 법: python3 tools/isle_dan_tex.py [나올 파일]   (안 적으면 playground/static/duel-app/tex/pat/danset_512.jpg)
그림 자리: 아래 = 소매·바짓단·헬멧 테에 두르는 띠(가로로 이어짐, 높이는 셰이더의 0.6262 와 맞음), 위 왼쪽 = 등·정수리 연꽃 하나(가운데 100,412 · 반지름 92).
"""
import os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "../playground/static/duel-app/tex/pat/danset_512.jpg")
# 단청 군복용 그림: 아래 = 끝단 띠(가로로 이어짐), 위 왼쪽 = 등 연꽃 하나. 실제 단청 머리초 차례(먹·분 긋기 → 연화머리초 → 휘)를 우리가 새로 그림
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
S=4; N=512*S; im=Image.new('RGB',(N,N),'#254a3e'); d=ImageDraw.Draw(im)
INK='#17120f'; WH='#efe5d0'
FAM={'red':['#7d2317','#c4482b','#e98a63','#f7cdb4'],'yel':['#a8691a','#dba030','#f0cd72','#faeebf'],'blu':['#1b3263','#2f61a6','#7aa9d8','#cfe3f2'],'grn':['#1c5442','#2f8a68','#86c6a4','#d5ecd9'],'pnk':['#8e2a35','#cf5b62','#ee9e9b','#fbdcd6']}
def pf(x): return x*S
def rect(y0,y1,c): d.rectangle([0,N-pf(y1),N,N-pf(y0)],fill=c)   # y = 끝단에서 위로(512 기준 칸)
def poly(pts,c): d.polygon([(x*S,N-y*S) for x,y in pts],fill=c)
def petal(cx,cy,a,l,w,fam,wrap=True):   # 끝이 살짝 뾰족한 꽃잎: 겹겹이 빛넣기(어둡게 → 밝게), 분선, 먹선
    ca,sa=np.cos(a),np.sin(a); t=np.linspace(0,1,40)
    def shp(k,base=0.0):
        L=l*(1-(1-k)*.55); W=w*k; prof=W*np.sin(np.pi*np.clip(t,0,1)**.72)**.85*(1-.12*t); x=base+t*L
        pts=[(x_,p_) for x_,p_ in zip(x,prof)]+[(x_,-p_) for x_,p_ in zip(x[::-1],prof[::-1])]; return pts
    C=FAM[fam]
    for k,c in((1.10,INK),(1.0,WH),(.90,C[2]),(.68,C[1]),(.42,C[0])):
        for ox in((-512,0,512) if wrap else (0,)): poly([(cx+ox+x*ca-y*sa,cy+x*sa+y*ca) for x,y in shp(k)],c)
def disc(cx,cy,r,c,wrap=True):
    for ox in((-512,0,512) if wrap else (0,)): d.ellipse([(cx+ox-r)*S,N-(cy+r)*S,(cx+ox+r)*S,N-(cy-r)*S],fill=c)
y0=58; BH=128; y=y0+BH+15
# 3) 휘: 비늘 넷 줄이 위로 겹겹이. 위 줄부터 그려 아래 줄이 덮음
P=64; rows=[('grn',y+80),('blu',y+54),('yel',y+28),('red',y+2)]
def scal(cx,cy,r,fam):
    C=FAM[fam]
    for k,c in((1.0,INK),(.94,WH),(.84,C[2]),(.66,C[1]),(.44,C[0]),(.2,C[3])):
        for ox in(-512,0,512): d.ellipse([(cx+ox-r*k)*S,N-(cy+r*k*1.12)*S,(cx+ox+r*k)*S,N-(cy-r*k*1.12)*S],fill=c)
for j,(fam,cy) in enumerate(rows):
    for i in range(9): scal(i*P+(P/2 if j%2 else 0),cy,P*.55,fam)
# 1) 긋기(끝단): 먹 · 분 · 석간주-장단-육색 · 분 · 먹
y=0
for h,c in((11,INK),(7,WH),(9,FAM['red'][0]),(11,FAM['red'][1]),(8,FAM['red'][2]),(6,WH),(6,INK)): rect(y,y+h,c); y+=h
y0=y   # 58
# 2) 연화머리초: 군청 바탕, 큰 연꽃 둘 + 사이 녹화
BH=128; rect(y0,y0+BH,FAM['blu'][0]); cy=y0+BH/2
for i in range(2):
    cx=128+256*i
    for k in range(12): petal(cx,cy,np.pi*2*(k+.5)/12,62,13,'pnk' )
    for k in range(8): petal(cx,cy,np.pi*2*k/8+np.pi/8*0,56,17,'red')
    disc(cx,cy,24,INK); disc(cx,cy,22,WH); disc(cx,cy,19,FAM['grn'][1]); disc(cx,cy,13,FAM['yel'][1]); disc(cx,cy,10.5,FAM['yel'][2])
    for k in range(6): disc(cx+6.5*np.cos(k*np.pi/3),cy+6.5*np.sin(k*np.pi/3),1.9,FAM['red'][0])
    disc(cx,cy,1.9,FAM['red'][0])
    gx=256*i
    for a in(np.pi/2,-np.pi/2): 
        petal(gx,cy,a,60,18,'grn'); petal(gx,cy,a+.62,50,11,'yel'); petal(gx,cy,a-.62,50,11,'yel')
    disc(gx,cy,12,INK); disc(gx,cy,10,WH); disc(gx,cy,7.5,FAM['blu'][2]); disc(gx,cy,4,FAM['blu'][1])
y=y0+BH
for h,c in((5,INK),(5,WH),(5,INK)): rect(y,y+h,c); y+=h
top=y+80+P*.55*1.12; print('띠 높이',top)
# 등 연꽃(위 왼쪽 184칸): 바탕 천색 위 둥근 연꽃
cx,cy,R=100,512-100,92
disc(cx,cy,R,INK,0); disc(cx,cy,R*.965,FAM['yel'][1],0); disc(cx,cy,R*.93,FAM['yel'][2],0); disc(cx,cy,R*.885,INK,0); disc(cx,cy,R*.865,FAM['blu'][0],0)
for k in range(12): petal(cx,cy,np.pi*2*(k+.5)/12,R*.83,R*.165,'blu',0)
for k in range(12): petal(cx,cy,np.pi*2*k/12,R*.80,R*.17,'red',0)
for k in range(8): petal(cx,cy,np.pi*2*(k+.5)/8,R*.55,R*.17,'grn',0)
disc(cx,cy,R*.27,INK,0); disc(cx,cy,R*.25,WH,0); disc(cx,cy,R*.225,FAM['yel'][1],0); disc(cx,cy,R*.19,FAM['yel'][2],0)
for k in range(7): a=k*np.pi*2/6; q=0 if k==6 else R*.115; disc(cx+q*np.cos(a),cy+q*np.sin(a),R*.036,FAM['grn'][0],0)
o=im.resize((512,512),Image.LANCZOS)
# 물감 결: 아주 옅은 얼룩(손으로 칠한 느낌)
rng=np.random.default_rng(7); a=np.asarray(o).astype(float); n=np.asarray(Image.fromarray((rng.random((128,128))*255).astype(np.uint8)).resize((512,512),Image.BICUBIC)).astype(float)/255-.5; a*=1+n[...,None]*.09
o=Image.fromarray(a.clip(0,255).astype(np.uint8)); o.save(OUT,quality=86); print(OUT,os.path.getsize(OUT),'B')
