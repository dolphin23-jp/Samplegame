"""ミハテの 人物の 絵の 一覧（目で 見る ための 確認用。art/preview/mihate2_*.png）。

使い方:
  python3 tools/pixelize/mihate_contact.py faces OUT.png <face_id>:<表情>,<表情>,... ...   顔絵（2 倍、1 人 1 行）
  python3 tools/pixelize/mihate_contact.py chars OUT.png <id> ...                      歩く 絵（3 倍、1 人 1 行）
  python3 tools/pixelize/mihate_contact.py trainers OUT.png <id> ...                   戦闘の 絵（2 倍、横に ならべる）
"""
import pathlib
import sys
from PIL import Image
mode,out=sys.argv[1],sys.argv[2]; items=sys.argv[3:]
R=str(pathlib.Path(__file__).resolve().parents[2] / 'public' / 'sprites') + '/'
BG=(53,68,99,255)
if mode=='faces':
    rows=[(i.split(':')[0],i.split(':')[1].split(',')) for i in items]
    S=2; c=96*S+8
    W=max(len(e) for _,e in rows)*c+4; H=len(rows)*c+4
    im=Image.new('RGBA',(W,H),BG)
    for r,(id,es) in enumerate(rows):
        for k,e in enumerate(es):
            f=Image.open(f'{R}faces/{id}_{e}.png').convert('RGBA').resize((96*S,96*S),Image.NEAREST)
            x,y=4+k*c,4+r*c
            Image.Image.paste(im,(200,200,220,255),(x-2,y-2,x+96*S+2,y+96*S+2)); Image.Image.paste(im,BG,(x-1,y-1,x+96*S+1,y+96*S+1))
            im.alpha_composite(f,(x,y))
elif mode=='chars':
    S=3; fw,fh=32*S,48*S
    im=Image.new('RGBA',(12*fw+8,len(items)*(fh+6)+6),(106,168,96,255))
    for r,id in enumerate(items):
        f=Image.open(f'{R}field/chars/{id}.png').convert('RGBA'); f=f.resize((f.width*S,f.height*S),Image.NEAREST)
        im.alpha_composite(f,(4,6+r*(fh+6)))
else:
    S=2
    ims=[Image.open(f'{R}trainers/{id}.png').convert('RGBA') for id in items]
    W=sum(i.width*S+16 for i in ims)+16; H=max(i.height for i in ims)*S+20
    im=Image.new('RGBA',(W,H),(200,210,225,255)); x=16
    for i in ims:
        i=i.resize((i.width*S,i.height*S),Image.NEAREST); im.alpha_composite(i,(x,H-10-i.height)); x+=i.width+16
im.convert('RGB').save(out)
print(out, im.size)
