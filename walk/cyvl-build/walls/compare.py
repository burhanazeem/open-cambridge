"""usage: compare.py FRONT [top_ft] [from_ft to_ft]   photo above, drawing below, same scale. Writes $S/tools/out/FRONT.jpg"""
import sys,json,subprocess,tempfile,os
from PIL import Image,ImageDraw
S='/path/to/work'; R='/path/to/open-cambridge/walk/cyvl-build/fronts'
name=sys.argv[1]; top=float(sys.argv[2]) if len(sys.argv)>2 else 24
f=json.load(open(f'{R}/{name}.json')); W=((f['right'][0]-f['left'][0])**2+(f['right'][1]-f['left'][1])**2)**.5
x0,x1=(float(sys.argv[3]),float(sys.argv[4])) if len(sys.argv)>4 else (0,W)
k=min(40,max(12,1500/(x1-x0+2))); w,h=int((W+2)*k)+1,int(top*k)+1
d=tempfile.mkdtemp(dir=S); png=d+'/s.png'
subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--headless=new','--no-first-run','--hide-scrollbars','--disable-gpu',f'--user-data-dir={d}/p',f'--window-size={w},{h+90}','--virtual-time-budget=4000',f'--screenshot={png}',f'http://127.0.0.1:8017/walk/cyvl-build/fronts/preview.html?front={name}&k={k}&top={top}'],capture_output=True,timeout=60)
draw=Image.open(png).convert('RGB').crop((0,0,w,h))
ph=Image.open(f'{S}/cyvl/read/{f["wall"]}.png').convert('RGB'); s=ph.width/ f.get('photo_ft',ph.width/15)
s=15; H=ph.height/s; box=(-1*s,(H-top)*s,(W+1)*s,H*s); ph=ph.crop(tuple(map(int,box))).resize((w,h),Image.LANCZOS)
a,b=int(x0*k),int((x1+2)*k); out=Image.new('RGB',(b-a,2*h+24),'white'); out.paste(ph.crop((a,0,b,h)),(0,0)); out.paste(draw.crop((a,0,b,h)),(0,h+24))
g=ImageDraw.Draw(out)
for i in range(int(x0),int(x1)+1): 
    x=(i+1)*k-a; g.line([(x,h),(x,h+(12 if i%5==0 else 5))],fill='black')
    if i%5==0: g.text((x+2,h+11),str(i),fill='black')
os.makedirs(S+'/tools/out',exist_ok=True); out.save(f'{S}/tools/out/{name}.jpg',quality=88); print(f'{S}/tools/out/{name}.jpg',out.size)
