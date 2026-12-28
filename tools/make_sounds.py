"""Turns the original recordings into the small game files in sounds/.
Usage: python3 make_sounds.py ORIGINALS_FOLDER ../sounds   (needs ffmpeg, numpy, scipy)
ORIGINALS_FOLDER holds the recordings as s00.mp3 .. s22.mp3, in alphabetical order of their full names."""
import numpy as np,subprocess,sys,json,os
from scipy.signal import butter,sosfiltfilt,resample
SRC,OUT=sys.argv[1:3];SR=32000;rng=np.random.default_rng(7)
def load(n,ch=2):
    r=subprocess.run(['ffmpeg','-v','error','-i',f'{SRC}/s{n:02d}.mp3','-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,ch).astype(np.float64)
def cut(x,a,b):i=int(round(a*SR));return x[i:i+int(round((b-a)*SR))].copy()
def flt(x,lo=None,hi=None,o=2):
    if lo:x=sosfiltfilt(butter(o,lo,'high',fs=SR,output='sos'),x,axis=0)
    if hi:x=sosfiltfilt(butter(o,hi,'low',fs=SR,output='sos'),x,axis=0)
    return x
def fade(x,a,b,p=1.):
    n=len(x);i=int(a*SR);j=int(b*SR);x=x.copy()
    if i:x[:i]*=(np.sin(np.linspace(0,np.pi/2,i))**2)[:,None]
    if j:x[n-j:]*=((np.cos(np.linspace(0,np.pi/2,j))**2)**p)[:,None]
    return x
def soft(x,c=.8):
    a=np.abs(x);return np.where(a>c,np.sign(x)*(c+(1-c)*np.tanh((a-c)/(1-c))),x)
db=lambda v:10**(v/20)
rms=lambda x:np.sqrt((x**2).mean())
def even(x,win=1.2,k=.7):
    "Levels slow volume bumps without touching the texture."
    n=int(win*SR);e=np.sqrt(np.convolve((x**2).mean(1),np.ones(n)/n,'same'))+1e-6
    e[:n//2]=e[n//2];e[-(n//2):]=e[-(n//2)-1];return x*((np.median(e)/e)**k)[:,None]
def bed(x,t):x=x/rms(x)*db(t);return soft(x,.7)
def width(x,w):m=x.mean(1,keepdims=True);return m+(x-m)*w
def write(name,x,br):
    x=np.clip(x,-.98,.98);subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ac',str(x.shape[1]),'-ar',str(SR),'-i','-','-c:a','libmp3lame','-b:a',br,'-map_metadata','-1','-write_xing','0',f'{OUT}/{name}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
# ---- loops: level parts only, with spare length at both ends that the game folds together
B={'crowd-jv':width(even(flt(cut(load(10),21.5,40),110)),.6),'crowd-calm':even(flt(cut(load(9),180.5,201),90)),'crowd-rowdy':even(flt(cut(load(8),95.5,111.5),260,9000,3),1.6),
   'crowd-cup':width(even(flt(cut(load(7),4,21.8),80)),.5),'rain-light':even(flt(cut(load(19),109,124),250)),'rain-heavy':even(flt(cut(load(18),3.5,19),180)),'wind':flt(cut(load(21),20.5,39),70,5000),'outdoor':flt(cut(load(20),8.5,30),260)}
for k,x in B.items():write(k,bed(x,-21),'64k' if k!='outdoor' and k!='wind' else '48k')
# ---- crowd reactions: own build-up and own decay
def react(x,a,b,t,p=1.):
    x=fade(x,a,b,p);n=int(.4*SR);e=np.sqrt(np.convolve((x**2).mean(1),np.ones(n)/n,'same')).max();return soft(x/e*db(t),.75)
hs,col,cup,dis,calm=load(12),load(11),load(13),load(14),load(9)
def lay(a,b,k,off=0):
    n=max(len(a),len(b)+int(off*SR));o=np.zeros((n,2));o[:len(a)]+=a;i=int(off*SR);o[i:i+len(b)]+=b*k*rms(a)/rms(b);return o
clap=np.zeros((int(4.4*SR),2))
for i in range(150):
    at=int((.25+rng.random()**1.5*3.7)*SR);n=int(.02*SR);w=rng.standard_normal(n)*np.exp(-np.arange(n)/(SR*.0035));p=rng.random();clap[at:at+n]+=np.outer(w,[1-p*.7,.3+p*.7])*(.3+rng.random()*.7)
clap=flt(clap,700,6500)
R={'goal-jv':react(lay(flt(cut(col,2.6,7),220),clap,.55),.25,2.6,-19),'goal-varsity':react(flt(cut(hs,.55,7),160),.3,3.6,-15),'goal-college':react(flt(cut(col,.45,9.6),120),.2,4.6,-15),
   'goal-pro':react(lay(flt(cut(cup,11.6,20.2),110,7500),flt(cut(col,.6,8),200),.5,.15),.3,5,-14),'goal-cup':react(width(flt(cut(cup,10.7,25.5),70),.65),.4,6.5,-13),
   'groan':react(flt(cut(dis,4.75,9.4),130),.12,2.4,-17),'swell-1':react(flt(cut(calm,30.5,38.5),110),.7,3,-17),'swell-2':react(flt(cut(calm,78,84),110),.5,2.6,-17),'swell-3':react(flt(cut(calm,211,219),110),.6,3,-17),'swell-4':react(flt(cut(calm,236,243.5),110),.6,3,-17)}
for k,x in R.items():write(k,x,'64k')
# ---- one strip with every short sound. A click at the very start tells the game where the strip begins.
strip=[np.zeros((int(.16*SR),1))];strip[0][:24]=.9;pos=len(strip[0]);cuts={}
def add(k,x,peak,a=.002,b=.04):
    global pos
    x=fade(x,a,min(b,len(x)/SR*.8));x=x/np.abs(x).max()*db(peak);cuts.setdefault(k,[]).append([round(pos/SR-.0,4),round(len(x)/SR,3)]);g=np.zeros((int(.05*SR),1));strip.extend([x,g]);pos+=len(x)+len(g)
def on(x,t,back=.004):
    "Finds the true start of the hit near t, so nothing plays late."
    s=np.abs(x[int((t-.02)*SR):int((t+.06)*SR),0]);p=s.max();i=np.argmax(s>p*.18);return t-.02+i/SR-back
T=flt(load(1,1),60)
for t in [12.264,13.064,13.956,16.284,15.484,14.716]:a=on(T,t);add('touch',flt(cut(T,a,a+.12),None,6500),-15,b=.08)
for t in [1.004,2.26,5.184,25.928,23.548,30.052]:a=on(T,t);add('pass',cut(T,a,a+.17),-9,b=.11)
for t in [3.948,8.1,9.504,17.552,22.068,32.544]:a=on(T,t);add('drive',cut(T,a,a+.2),-6,b=.13)
K=flt(load(6,1),45);k0=on(K,.118)
def thud(n,f0,f1,dec):t=np.arange(n)/SR;f=f1+(f0-f1)*np.exp(-t*34);return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/dec))[:,None]
for t in [11.02,19.012,20.56,27.416,28.784]:
    a=on(T,t);h=cut(T,a,a+.24);h/=np.abs(h).max();k=cut(K,k0,k0+.24);k/=np.abs(k).max();add('shot',h*.6+k*.75+thud(len(h),150,62,.05)*.42,-3,b=.15)
add('kick',cut(K,k0,k0+.2),-4,b=.13)
P=flt(load(3,1),170)
for t,d,f in [(.152,.17,1),(.98,.5,1.05),(1.72,.34,.94),(2.1,.22,1.1)]:
    a=on(P,t);h=cut(P,a,a+d);h=fade(h,.0005,d*.8,2)/np.abs(h).max();n=int(.75*SR);t2=np.arange(n)/SR;ring=sum(g*np.sin(2*np.pi*q*f*t2)*np.exp(-t2/dd) for q,g,dd in [(412,.5,.1),(1093,.35,.19),(1987,.2,.13),(3120,.1,.07)])[:,None]
    o=ring*.24*(1-np.exp(-t2/.002))[:,None];o[:len(h)]+=h;add('post',o,-5,.0005,.3)
S=flt(load(5,1),180)
for i,t in enumerate([.436,.712,.956,1.136,1.404,1.732]):
    x=cut(S,t-.05,t+.13);add('step',x,-14,.03,.09)
for i in range(3):
    n=int(.13*SR);w=rng.standard_normal((n,1));t2=np.arange(n)/SR;x=flt(w,500+i*120,3400)*(np.exp(-((t2-.028)/.018)**2)+.45*np.exp(-((t2-.075)/.014)**2))[:,None];add('squelch',x,-16,.004,.05)
add('dive',cut(flt(load(2,1),200),.385,.66),-10,.02,.12)
G=flt(load(4,1),900);add('slide',cut(G,.3,.86),-13,.08,.25);add('slide',cut(G,.42,.98)[::1],-14,.05,.28)
W=flt(load(22,1),500);end=cut(W,3.02,3.24)
def toot(d):
    a=cut(W,.822,.822+d);n=int(.03*SR);r=np.linspace(0,1,n)[:,None];j=np.sin(r*np.pi/2)
    # joined at the best matching point, so the tone does not click
    best=max(range(0,400),key=lambda i:float((a[-n:]*end[i:i+n]).sum()));e=end[best:];return np.concatenate([a[:-n],a[-n:]*np.cos(r*np.pi/2)+e[:n]*j,e[n:]])
for d in (.1,.3,.85):add('whistle',toot(d),-9,.001,.05)
U=load(16,1);u=cut(U,.232,.415);u=resample(u,int(len(u)/1.3));add('button',u,-14,.002,.03)
add('trophy',cut(load(15,1),.1,1.0),-9,.002,.25);add('phone',cut(load(17,1),.068,.95),-10,.004,.25)
write('hits',np.concatenate(strip+[np.zeros((int(.2*SR),1))]),'96k')
json.dump({'version':2,'files':[],'loops':list(B),'reactions':list(R),'hits':'hits.mp3','cuts':cuts},open(f'{OUT}/pack.json','w'),separators=(',',':'))
print({k:len(v) for k,v in cuts.items()},round(pos/SR,1),'s strip');print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))//1024,'KB total')
