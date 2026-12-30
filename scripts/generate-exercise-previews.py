"""Generate silent, illustrative exercise demos; no exercise code is executed.
Requires Pillow and svgpathtools. Run from any directory.
"""
import math, json, subprocess, colorsys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from svgpathtools import svg2paths
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/exercise-previews'
OUT.mkdir(parents=True, exist_ok=True)
DRILLS = json.loads(subprocess.check_output(['node','--input-type=module','-e','import {drills} from "./drills_data.js"; console.log(JSON.stringify(drills))'],cwd=ROOT))
N=160
S=2
INK='#222222'
GREEN='#00883e'
RED='#b93634'
BLUE='#2678ba'
PAPER='#ffffff'
SOFT='#a4a4a4'
BG='#f4f4f4'
def font(size):
    try: return ImageFont.truetype('DejaVuSans-Bold.ttf',int(size*S))
    except OSError: return ImageFont.load_default()
F=font(14)
SM=font(11)
def xy(p): return tuple(round(x*S) for x in p)
def rect(d,box,fill,outline=None,width=1):
    d.rectangle(xy(box),fill=fill,outline=outline,width=round(S*width))
def line(d,pts,color=INK,width=2.4):
    if len(pts)>1: d.line([xy(p) for p in pts],fill=color,width=round(S*width),joint='curve')
def dot(d,p,r=4,color=INK,outline=None,width=1):
    x,y=p; d.ellipse(xy((x-r,y-r,x+r,y+r)),fill=color,outline=outline,width=round(S*width))
def text(d,s,x,y,color=INK,small=False):
    d.text(xy((x,y)),s,fill=color,font=SM if small else F,anchor='mm')
def phase(d,s):
    text(d,s,80,143)
def scene():
    im=Image.new('RGB',(N*S,N*S),PAPER); d=ImageDraw.Draw(im)
    return im,d
def arrow(d,pts,c=INK):
    x,y=pts[-1]; a=math.atan2(y-pts[-2][1],x-pts[-2][0])
    p=[(x,y),(x-10*math.cos(a-.5),y-10*math.sin(a-.5)),(x-10*math.cos(a+.5),y-10*math.sin(a+.5))]
    d.polygon([xy(v) for v in p],fill=c)
def stylus(d,p):
    x,y=p
    dot(d,p,5,None,BLUE,1.6)
    line(d,[(x+4,y-4),(x+15,y-15)],BLUE,3)
def resample(pts,n=101):
    lengths=[math.dist(a,b) for a,b in zip(pts,pts[1:])]
    total=sum(lengths); j=0; v=0; out=[]
    for i in range(n):
        dist=total*i/(n-1)
        while j<len(lengths)-1 and v+lengths[j]<dist:
            v+=lengths[j]; j+=1
        a,b=pts[j:j+2]; f=(dist-v)/max(lengths[j],.0001)
        out.append(tuple(a[k]+(b[k]-a[k])*f for k in range(2)))
    return out
def shape(kind):
    if kind=='lines': return [(26,108),(134,29)]
    if kind=='contours': return [(28+104*t,72+42*math.sin(t*2*math.pi)) for t in [i/100 for i in range(101)]]
    if kind=='ellipses':
        a=-.28; return [(80+54*math.cos(t)*math.cos(a)-33*math.sin(t)*math.sin(a),76+54*math.cos(t)*math.sin(a)+33*math.sin(t)*math.cos(a)) for t in [-i*2*math.pi/120 for i in range(121)]]
    if kind=='triangles': return [(32,108),(78,24),(135,107),(32,108)]
    if kind=='quadrilaterals': return [(25,103),(49,30),(133,50),(112,121),(25,103)]
    if kind=='complex_shapes':
        return [(26,104),(42,36),(78,45)]+[(78+48*math.sin(t*math.pi/2),45+67*t) for t in [i/40 for i in range(1,41)]]+[(82,122),(26,104)]
    raise ValueError(kind)
def mix(a,b,t): return tuple(round(a[i]+(b[i]-a[i])*t) for i in range(3))
def svg_paths(path):
    paths,_=svg2paths(str(ROOT/path))
    b=[p.bbox() for p in paths]; x0=min(v[0] for v in b);x1=max(v[1] for v in b);y0=min(v[2] for v in b);y1=max(v[3] for v in b)
    k=min(116/max(x1-x0,1),100/max(y1-y0,1));cx=(x0+x1)/2;cy=(y0+y1)/2
    return [[(80+(z.real-cx)*k,73+(z.imag-cy)*k) for z in [p.point(i/100) for i in range(101)]] for p in paths]
