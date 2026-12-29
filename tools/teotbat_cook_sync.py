# 화가의 요리 그림 2판(cook.js) → 저장소 사본 teotbat-fa-cook.js. FarmArt3(teotbat-fa-place.js) 위에 요리 화면만 덮어쓴다.
# 쓰는 법: python tools/teotbat_cook_sync.py [그림 폴더]   (기본: 새그림-4/코드). 그림이 바뀌면 다시 돌리면 끝
import os,sys
D=(sys.argv[1] if len(sys.argv)>1 else os.environ.get('TEOTBAT_ART','.')+'/새그림-4/코드').rstrip('/')
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','playground/shelf/teotbat/js/')
s=open(D+'/cook.js').read();a='})(window);'
assert s.rstrip().endswith(a) and s.count(a)==1,'cook.js 끝이 바뀜'
s=s.rstrip()[:-len(a)]+'})(W4);'
q="(function(){\nconst A=window.FarmArt3;if(!A)return;const W4={FarmArt:Object.assign({},A,{_:Object.assign({},A._,{cache:{}})})};\n"+s+"\nA.cook2=1;\n})();\n"
open(J+'teotbat-fa-cook.js','w').write(open(J+'teotbat-draw.js').read().split('\n')[0]+'\n'+q);print('끝',len(q)//1024,'KB')
