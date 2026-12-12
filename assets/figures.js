// Mathematical illustrations. All coordinates below are in a 500-unit view.
document.querySelectorAll('canvas[data-topic]').forEach(illustrate);

function illustrate(canvas) {
  const ctx = canvas.getContext('2d');
  const {cos, sin, sqrt, exp, PI, hypot, tanh, cosh, abs} = Math;
  const tau = PI*2;
  const ink = '#183c59', orange = '#cb501d', light = '#96aaba', paper = '#faf9f5';
  const topic = canvas.dataset.topic;
  ctx.translate(canvas.width/2, canvas.height/2);
  ctx.scale(3,3);
  ctx.lineCap = ctx.lineJoin = 'round';

  function stroke(points, color=ink, width=1, fill) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function sample(f, a=0, b=tau, n=144) {
    return Array.from({length:n+1}, (_,i) => f(a+(b-a)*i/n));
  }
  function dot([x,y], r=4, color=orange) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fillStyle=color;
    ctx.fill();
  }
  function arrow(points, color=ink, size=6) {
    const [x,y] = points.at(-1), [u,v] = points.at(-2);
    const a = Math.atan2(y-v,x-u);
    const wing = t => [x-size*cos(a+t), y-size*sin(a+t)];
    stroke(points,color,1.45);
    stroke([wing(.46),[x,y],wing(-.46)],color,1.5);
  }

  // For X³−Y³, the three roots lie 120° apart on the equator.
  // F is proportional to the product of (1 − q·root) on the unit sphere.
  // The Liouville field points along −grad log F. Normalize for legibility.
  function liouvilleSphere(R) {
    const angles = [0,tau/3,2*tau/3];
    const roots = angles.map(a => [cos(a),sin(a),0]);
    const sphere = (a,b) => [cos(a)*sin(b),sin(a)*sin(b),cos(b)];
    const project = ([x,y,z]) => {
      const u=x*cos(.23)-y*sin(.23), v=x*sin(.23)+y*cos(.23);
      return [R*v, R*(.8*u-.6*z), .6*u+.8*z];
    };
    function flow([x,y,z]) {
      let dx=0, dy=0, dz=0;
      for (const [a,b] of roots) {
        const d = a*x+b*y;
        dx += (a-d*x)/(1-d);
        dy += (b-d*y)/(1-d);
        dz -= d*z/(1-d);
      }
      const length=hypot(dx,dy,dz);
      return [dx/length,dy/length,dz/length];
    }
    function arc(points, front, color, width) {
      let segment = [];
      for (const p of points) {
        if ((p[2]>=0) === front) segment.push(p);
        else if (segment.length) {
          stroke(segment,color,width);
          segment=[];
        }
      }
      if (segment.length) stroke(segment,color,width);
    }
    ctx.rotate(-.31);
    const rim = sample(t=>[R*cos(t),R*sin(t)],0,tau,360);
    const shade = ctx.createRadialGradient(-R*.25,-R*.4,0,0,0,R);
    shade.addColorStop(0,'#fffefa');
    shade.addColorStop(.78,'#eff2f0');
    shade.addColorStop(1,'#d9e2e6');
    stroke(rim,ink,1.6,shade);
    for (let i=0;i<36;i++) {
      arc(sample(t=>project(sphere(tau*i/36,t)),0,PI,240),true,'#92a8b7',.75);
    }
    for (let i=1;i<18;i++) {
      arc(sample(t=>project(sphere(t,PI*i/18)),0,tau,360),true,'#92a8b7',.75);
    }
    // Integral curves sampled at equal angular increments on the visible hemisphere.
    for (let row=0;row<12;row++) {
      const b=(row+1)*PI/13;
      const count=3*Math.round(9*sin(b));
      for (let j=0;j<count;j++) {
        const a=tau*(j+.5)/count;
        let q=sphere(a,b);
        if (project(q)[2]<.23 || cos(3*a)<-.965) continue;
        const path=[project(q)];
        for (let k=0;k<12;k++) {
          if (roots.some(([x,y])=>q[0]*x+q[1]*y>.998)) break;
          const v=flow(q);
          const next=q.map((c,i)=>c+.010*v[i]);
          q=next.map(c=>c/hypot(...next));
          path.push(project(q));
        }
        if (path.length>6) arrow(path,ink,5.5);
      }
    }
    // Three meridians bisect the root sectors. The far side is dashed.
    for (const front of [false,true]) {
      ctx.setLineDash(front ? [] : [5,6]);
      for (const a of angles) {
        const meridian = t=>project(sphere(a+PI,t));
        const curve = sample(meridian,0,PI,400);
        arc(curve,front,paper,6);
        arc(curve,front,front?orange:'#d58e6b',front?3.8:2.5);
        const saddle = meridian(PI/2);
        if ((saddle[2]>0)===front) {
          dot(saddle,6.5,front?orange:'#d58e6b');
          dot(saddle,2.7,paper);
        }
      }
    }
    ctx.setLineDash([]);
    for (const z of [-1,1]) {
      const p = project([0,0,z]);
      dot(p,8,paper);
      dot(p,6,z>0 ? orange : '#d58e6b');
    }
    for (const root of roots) {
      const p=project(root);
      dot(p,8,paper);
      dot(p,6,p[2]>0 ? ink : light);
      dot(p,4,paper);
    }
  }
  if (topic==='sphere' || topic==='urdım') {
    liouvilleSphere(topic==='sphere'?204:174);
    return;
  }

  function axes() {
    ctx.setLineDash([4,5]);
    stroke([[-218,0],[218,0]],light);
    stroke([[0,-165],[0,165]],light);
    ctx.setLineDash([]);
  }

  // A mesh of parallel sections, drawn from the far edge to the near edge.
  function surface(height) {
    const project=(x,y)=>[147*x-74*y,41*x+84*y-120*height(x,y)];
    for (let row=-24;row<=24;row++) {
      const y=row/24;
      const curve=sample(x=>project(x,y),-1,1,96);
      if (row>-24) {
        for (let j=0;j<96;j+=2) {
          const x=j/48-1;
          const cell=[project(x,y-1/24),project(x+1/24,y-1/24),
            curve[j+2],curve[j]];
          stroke(cell,ink,.74,paper);
        }
      }
    }
    // Highlight a cross section on the visible face.
    const section=sample(y=>project(0,y),0,1,80);
    stroke(section,paper,5);
    stroke(section,orange,2.8);
    dot(section[0],5);
    dot(section.at(-1),4);
  }
  function graph(f, color=ink, width=1.5) {
    stroke(sample(x=>[190*x,-140*f(x)],-1,1,256),color,width);
  }
  function phaseSpace(shear) {
    ctx.rotate(-.36);
    axes();
    for (let i=1;i<=14;i++) {
      const orbit=t=>[14*i*cos(t)+shear*i*sin(t),9*i*sin(t)];
      stroke(sample(orbit),i===10?orange:ink,i===10?2.6:1);
      if(i%3===0) arrow(sample(orbit,1-i*.33,.83-i*.33,8));
      if(i===10) dot(orbit(-.54),6);
    }
  }
  function waves(offset,frequency) {
    for(let i=-17;i<=17;i++) {
      const wave = x=>[168*x-2.5*i, 5*i-96/cosh(frequency*(x-i*offset))**2+45];
      stroke(sample(wave,-1,1),i===8?orange:ink,i===8?2.8:1.2);
      if(i===8) dot(wave(i*offset),5);
    }
  }
  function funnel(offset) {
    ctx.rotate(-.27);
    for(let i=0;i<48;i++) {
      const a=tau*i/48;
      stroke(sample(r=>[r*cos(a),.33*r*sin(a)+offset(r)],42,202,90),ink,.85);
    }
    for(let i=0;i<25;i++) {
      const r=42+160*(i/24)**1.5;
      const ring=t=>[r*cos(t),.33*r*sin(t)+offset(r)];
      stroke(sample(ring),i===17?orange:ink,i===17?3:1);
      if (i===17) dot(ring(.88),5);
    }
  }
  switch (topic) {
    case 'dunkl':
      surface((x,y)=>{
        const r2=x*x+y*y;
        return 1.2*(1-9*r2)*exp(-5*r2);
      });
      break;
    case 'fundamentals': surface((x,y)=>.68*sin(3*x)*cos(3*y)); break;
    case 'tensoridentities': surface((x,y)=>.48*(x*x-y*y)); break;
    case 'curvature_calculation': surface((x,y)=>.46*(y*y-x*x)); break;
    case 'internship': surface((x,y)=>.96*exp(-3*(x*x+y*y))); break;
    case 'solvable_structures': surface((x,y)=>.55*cos(4*x)*cos(2*y)); break;
    case 'sym': surface((x,y)=>.36*(sin(5*x)+cos(5*y))); break;
    case 'schwar': funnel(r=>140-18*sqrt(r-42)); break;
    case 'fundamental_forms': funnel(r=>100-115*Math.log(r/42)); break;
    case 'FLRW': funnel(r=>105-1.1*(r-42)); break;
    case 'approximation':
      ctx.translate(0,65);
      axes();
      for(let n=1;n<=10;n++) graph(x=>{
        let p=0;
        for(let i=0;i<n;i++) p+=(x*x-p*p)/2;
        return p;
      });
      graph(abs,orange,2.6);
      dot([0,0],5);
      break;
    case 'mean_field_ising':
      axes();
      for (let n=1;n<=10;n++) graph(x=>tanh(.265*n*x));
      graph(x=>x,orange,2.6);
      for (const x of [-.9575,0,.9575]) dot([190*x,-140*x],5);
      break;
    case 'resolvent':
      axes();
      graph(t=>{
        const x=t*3.4-.5;
        return (x+3)*(x+.5)*(x-2)/18;
      },ink,2.4);
      for(const x of [-2.5,0,2.5]) dot([190*x/3.4,0],6);
      break;
    case 'legendre':
      ctx.translate(0,67);
      for (let i=-10;i<=10;i++) {
        const m=i/10;
        const ends=[Math.max(-1,m-.65),Math.min(1,m+.65)];
        stroke(ends.map(x=>[190*x,-170*(2*m*x-m*m)]),ink);
      }
      graph(x=>1.21*x*x,orange,2.8);
      dot([95,-42.5],5);
      break;
    case 'action-angle-transformation': phaseSpace(0); break;
    case 'generatingfunction': phaseSpace(6); break;
    case 'quantization': phaseSpace(-6); break;
    case 'brackets': phaseSpace(2); break;
    case 'killingeq':
      for(let r=30;r<=166;r+=27) {
        const circle=t=>[r*cos(t),r*sin(t)];
        stroke(sample(circle),light);
        const count=Math.round(r/7);
        for(let j=0;j<count;j++) {
          const a=j*tau/count;
          arrow(sample(circle,a,a-.17,8),r===111?orange:ink);
        }
      }
      dot([0,0]);
      break;
    case 'hirota': waves(-.033,5); break;
    case 'soliton': waves(.026,6); break;
    case 'kdv_derivation': waves(-.018,3); break;
    case 'Boussinesq': waves(.032,4); break;
    case 'yavuznutku': waves(-.04,2.6); break;
  }
}