# The ten dedicated form categories currently have no SVG entries. These are
# illustrations of the intended subject, not claims that plates have shipped.
# The four existing anatomy files are reused where available.
form_files={'eyes':'eye_simple','ears':'ear_simple','noses':'nose_simple','lips':'mouth_simple'}
form_paths={
'heads':[(77,19),(100,25),(114,45),(117,65),(106,82),(101,110),(72,121),(55,109),(47,79),(43,50),(53,29),(77,19)],
'torsos':[(54,24),(72,20),(87,20),(106,24),(126,42),(109,64),(103,86),(114,117),(82,123),(46,117),(57,84),(51,64),(34,42),(54,24)],
'arms':[(48,26),(64,20),(81,31),(88,60),(107,80),(122,112),(109,123),(95,100),(73,83),(62,61),(46,42),(48,26)],
'legs':[(67,18),(102,20),(105,51),(91,77),(91,105),(103,125),(75,125),(70,102),(73,78),(53,46),(67,18)],
'hands':[(56,120),(45,85),(28,65),(34,56),(54,74),(54,24),(62,19),(67,64),(71,16),(79,17),(81,65),(87,26),(95,29),(92,70),(101,43),(108,47),(104,92),(91,119),(56,120)],
'feet':[(31,98),(42,74),(78,62),(92,31),(114,34),(117,69),(126,89),(127,108),(112,118),(42,118),(31,98)]
}
def form(kind):
    if kind in form_files: return svg_paths('assets/svg/anatomy/'+form_files[kind]+'.svg')
    return [resample(form_paths[kind])]
