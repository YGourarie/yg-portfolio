// ============================================================
// Navigation — add scrolled class for glass effect
// ============================================================
const nav = document.getElementById('nav');

window.addEventListener('scroll', () => {
  if (nav) nav.classList.toggle('scrolled', window.scrollY > 50);
}, { passive: true });


// ============================================================
// Mobile menu toggle
// ============================================================
const menuBtn = document.getElementById('menuBtn');
const navLinks = document.querySelector('.nav__links');

if (menuBtn && navLinks) {
  menuBtn.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('nav__links--open');
    menuBtn.setAttribute('aria-expanded', isOpen);
  });

  // Close menu when a link is clicked
  navLinks.querySelectorAll('.nav__link').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('nav__links--open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });
}


// ============================================================
// Typewriter effect
// ============================================================
const phrases = [
  'Python developer.',
  'Backend engineer.',
  'System thinker.',
  'Building with AI.',
  'Available for freelance.',
];

const typewriterEl = document.getElementById('typewriter');
let phraseIndex = 0;
let charIndex = 0;
let isDeleting = false;
let isPaused = false;

function typewrite() {
  if (!typewriterEl) return;
  const current = phrases[phraseIndex];

  if (isPaused) {
    isPaused = false;
    setTimeout(typewrite, 1400);
    return;
  }

  if (!isDeleting) {
    typewriterEl.textContent = current.slice(0, charIndex + 1);
    charIndex++;
    if (charIndex === current.length) {
      isPaused = true;
      isDeleting = true;
      setTimeout(typewrite, 100);
      return;
    }
    setTimeout(typewrite, 55 + Math.random() * 45);
  } else {
    typewriterEl.textContent = current.slice(0, charIndex - 1);
    charIndex--;
    if (charIndex === 0) {
      isDeleting = false;
      phraseIndex = (phraseIndex + 1) % phrases.length;
      setTimeout(typewrite, 350);
      return;
    }
    setTimeout(typewrite, 28);
  }
}

if (typewriterEl) setTimeout(typewrite, 950);


// ============================================================
// Scroll reveal — sections
// ============================================================
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));


// ============================================================
// Scroll reveal — staggered skill cards
// ============================================================
const gridObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const items = entry.target.querySelectorAll('.reveal-item');
        items.forEach((item, i) => {
          setTimeout(() => item.classList.add('is-visible'), i * 75);
        });
        gridObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);

document.querySelectorAll('.skills__grid').forEach(el => gridObserver.observe(el));


// ============================================================
// Smooth scroll — reads nav height dynamically for offset
// ============================================================
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', e => {
    const id = link.getAttribute('href');
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const navHeight = nav ? nav.offsetHeight : 80;
    const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 16;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});
