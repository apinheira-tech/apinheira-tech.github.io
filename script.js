const yearElement = document.querySelector('#current-year');

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

const revealElements = document.querySelectorAll('.reveal');

const hoverMenuCloseTimers = new WeakMap();
const hoverMenus = document.querySelectorAll('.community-menu, .articles-menu, .home-articles-menu');

if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  hoverMenus.forEach((menu) => {
    menu.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') {
        return;
      }

      window.clearTimeout(hoverMenuCloseTimers.get(menu));
      menu.open = true;
    });

    menu.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'touch') {
        return;
      }

      const closeTimer = window.setTimeout(() => {
        menu.open = false;
      }, 180);

      hoverMenuCloseTimers.set(menu, closeTimer);
    });
  });
}

document.querySelectorAll('.community-preview[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => {
    link.closest('.community-menu')?.removeAttribute('open');
  });
});

if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js-enabled');

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('active'));
}

async function renderArchitectureDiagrams() {
  const diagrams = document.querySelectorAll('.mermaid');

  if (!diagrams.length) {
    return;
  }

  const { default: mermaid } = await import(
    'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs'
  );

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: {
      darkMode: true,
      background: '#0E121B',
      primaryColor: '#171426',
      primaryTextColor: '#F3F4F6',
      primaryBorderColor: '#10B981',
      lineColor: '#38BDF8',
      secondaryColor: '#1E293B',
      tertiaryColor: '#07090E',
      edgeLabelBackground: '#0E121B',
      fontFamily: 'Inter, sans-serif',
    },
    flowchart: {
      curve: 'basis',
      htmlLabels: false,
      useMaxWidth: true,
    },
  });

  await mermaid.run({ nodes: diagrams });
}

renderArchitectureDiagrams().catch((error) => {
  console.error('Não foi possível carregar os diagramas Mermaid.', error);
});