def frame(key,t):
    im,d=scene()
    q=lambda a,b: max(0,min(1,(t-a)/(b-a)))
    if key.startswith('forms_') or key=='svg_shape_drill':
        paths=form(key[6:]) if key.startswith('forms_') else svg_paths('assets/svg/anatomy/eye_simple.svg')
        for p in paths: line(d,p,SOFT,2.2)
        p=q(.45,2.9); num=round(p*sum(len(path) for path in paths)); cursor=None
        for path in paths:
            part=path[:max(0,min(num,len(path)))]
            line(d,part,GREEN,3)
            if part: cursor=part[-1]
            num-=len(path)
        if cursor and t<3.1: stylus(d,cursor)
        phase(d,'Plate pending' if key.startswith('forms_') else 'Trace')
    elif key.startswith('angles_'):
        n=int(key.split('_')[-1]); a=55 if n==5 else 60
        v=(35,94); ray1=(121,94); ray2=(35+86*math.cos(math.radians(a)),94-86*math.sin(math.radians(a)))
        line(d,[ray1,v,ray2],INK,3)
        for i,val in enumerate([a-n,a,a+n]):
            x=12+i*48
            rect(d,(x,110,x+40,129),PAPER,GREEN if t>=1.9 and val==a else SOFT)
            text(d,str(val)+'°',x+20,119,GREEN if t>=1.9 and val==a else INK,True)
        if t>=1.9: line(d,[v,ray2],GREEN,3)
        elif t>=1.2: stylus(d,(80,120))
        phase(d,'Estimate' if t<1.9 else 'Match')
    elif key in ('dexterity_values','memory_values','dexterity_color','memory_color'):
        is_memory=key.startswith('memory'); is_color=key.endswith('color')
        tgt=(159,86,53) if is_color else (90,90,90)
        start=(70,129,155) if is_color else (202,202,202)
        f=q(1.15,2.8); player=mix(start,tgt,f)
        if is_memory:
            rect(d,(45,23,115,93),tgt if t<.8 or t>=3 else player if t>=1.1 else PAPER,SOFT)
            if t>=3: rect(d,(57,35,103,81),player)
        else:
            rect(d,(19,35,71,87),tgt);rect(d,(89,35,141,87),player)
            text(d,'Target',45,22,small=True);text(d,'Match',115,22,small=True)
        if not is_memory or t>=1.1:
            for idx in range(3 if is_color else 1):
                y=98+idx*11
                for x in range(20,140):
                    ratio=(x-20)/120
                    c=tuple(round(v*255) for v in colorsys.hsv_to_rgb(ratio,.8,.8)) if is_color and idx==0 else mix((25,25,25),(235,235,235),ratio)
                    rect(d,(x,y,x+1,y+5),c)
                dot(d,(40+75*f,y+2.5),4,PAPER,INK)
        phase(d,('Look' if t<.8 else 'Recall' if t<3 else 'Compare') if is_memory else 'Adjust' if t<3 else 'Match')
    elif key in ('two_points','three_points','four_points') or key.startswith('point_drill_'):
        count={'two_points':2,'three_points':3,'four_points':4}.get(key,1)
        pts={1:[(100,54)],2:[(43,41),(117,103)],3:[(32,40),(125,56),(73,109)],4:[(31,39),(119,28),(127,105),(51,119)]}[count]
        preview=.85 if count>1 else {'point_drill_05':.5,'point_drill_025':.25,'point_drill_01':.1}[key]
        # Exact look durations in the speed variants; longer blank/feedback makes purpose clear.
        if t<preview:
            for p in pts: dot(d,p,4)
            phase(d,'Look')
        elif t>=3.15:
            for p in pts: dot(d,p,4,INK);dot(d,(p[0]+1,p[1]-1),3,GREEN)
            phase(d,'Compare')
        else:
            count_draw=min(count,max(0,int(q(1.3,2.85)*(count+1))))
            for p in pts[:count_draw]: dot(d,(p[0]+1,p[1]-1),4,GREEN)
            if count_draw<count and t>=1.15: stylus(d,pts[count_draw])
            phase(d,'Recall')
    elif key.startswith('dexterity_point_drill') or key=='peripherals_points':
        r=8 if key.endswith('large') else 3 if key.endswith('small') else 5
        pts=[(38,41),(119,96),(43,112),(117,35)]; i=min(3,int(t/.95)); p=pts[i]
        if key=='peripherals_points': dot(d,(80,75),7,RED); dot(d,p,r)
        else: dot(d,p,r); dot(d,pts[(i+1)%4],r)
        if t%.95>.51: dot(d,p,r+2,GREEN);stylus(d,p)
        phase(d,'Focus + tap' if key=='peripherals_points' else 'Tap')
    elif key=='observation':
        rect(d,(8,29,76,112),PAPER,SOFT);rect(d,(84,29,152,112),PAPER,SOFT)
        p=[(23,48),(61,48),(61,90),(23,90),(23,48)]
        line(d,p,INK,2.4)
        r=resample([(x+76,y) for x,y in p]);progress=max(1,round(q(.5,2.9)*len(r)))
        line(d,r[:progress],INK,2.5)
        if t<3 and progress>1: stylus(d,r[progress-1])
        text(d,'Look',42,19,small=True);text(d,'Draw',118,19,small=True)
        phase(d,'Compare' if t>=3 else 'Copy')
    else:
        memory=key.startswith('memory_') or key=='complex_shapes'
        snake=key=='snake'
        kind=key.removeprefix('memory_').removeprefix('dexterity_')
        pts=shape('contours' if snake else kind)
        if snake:
            pts=[(x,y+10*math.sin(t*2.6+x/25)) for x,y in pts]
        r=resample(pts); p=max(1,round(q(1 if memory else .35,2.9)*len(r)))
        if not memory or t<.8 or t>=3.1:
            line(d,r,INK,2.4)
            if kind in ('lines','contours','ellipses') and not memory: arrow(d,r)
        if memory and t<.8: phase(d,'Look')
        elif memory and t<1: phase(d,'Recall')
        else:
            traced=[(x+(1.5*math.sin(i*.1) if memory else 0),y+(1.5*math.sin(i*.08) if memory else 0)) for i,(x,y) in enumerate(r[:p])]
            line(d,traced,GREEN,3)
            if p>1 and t<3.05: stylus(d,traced[-1])
            phase(d,'Compare' if memory and t>=3.1 else 'Recall' if memory else 'Follow' if snake else 'Trace')
    return im.resize((N,N),Image.Resampling.LANCZOS)
# 4 sec at 20fps; exact 100/250/500ms memory point examples.
cols=8; rows=math.ceil(len(DRILLS)/cols)
atlas=Image.new('RGB',(N*cols,N*rows),PAPER)
keys=[]
for i,drill in enumerate(DRILLS):
    key=drill['scoreKey']; keys.append(key)
    frames=[frame(key,i/20) for i in range(80)]
    frames[0].save(OUT/(key+'.webp'),save_all=True,append_images=frames[1:],duration=50,loop=0,quality=80,method=4)
    # For reduced motion, select a representative image, with reference visible.
    poster_t=2.8 if key.startswith('dexterity_') or key=='snake' or key.startswith('forms_') or key=='svg_shape_drill' else 3.25 if key.startswith('angles_') or key=='observation' else 0
    atlas.paste(frame(key,poster_t),((i%cols)*N,(i//cols)*N))
    print(key, (OUT/(key+'.webp')).stat().st_size)
atlas.save(OUT/'posters.webp',quality=90,method=6)
(ROOT/'exercise_preview_index.js').write_text('// Generated by scripts/generate-exercise-previews.py\nexport const previewKeys = '+json.dumps(keys,indent=2)+';\nexport const previewColumns = '+str(cols)+';\nexport const previewRows = '+str(rows)+';\n')
