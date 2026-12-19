# Latar video kartu Ketua PLP: hitam-emas futuristik, 6 detik berulang mulus, 720x1280.
import cairocffi as cairo, math, random, subprocess, sys
W,H,FPS,T=720,1280,24,6.0; N=int(FPS*T)
EMAS=(0.96,0.77,0.32); TERANG=(1.0,0.91,0.62)
random.seed(7)
def bg():
    s=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H); c=cairo.Context(s)
    g=cairo.RadialGradient(W/2,H*0.45,0,W/2,H*0.45,H*0.75); g.add_color_stop_rgb(0,0.09,0.075,0.04); g.add_color_stop_rgb(0.55,0.03,0.025,0.015); g.add_color_stop_rgb(1,0,0,0)
    c.set_source(g); c.paint()
    # kisi heksagon emas tipis
    r=46; dx=r*math.sqrt(3); c.set_line_width(1)
    for j in range(-1,int(H/(r*1.5))+2):
        for i in range(-1,int(W/dx)+2):
            cx=i*dx+(dx/2 if j%2 else 0); cy=j*r*1.5
            d=math.hypot(cx-W/2,cy-H*0.45)/(H*0.6); a=max(0.0,0.15-0.09*d)
            c.set_source_rgba(*EMAS,a)
            for k in range(6):
                t=math.pi/3*k+math.pi/6; x,y=cx+r*math.cos(t),cy+r*math.sin(t)
                (c.move_to if k==0 else c.line_to)(x,y)
            c.close_path(); c.stroke()
    return s
DASAR=bg()
P=[dict(x=random.uniform(0,W),y0=random.uniform(0,H),k=random.choice([1,1,2]),r=random.uniform(0.8,2.6),a=random.uniform(0.25,0.9),w=random.uniform(0,2*math.pi),amp=random.uniform(4,18)) for _ in range(110)]
JALUR=[dict(x=random.choice(range(60,W-60,40)),fase=random.random(),pj=random.uniform(120,260)) for _ in range(7)]
def hexa(c,cx,cy,r,rot):
    for k in range(6):
        t=rot+math.pi/3*k; x,y=cx+r*math.cos(t),cy+r*math.sin(t)
        (c.move_to if k==0 else c.line_to)(x,y)
    c.close_path()
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','30','-pix_fmt','yuv420p','-movflags','+faststart','-an',sys.argv[1]],stdin=subprocess.PIPE)
for f in range(N):
    u=f/N
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(s); c.set_source_surface(DASAR); c.paint()
    # sapuan cahaya diagonal, sekali per putaran
    sx=-W+u*3*W; g=cairo.LinearGradient(sx,0,sx+W*0.6,H*0.35)
    for o,a in [(0,0),(0.45,0.0),(0.5,0.10),(0.55,0.0),(1,0)]: g.add_color_stop_rgba(o,*TERANG,a)
    c.set_source(g); c.paint()
    # cincin heksagon berputar 60 derajat per putaran (mulus karena simetri)
    cx,cy=W/2,H*0.45
    for i,(r,lw,a) in enumerate([(300,2,0.55),(338,1.2,0.28),(260,1.2,0.22)]):
        hexa(c,cx,cy,r,(1 if i%2==0 else -1)*u*math.pi/3+math.pi/6); c.set_line_width(lw); c.set_source_rgba(*EMAS,a); c.stroke()
    # denyut di sudut cincin utama
    for k in range(6):
        t=u*math.pi/3+math.pi/6+math.pi/3*k; x,y=cx+300*math.cos(t),cy+300*math.sin(t)
        nyala=0.5+0.5*math.sin(2*math.pi*(u*2)+k)
        gr=cairo.RadialGradient(x,y,0,x,y,18); gr.add_color_stop_rgba(0,*TERANG,0.55*nyala); gr.add_color_stop_rgba(1,*EMAS,0); c.set_source(gr); c.arc(x,y,18,0,2*math.pi); c.fill()
    # garis sirkuit menyala yang bergerak naik
    for j in JALUR:
        y=H-((u+j['fase'])%1)*(H+j['pj']*2)+j['pj']
        g=cairo.LinearGradient(0,y,0,y+j['pj']); g.add_color_stop_rgba(0,*TERANG,0.0); g.add_color_stop_rgba(0.2,*TERANG,0.55); g.add_color_stop_rgba(1,*EMAS,0)
        c.set_source(g); c.set_line_width(1.6); c.move_to(j['x'],y); c.line_to(j['x'],y+j['pj']); c.stroke()
    # bara emas naik
    for p in P:
        y=(p['y0']-u*H*p['k'])%H; x=p['x']+p['amp']*math.sin(2*math.pi*u*p['k']+p['w'])
        kedip=0.6+0.4*math.sin(2*math.pi*u*3+p['w'])
        gr=cairo.RadialGradient(x,y,0,x,y,p['r']*4); gr.add_color_stop_rgba(0,*TERANG,p['a']*kedip); gr.add_color_stop_rgba(0.35,*EMAS,p['a']*0.5*kedip); gr.add_color_stop_rgba(1,*EMAS,0)
        c.set_source(gr); c.arc(x,y,p['r']*4,0,2*math.pi); c.fill()
    # vinyet
    v=cairo.RadialGradient(W/2,H/2,H*0.3,W/2,H/2,H*0.75); v.add_color_stop_rgba(0,0,0,0,0); v.add_color_stop_rgba(1,0,0,0,0.75); c.set_source(v); c.paint()
    s.flush(); ff.stdin.write(bytes(s.get_data()))
ff.stdin.close(); ff.wait()
