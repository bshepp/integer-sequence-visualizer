"""The numbers in docs/ring-or-helix.md: the per-period screw motion (turn angle and
slide) of the 3D polyarc walk for polygonal numbers under two-residue tilt rules,
the reflection-symmetry centre of each turn sequence, if any, and what each of the
four sign patterns of that reflection does to the walk.

The walk is the one in src/viz3d/polyarc3d.ts (yaw about up, pitch about left,
each step an exact unit arc). Needs numpy.

  python scripts/ring-or-helix.py
"""
import math, random
import numpy as np

def rot(axis, angle):
    """Rotation matrix for `angle` about the unit vector `axis` (Rodrigues)."""
    x,y,z=axis; c,s=math.cos(angle),math.sin(angle); C=1-c
    return np.array([[c+x*x*C, x*y*C-z*s, x*z*C+y*s],
                     [y*x*C+z*s, c+y*y*C, y*z*C-x*s],
                     [z*x*C-y*s, z*y*C+x*s, c+z*z*C]])

def walk(turns):
    """Walk the (yaw, pitch) turns, in degrees, from the standard frame at the origin.
    Returns the vertices and the frame at each one (3x3, columns H, L, U)."""
    P=np.zeros(3); H=np.array([1.0,0,0]); L=np.array([0,1.0,0]); U=np.array([0,0,1.0])
    V=[P]; F=[np.array([H,L,U]).T]
    for y,q in turns:
        yaw=math.radians(y); pitch=math.radians(q); phi=math.hypot(yaw,pitch)
        if phi<1e-12: P=P+H
        else:
            w=(yaw*U+pitch*L)/phi; side=np.cross(w,H)
            P=P+(math.sin(phi)/phi)*H+((1-math.cos(phi))/phi)*side
            R=rot(w,phi); H=R@H; L=R@L; H/=np.linalg.norm(H); L-=H*(L@H); L/=np.linalg.norm(L); U=np.cross(H,L)
        V.append(P); F.append(np.array([H,L,U]).T)
    return V,F

def motion(turns):
    """(turn angle in degrees, signed slide) of the rigid motion carrying the walk's first
    frame to its last. The slide is measured along the axis about which the turn is
    counter-clockwise, so a walk and its mirror image have opposite signs. With no turn
    the motion is a translation: there is no axis, and the slide is its whole length."""
    V,F=walk(turns); R=F[-1]; P=V[-1]
    k=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])/2      # sin(theta) x axis
    ang=math.degrees(math.atan2(np.linalg.norm(k),(np.trace(R)-1)/2))
    if ang<1e-6: return 0.0, float(np.linalg.norm(P))
    w,v=np.linalg.eig(R); axis=np.real(v[:,np.argmin(abs(w-1))]); axis/=np.linalg.norm(axis)
    if axis@k<0: axis=-axis
    return ang, float(P@axis)

def period_motion(T, bend, tilt):
    """Walk the terms T; return (turn angle in degrees, |slide|) of the rigid motion
    carrying the start frame to the end frame."""
    ang,sl=motion([(bend(a),tilt(a)) for a in T]); return ang, abs(sl)

def signed(r,m): return r if 2*r<m else r-m
def poly(a): return lambda n:(a*n*n+(2-a)*n)//2
NAMES={1:'triangular',2:'squares',3:'pentagonal',4:'hexagonal',5:'heptagonal',6:'octagonal',7:'nonagonal',8:'decagonal'}

def turn_period(f,M):
    s=[f(n)%M for n in range(4*M+100)]
    return next(p for p in range(1,2*M+1) if s[:2*M]==s[p:p+2*M])

def centre(f,M,p):
    """An integer c with f(c-n) = f(n) mod M for all n (searched over one index period), or None."""
    for c in range(p):
        if all((f(c-n)-f(n))%M==0 for n in range(p)): return c if c<p//2 else c-p
    return None

def table(title, cases, bend, tilt, M):
    print(title); print('  sequence     period   turn(deg)   slide        centre')
    for a in cases:
        f=poly(a); p=turn_period(f,M); ang,sl=period_motion([f(n) for n in range(p)],bend,tilt); c=centre(f,M,p)
        print(f'  {NAMES[a]:11s} {p:6d}   {ang:8.3f}   {sl:9.2e}   {"none" if c is None else f"c = {c}"}')

# The four sign patterns: what the reflection n -> c-n does to (yaw, pitch).
SIGNS={'(+,+)':(1,1),'(-,-)':(-1,-1),'(+,-)':(1,-1),'(-,+)':(-1,1)}

def patterns(turns, tol=1e-9):
    """The sign patterns s with t_(c-n) = (s_y y_n, s_q q_n) for every n, each with a centre c."""
    p=len(turns); found=[]
    for name,(sy,sq) in SIGNS.items():
        for c in range(p):
            if all(abs(turns[(c-n)%p][0]-sy*turns[n][0])<tol and abs(turns[(c-n)%p][1]-sq*turns[n][1])<tol for n in range(p)):
                found.append(f'{name} c = {c if c<p//2 else c-p}'); break
    return found

