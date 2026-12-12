// Mathematical illustrations. All coordinates below are in a 500-unit view.
document.querySelectorAll('canvas[data-topic="sphere"]').forEach(illustrate);

function illustrate(canvas) {
  const ctx = canvas.getContext('2d');
  const {cos, sin, PI, hypot} = Math;
  const tau = PI*2;
  const ink = '#183c59', orange = '#cb501d', light = '#96aaba', paper = '#faf9f5';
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

  // On the sphere the squared norm of X³−Y³ is proportional to ∏(1 − q·root).
  // Integrate its negative log gradient once. Only the projection changes on drag.
  function liouvilleSphere() {
    const R = 204;
    const angles = [0,tau/3,2*tau/3];
    const roots = angles.map(a => [cos(a),sin(a),0]);
    const sphere = (a,b) => [cos(a)*sin(b),sin(a)*sin(b),cos(b)];
    const skeleton = angles.map(a => sample(t => sphere(a+PI,t),0,PI,200));
    const grid = [];
    for (let i=0;i<36;i++) grid.push(sample(t=>sphere(tau*i/36,t),0,PI,96));
    for (let i=1;i<18;i++) grid.push(sample(t=>sphere(t,PI*i/18),0,tau,192));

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
    const paths = [];
    for (let row=1;row<=12;row++) {
      const b=row*PI/13;
      const count=3*Math.round(9*sin(b));
      for (let j=0;j<count;j++) {
        const a=tau*(j+.5)/count;
        if (cos(3*a)<-.965) continue;
        let q=sphere(a,b);
        const path=[q];
        for (let k=0;k<12;k++) {
          if (roots.some(([x,y])=>q[0]*x+q[1]*y>.998)) break;
          const v=flow(q);
          const next=q.map((c,i)=>c+.010*v[i]);
          const length=hypot(...next);
          q=next.map(c=>c/length);
          path.push(q);
        }
        if (path.length>6) paths.push(path);
      }
    }

    const rim = sample(t=>[R*cos(t),R*sin(t)],0,tau,360);
    const shade = ctx.createRadialGradient(-R*.25,-R*.4,0,0,0,R);
    shade.addColorStop(0,'#fffefa');
    shade.addColorStop(.78,'#eff2f0');
    shade.addColorStop(1,'#d9e2e6');

    let skeletonHitPath;
    function draw(project) {
      ctx.clearRect(-250,-250,500,500);
      stroke(rim,ink,1.6,shade);
      function arc(points, front, color, width) {
        ctx.beginPath();
        let connected = false;
        for (const [x,y,z] of points) {
          if ((z>=0) !== front) connected = false;
          else {
            if (connected) ctx.lineTo(x,y);
            else ctx.moveTo(x,y);
            connected = true;
          }
        }
        ctx.strokeStyle=color;
        ctx.lineWidth=width;
        ctx.stroke();
      }
      for (const line of grid) arc(line.map(project),true,'#92a8b7',.75);
      for (const path of paths) {
        const depth=project(path[0])[2];
        if (depth <= .14) continue;
        ctx.globalAlpha=Math.min(1,(depth-.14)/.15);
        arrow(path.map(project),ink,5.5);
      }
      ctx.globalAlpha=1;

      // Paint the far side first, including its markers, so near ones stay visible.
      const curves = skeleton.map(line=>line.map(project));
      if (canvas.hasAttribute('data-interactive')) {
        skeletonHitPath = new Path2D();
        for (const [[x,y], ...points] of curves) {
          skeletonHitPath.moveTo(x,y);
          for (const [px,py] of points) skeletonHitPath.lineTo(px,py);
        }
      }
      for (const front of [false,true]) {
        const color = front ? orange : '#d58e6b';
        ctx.setLineDash(front ? [] : [5,6]);
        for (const curve of curves) {
          arc(curve,front,paper,6);
          arc(curve,front,color,front?3.8:2.5);
          const saddle=curve[(curve.length-1)/2];
          if ((saddle[2]>=0)===front) {
            dot(saddle,6.5,color);
            dot(saddle,2.7,paper);
          }
        }
        for (const z of [-1,1]) {
          const p = project([0,0,z]);
          if ((p[2]>=0)!==front) continue;
          dot(p,8,paper);
          dot(p,6,color);
        }
        for (const root of roots) {
          const p=project(root);
          if ((p[2]>=0)!==front) continue;
          dot(p,8,paper);
          dot(p,6,front?ink:light);
          dot(p,4,paper);
        }
      }
    }

    // The camera axes are the screen's right, down and toward-viewer directions.
    // Turning in screen space keeps drags intuitive even after crossing a pole.
    let axes;
    function turn(i,j,angle) {
      const c=cos(angle), s=sin(angle);
      const a=axes[i], b=axes[j];
      axes[i]=a.map((v,k)=>c*v+s*b[k]);
      axes[j]=b.map((v,k)=>c*v-s*a[k]);
    }
    function reset() {
      const c=cos(.23), s=sin(.23);
      axes=[[s,c,0],[.8*c,-.8*s,-.6],[.6*c,-.6*s,.8]];
      turn(0,1,.31);
    }
    function project([x,y,z]) {
      const [u,v,w]=axes;
      return [
        R*(u[0]*x+u[1]*y+u[2]*z),
        R*(v[0]*x+v[1]*y+v[2]*z),
        w[0]*x+w[1]*y+w[2]*z
      ];
    }
    let frame;
    function redraw() {
      if (frame) return;
      frame=requestAnimationFrame(()=>{
        frame=null;
        draw(project);
      });
    }
    reset();
    draw(project);
    if (!canvas.hasAttribute('data-interactive')) return;

    function overSkeleton(event) {
      const bounds = canvas.getBoundingClientRect();
      const scale = canvas.width / bounds.width;
      ctx.save();
      ctx.lineWidth = 14 * scale / 3;
      const hit = ctx.isPointInStroke(skeletonHitPath,
        (event.clientX - bounds.left) * scale, (event.clientY - bounds.top) * scale);
      ctx.restore();
      return hit;
    }

    let drag;
    canvas.addEventListener('pointerdown',event=>{
      if (drag || event.button!==0 || !event.isPrimary) return;
      canvas.setPointerCapture(event.pointerId);
      drag={id:event.pointerId, x:event.clientX, y:event.clientY, scale:PI/canvas.clientWidth, onSkeleton:overSkeleton(event)};
    });
    canvas.addEventListener('pointermove',event=>{
      if (!drag) {
        canvas.style.cursor = overSkeleton(event) ? 'pointer' : '';
        return;
      }
      if (drag.id!==event.pointerId) return;
      if (!drag.moved && hypot(event.clientX-drag.x,event.clientY-drag.y)<5) return;
      drag.moved=true;
      canvas.style.cursor='';
      turn(0,2,(event.clientX-drag.x)*drag.scale);
      turn(1,2,(event.clientY-drag.y)*drag.scale);
      drag.x=event.clientX;
      drag.y=event.clientY;
      redraw();
    });
    canvas.addEventListener('pointerup',event=>{
      if (drag?.id===event.pointerId && !drag.moved && drag.onSkeleton &&
          hypot(event.clientX-drag.x,event.clientY-drag.y)<5 && overSkeleton(event)) {
        window.location.assign(canvas.dataset.skeletaUrl);
      }
    });
    canvas.addEventListener('lostpointercapture',()=>{ drag=null; });

    function control(direction) {
      const step=PI/12;
      switch (direction) {
        case 'left': turn(0,2,-step); break;
        case 'right': turn(0,2,step); break;
        case 'up': turn(1,2,-step); break;
        case 'down': turn(1,2,step); break;
        case 'reset': reset(); break;
      }
      redraw();
    }
    for (const button of canvas.closest('figure').querySelectorAll('[data-turn]')) {
      button.addEventListener('click',()=>control(button.dataset.turn));
    }
    const keys = {ArrowLeft:'left', ArrowRight:'right', ArrowUp:'up', ArrowDown:'down', Home:'reset'};
    canvas.addEventListener('keydown',event=>{
      if (!keys[event.key] || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      control(keys[event.key]);
    });
  }

  liouvilleSphere();
}
