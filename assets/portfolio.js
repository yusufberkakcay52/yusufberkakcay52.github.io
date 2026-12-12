const canvas = document.querySelector('.diagram canvas');
if (canvas) {
  drawTorus(canvas);
  const links = [...document.querySelectorAll('nav a')];
  const headings = links.map(link => document.querySelector(link.hash));
  function markSection() {
    const bottom = window.scrollY + window.innerHeight >= document.body.scrollHeight - 2;
    const index = bottom ? links.length - 1 :
      Math.max(0, headings.findLastIndex(heading => heading.getBoundingClientRect().top <= 160));
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  markSection();
  window.addEventListener('scroll', markSection, {passive: true});
  window.addEventListener('resize', markSection);

  const email = [...document.querySelectorAll('.bio p')].find(p => p.textContent.startsWith('E-Mail'));
  if (email) {
    const mail = document.createElement('a');
    mail.href = 'mailto:' + email.textContent.trim().split(' ').pop();
    mail.textContent = email.textContent;
    email.className = 'contact';
    email.replaceChildren(mail);
  }
  const cv = document.querySelector('.bio a[href$=".pdf"]');
  if (cv) cv.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 2v11m-5-5 5 5 5-5M3 13v4h14v-4"/></svg>');
}

// Orthographic projection of a torus, painted back to front.
function drawTorus(canvas) {
  const ctx = canvas.getContext('2d');
  const {sin, cos, PI} = Math;
  ctx.scale(3, 3);
  ctx.translate(250, 250);
  ctx.rotate(-0.48);
  const paper = getComputedStyle(document.body).backgroundColor;
  const accent = '#d45d25';
  function line(points, color, width, fill = false) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = paper;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function point(u, v, r = 68) {
    const radius = 137 + r*cos(v);
    const y = radius*sin(u), z = r*sin(v);
    return [radius*cos(u), y*cos(1)-z*sin(1), y*sin(1)+z*cos(1)];
  }
  function dot([x,y],r) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,2*PI);
    ctx.fillStyle = accent;
    ctx.fill();
  }
  ctx.setLineDash([4,5]);
  line([[0,-235],[0,235]], '#63788b', 1);
  line([[-235,0],[235,0]], '#63788b', 1);
  ctx.setLineDash([]);
  const orbit = Array.from({length: 361}, (_,i) => {
    const t = i*PI/180;
    return [215*cos(t)*.58-92*sin(t)*.815,215*cos(t)*.815+92*sin(t)*.58];
  });
  line(orbit, accent, 1.6);
  dot(orbit[196],5);
  const faces = [];
  const du = 2*PI/96, dv = 2*PI/44;
  for (let i=0; i<96; i++) {
    for (let j=0; j<44; j++) {
      const u = i*du, v = j*dv;
      faces.push({
        depth: point(u+du/2,v+dv/2)[2],
        vertices: [point(u,v), point(u+du,v), point(u+du,v+dv), point(u,v+dv)]
      });
    }
  }
  faces.sort((a,b) => a.depth-b.depth);
  for (const face of faces) line(face.vertices, '#1b3e5b', .82, true);
  line(orbit.slice(0,181), accent, 1.8);
  dot(orbit[58],5);
  dot([0,-226],3);
}
