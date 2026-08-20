const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
const modal = document.querySelector('.project-modal');
const modalTrack = document.querySelector('.project-modal__track');
const modalDots = document.querySelector('.project-modal__dots');
const modalTitle = document.querySelector('#project-modal-title');
const modalKicker = document.querySelector('#project-modal-kicker');
const modalCopy = document.querySelector('#project-modal-copy');
const modalBullets = document.querySelector('#project-modal-bullets');
const modalCta = document.querySelector('#project-modal-cta');
const modalPrev = document.querySelector('[data-modal-prev]');
const modalNext = document.querySelector('[data-modal-next]');
const modalCloseEls = document.querySelectorAll('[data-modal-close]');
const projectCards = document.querySelectorAll('.project-card[data-project]');
const consultationModal = document.querySelector('.consultation-modal');
const consultationOpeners = document.querySelectorAll('[data-open-consultation]');
const consultationCloseEls = document.querySelectorAll('[data-consultation-close]');
const consultationForm = document.querySelector('#consultation-form');
const consultationStatus = document.querySelector('#consultation-form-status');

const projectData = {
  institucional: {
    title: 'Sitio Institucional',
    kicker: 'Institucional',
    copy:
      'Una presencia sólida para marcas que necesitan transmitir confianza, ordenar la información y generar consultas de calidad. Ideal para empresas, estudios, clínicas y organizaciones que quieren verse más profesionales y vender mejor.',
    bullets: ['Arquitectura clara', 'SEO listo para crecer', 'Diseño que transmite confianza'],
    cta: 'Quiero un sitio institucional',
    images: [
      'assets/galería de sitios/Sitio Institucional/perfilbuscador.png',
      'assets/galería de sitios/Sitio Institucional/Landing site institucional.png',
      'assets/galería de sitios/Sitio Institucional/home portal institucional.png',
      'assets/galería de sitios/Sitio Institucional/Buscador.png',
    ],
  },
  tienda: {
    title: 'Tienda Online',
    kicker: 'E-commerce',
    copy:
      'Una tienda pensada para vender 24/7 con catálogo atractivo, navegación simple y una experiencia de compra fluida. Perfecta para marcas que quieren escalar ventas, automatizar procesos y tener control total del negocio.',
    bullets: ['Más conversiones', 'Carrito y checkout ágiles', 'Gestión simple de productos'],
    cta: 'Quiero una tienda online',
    images: [
      'assets/galería de sitios/Tienda Online/home.png',
      'assets/galería de sitios/Tienda Online/galería.png',
      'assets/galería de sitios/Tienda Online/detalle del producto.png',
      'assets/galería de sitios/Tienda Online/carrito de compras.png',
      'assets/galería de sitios/Tienda Online/admin.png',
    ],
  },
  comercial: {
    title: 'Sitio Comercial',
    kicker: 'Ventas y reservas',
    copy:
      'Pensado para negocios que necesitan mostrar servicios, captar leads y cerrar reservas desde el primer vistazo. Es la opción ideal para empresas de servicios, inmobiliarias, restaurantes y marcas con oferta comercial activa.',
    bullets: ['Más consultas', 'Reservas y llamados a la acción', 'Diseño orientado a ventas'],
    cta: 'Quiero un sitio comercial',
    images: [
      'assets/galería de sitios/Sitio Comercial/Site comercial.png',
      'assets/galería de sitios/Sitio Comercial/Site comercial reserva.png',
    ],
  },
  landing: {
    title: 'Landing Page',
    kicker: 'Conversión',
    copy:
      'Una página enfocada en un solo objetivo: convertir tráfico en consultas, leads o ventas con una narrativa directa, visualmente poderosa y pensada para campañas puntuales.',
    bullets: ['Un solo objetivo', 'Copy persuasivo', 'Alta conversión'],
    cta: 'Quiero una landing page',
    images: ['assets/galería de sitios/landing page/Landing page.png'],
  },
};

let currentProjectKey = null;
let currentSlide = 0;
let lastTrigger = null;
let consultationTrigger = null;

function setNavState(open) {
  toggle?.setAttribute('aria-expanded', String(open));
  nav?.classList.toggle('open', open);
}

toggle?.addEventListener('click', () => {
  setNavState(!nav?.classList.contains('open'));
});

nav?.querySelectorAll('a').forEach((a) => {
  a.addEventListener('click', () => setNavState(false));
});

const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    }),
  { threshold: 0.12 },
);

document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

const sections = [...document.querySelectorAll('main section[id], header[id]')];
const links = [...document.querySelectorAll('.main-nav a, .mobile-bottom-nav a')];

const updateActiveSection = () => {
  let current = 'inicio';
  sections.forEach((section) => {
    if (window.scrollY >= section.offsetTop - 120) {
      current = section.id;
    }
  });
  links.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === `#${current}`));
};

window.addEventListener('scroll', updateActiveSection, { passive: true });
updateActiveSection();

function encodeAssetPath(path) {
  return encodeURI(path).replace(/%25/g, '%');
}