def random_turns(p, s, rng):
    """One period of p random turns with t_(p-1-n) = (s_y y_n, s_q q_n), so the symmetry is
    centred on vertex 0; no symmetry if s is None."""
    T=[(rng.uniform(-170,170), rng.uniform(-80,80)) for _ in range(p)]
    if s:
        for n in range(p//2): T[p-1-n]=(s[0]*T[n][0], s[1]*T[n][1])
        if p%2: m=p//2; T[m]=(T[m][0]*(s[0]>0), T[m][1]*(s[1]>0))   # the middle step is its own partner
    return T

def mismatch(T, s):
    """How far the curve is from the symmetry the proposition claims: the largest distance
    between vertex -k and the image of vertex k under the map that fixes vertex 0 and sends
    H -> -H, L -> s_y L, U -> s_q U (the frame at vertex 0), over one period each way."""
    p=len(T); V,F=walk(T+T); X=V[p]; S=F[p]@np.diag([-1.0,s[0],s[1]])@F[p].T
    return max(float(np.linalg.norm(X+S@(V[p+k]-X)-V[p-k])) for k in range(p+1))

def sign_table(periods=(6,7,10,16), trials=20, seed=20261219):
    rng=random.Random(seed)
    print(f'random turn sequences, periods {periods}, {trials} trials each; seed {seed}')
    print('  pattern   turn(deg) min, max    |slide| min, max        symmetry mismatch')
    for name,s in [('none',None)]+list(SIGNS.items()):
        A=[];S=[];E=[]
        for p in periods:
            for _ in range(trials):
                T=random_turns(p,s,rng); ang,sl=motion(T); A.append(ang); S.append(abs(sl))
                if s: E.append(mismatch(T,s))
        print(f'  {name:7s}   {min(A):7.3f}, {max(A):7.3f}    {min(S):9.2e}, {max(S):9.2e}    {f"{max(E):.1e}" if E else "-"}')

def sequence_table(title, cases, bend, tilt, M):
    print(title); print('  sequence       period   turn(deg)   slide        pattern')
    for label,f in cases:
        p=turn_period(f,M); T=[(bend(f(n)),tilt(f(n))) for n in range(p)]; ang,sl=motion(T)
        print(f'  {label:13s} {p:6d}   {ang:8.3f}   {abs(sl):9.2e}   {"; ".join(patterns(T)) or "none"}')

def unsymmetric_ring(p=4, seed=20261219):
    """A turn sequence with none of the four patterns and no slide, found by bisection.
    A walk and its mirror image (every pitch negated) have opposite signed slides; the
    path between them used here keeps the yaws and swings each pitch q to -q through an
    unrelated value r, so it does not pass through a flat or a symmetric walk."""
    rng=random.Random(seed); T=random_turns(p,None,rng); r=[rng.uniform(-80,80) for _ in range(p)]
    at=lambda u:[(y,q*math.cos(math.pi*u)+r[i]*math.sin(math.pi*u)) for i,(y,q) in enumerate(T)]
    lo,hi=0.0,1.0; slo=motion(at(lo))[1]
    for _ in range(60):
        mid=(lo+hi)/2; sm=motion(at(mid))[1]
        if (sm>0)==(slo>0): lo,slo=mid,sm
        else: hi=mid
    Z=at((lo+hi)/2); ang,sl=motion(Z)
    print(f'a period-{p} turn sequence with no slide and no sign pattern; seed {seed}')
    print('  turns (yaw, pitch):  '+'  '.join(f'({y:.4f}, {q:.4f})' for y,q in Z))
    print(f'  turn(deg) {ang:.3f}   |slide| {abs(sl):.2e}   pattern: {"; ".join(patterns(Z,1e-3)) or "none"}')
    print(f'  slide at the two ends of the path: {motion(at(0))[1]:+.3f}, {motion(at(1))[1]:+.3f}')

if __name__=='__main__':
    flat360=lambda v:-((v%360)-180); tilt7=lambda v:360/7*signed(v%7,7)
    table('bend 1 deg x (a mod 360) - 180; tilt (360/7) deg x signed(a mod 7); M = 2520',
          range(1,9), flat360, tilt7, 2520)
    table('bend (360/7) deg x (a mod 7) - 180; tilt (360/11) deg x signed(a mod 11); M = 77',
          (2,3,4), lambda v:-(360/7*(v%7)-180), lambda v:360/11*signed(v%11,11), 77)
    print(); sign_table()
    print(); sequence_table('the same rule as the first table (M = 2520), with the sign pattern of each turn sequence',
          [('odd numbers',lambda n:2*n+1),('odd cubes',lambda n:(2*n+1)**3),('cubes',lambda n:n**3),
           ('a(n) = n',lambda n:n),('squares',lambda n:n*n),('pentagonal',poly(3))], flat360, tilt7, 2520)
    print(); unsymmetric_ring()
