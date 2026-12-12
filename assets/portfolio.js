const canvas = document.querySelector('.diagram canvas');
if (canvas) {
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