function renderProject(projectKey) {
  const project = projectData[projectKey];
  if (!project || !modal || !modalTrack || !modalDots || !modalTitle || !modalKicker || !modalCopy || !modalBullets || !modalCta) {
    return;
  }

  currentProjectKey = projectKey;
  currentSlide = 0;

  modalKicker.textContent = project.kicker;
  modalTitle.textContent = project.title;
  modalCopy.textContent = project.copy;
  modalBullets.innerHTML = project.bullets.map((bullet) => `<li>${bullet}</li>`).join('');
  modalCta.textContent = project.cta;
  modalCta.href = '#contacto';

  modalTrack.innerHTML = project.images
    .map(
      (image, index) => `
        <figure class="project-modal__slide">
          <img src="${encodeAssetPath(image)}" alt="${project.title} ${index + 1}" />
        </figure>
      `,
    )
    .join('');

  modalDots.innerHTML = project.images
    .map(
      (_, index) => `
        <button class="project-modal__dot" type="button" aria-label="Ir a la imagen ${index + 1}" data-modal-dot="${index}"></button>
      `,
    )
    .join('');

  updateCarousel();
}

function updateCarousel() {
  if (!modalTrack || !modalDots || !currentProjectKey) return;
  const project = projectData[currentProjectKey];
  modalTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
  [...modalDots.querySelectorAll('.project-modal__dot')].forEach((dot, index) => {
    dot.classList.toggle('active', index === currentSlide);
  });
  if (modalPrev) modalPrev.disabled = project.images.length <= 1;
  if (modalNext) modalNext.disabled = project.images.length <= 1;
}

function openModal(projectKey, trigger) {
  if (!modal) return;
  lastTrigger = trigger || null;
  renderProject(projectKey);
  modal.hidden = false;
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
}

function closeModal() {
  if (!modal) return;
  modal.hidden = true;
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  currentProjectKey = null;
  currentSlide = 0;
  if (lastTrigger && typeof lastTrigger.focus === 'function') {
    lastTrigger.focus();
  }
}

function openConsultation(trigger) {
  if (!consultationModal) return;
  consultationTrigger = trigger || null;
  consultationModal.hidden = false;
  consultationModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  consultationForm?.querySelector('input, textarea')?.focus();
}

function closeConsultation() {
  if (!consultationModal) return;
  consultationModal.hidden = true;
  consultationModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  if (consultationStatus) consultationStatus.textContent = '';
  if (consultationForm) consultationForm.reset();
  if (consultationTrigger && typeof consultationTrigger.focus === 'function') {
    consultationTrigger.focus();
  }
}

projectCards.forEach((card) => {
  card.addEventListener('click', () => openModal(card.dataset.project, card));
});

modalCloseEls.forEach((el) => el.addEventListener('click', closeModal));
consultationOpeners.forEach((button) => {
  button.addEventListener('click', () => openConsultation(button));
});
consultationCloseEls.forEach((el) => el.addEventListener('click', closeConsultation));

modalPrev?.addEventListener('click', () => {
  if (!currentProjectKey) return;
  const total = projectData[currentProjectKey].images.length;
  currentSlide = (currentSlide - 1 + total) % total;
  updateCarousel();
});

modalNext?.addEventListener('click', () => {
  if (!currentProjectKey) return;
  const total = projectData[currentProjectKey].images.length;
  currentSlide = (currentSlide + 1) % total;
  updateCarousel();
});

modalDots?.addEventListener('click', (event) => {
  const dot = event.target.closest('[data-modal-dot]');
  if (!dot || !currentProjectKey) return;
  currentSlide = Number(dot.dataset.modalDot);
  updateCarousel();
});

modal?.addEventListener('click', (event) => {
  if (event.target === modal) {
    closeModal();
  }
});

consultationModal?.addEventListener('click', (event) => {
  if (event.target === consultationModal) {
    closeConsultation();
  }
});

consultationForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!consultationForm || !consultationStatus) return;

  const submitButton = consultationForm.querySelector('button[type="submit"]');
  const formData = new FormData(consultationForm);
  const payload = {
    name: String(formData.get('name') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    whatsapp: String(formData.get('whatsapp') || '').trim(),
    detail: String(formData.get('detail') || '').trim(),
  };

  if (!payload.name || !payload.email || !payload.detail) {
    consultationStatus.textContent = 'Completá los campos obligatorios para enviar la consulta.';
    return;
  }

  consultationStatus.textContent = 'Enviando consulta...';
  if (submitButton) submitButton.disabled = true;

  try {
    const response = await fetch('/send.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error('No se pudo enviar la consulta.');
    }

    consultationStatus.textContent = 'Consulta enviada. Te vamos a responder por mail.';
    consultationForm.reset();
  } catch (error) {
    consultationStatus.textContent = 'Hubo un problema al enviar. Probá de nuevo en unos segundos.';
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (consultationModal && !consultationModal.hidden) {
      closeConsultation();
      return;
    }
    if (modal && !modal.hidden) {
      closeModal();
    }
    return;
  }

  if (!modal || modal.hidden) {
    return;
  }

  if (event.key === 'ArrowLeft') {
    modalPrev?.click();
  }
  if (event.key === 'ArrowRight') {
    modalNext?.click();
  }
});
