const languageSelect = document.querySelector('#site-language');
const languageStatus = document.querySelector('#language-status');
let googleTranslateApiPromise;
let languageStatusTimer;
let googleTranslateWidgetReady = false;

const pageLanguages = {
  pt: 'pt-BR',
  en: 'en',
  fr: 'fr',
  es: 'es',
  'zh-CN': 'zh-CN',
  de: 'de',
};

function isSupportedLanguage(language) {
  return Object.prototype.hasOwnProperty.call(pageLanguages, language);
}

function showLanguageStatus(message, state = 'info', duration = 6000) {
  if (!languageStatus) {
    return;
  }

  window.clearTimeout(languageStatusTimer);
  languageStatus.textContent = message;
  languageStatus.dataset.state = state;

  if (duration > 0) {
    languageStatusTimer = window.setTimeout(() => {
      languageStatus.textContent = '';
      delete languageStatus.dataset.state;
    }, duration);
  }
}

function loadGoogleTranslate() {
  if (window.google?.translate?.TranslateElement) {
    return Promise.resolve();
  }

  if (googleTranslateApiPromise) {
    return googleTranslateApiPromise;
  }

  googleTranslateApiPromise = new Promise((resolve, reject) => {
    let settled = false;
    const script = document.createElement('script');
    const timeout = window.setTimeout(() => {
      fail(new Error('Tempo limite ao carregar o Google Tradutor.'));
    }, 10000);

    function fail(error) {
      if (settled) {
        return;
      }

      settled = true;
      window.clearTimeout(timeout);
      script.remove();
      googleTranslateApiPromise = undefined;
      reject(error);
    }

    window.googleTranslateElementInit = () => {
      if (settled) {
        return;
      }

      try {
        new window.google.translate.TranslateElement({
          pageLanguage: 'pt',
          includedLanguages: 'en,fr,es,zh-CN,de',
          autoDisplay: false,
        }, 'google_translate_element');
        settled = true;
        window.clearTimeout(timeout);
        resolve();
      } catch (error) {
        fail(error);
      }
    };

    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    script.onerror = () => fail(new Error('Não foi possível acessar o Google Tradutor.'));
    document.head.append(script);
  });

  return googleTranslateApiPromise;
}

function getGoogleLanguageSelect(language) {
  const host = document.querySelector('#google_translate_element');

  if (!host) {
    return Promise.reject(new Error('O controle de tradução não está disponível.'));
  }

  const isReady = (select) => (
    select
    && [...select.options].some((option) => option.value === language)
  );
  const existingSelect = host.querySelector('select.goog-te-combo');

  if (isReady(existingSelect)) {
    return Promise.resolve(existingSelect);
  }

  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(() => {
      const select = host.querySelector('select.goog-te-combo');

      if (isReady(select)) {
        window.clearTimeout(timeout);
        observer.disconnect();
        resolve(select);
      }
    });
    const timeout = window.setTimeout(() => {
      observer.disconnect();
      reject(new Error('O seletor de idiomas do Google Tradutor não foi carregado.'));
    }, 5000);

    observer.observe(host, { childList: true, subtree: true });
  });
}

function waitForGoogleTranslation(language) {
  const isTranslationApplied = () => (
    (document.documentElement.classList.contains('translated-ltr')
      || document.documentElement.classList.contains('translated-rtl'))
    && document.cookie.split('; ').some((cookie) => cookie === `googtrans=/pt/${language}`)
  );

  if (isTranslationApplied()) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(checkTranslation);
    const interval = window.setInterval(checkTranslation, 100);
    const timeout = window.setTimeout(() => {
      finish(new Error('O Google Tradutor não confirmou a tradução.'));
    }, 10000);

    function finish(error) {
      observer.disconnect();
      window.clearInterval(interval);
      window.clearTimeout(timeout);

      if (error) {
        reject(error);
      } else {
        resolve();
      }
    }

    function checkTranslation() {
      if (isTranslationApplied()) {
        finish();
      }
    }

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    checkTranslation();
  });
}

async function translatePage(language) {
  if (!isSupportedLanguage(language)) {
    return;
  }

  if (language === 'pt') {
    document.documentElement.lang = pageLanguages[language];

    try {
      localStorage.setItem('site-language', language);
    } catch (error) {
      console.warn('Não foi possível salvar a preferência de idioma.', error);
    }

    const translated = document.documentElement.classList.contains('translated-ltr')
      || document.documentElement.classList.contains('translated-rtl')
      || document.cookie.split('; ').some((cookie) => cookie.startsWith('googtrans='));

    if (translated) {
      document.cookie = 'googtrans=; Max-Age=0; path=/';
      window.location.reload();
      return;
    }

    showLanguageStatus('A página já está em português.');
    return;
  }

  showLanguageStatus('Conectando ao Google Tradutor…', 'info', 0);

  try {
    await loadGoogleTranslate();
    const googleLanguageSelect = await getGoogleLanguageSelect(language);
    if (!googleTranslateWidgetReady) {
      // Google creates its language select before attaching the change handler.
      await new Promise((resolve) => window.setTimeout(resolve, 500));
      googleTranslateWidgetReady = true;
    }

    googleLanguageSelect.value = language;
    googleLanguageSelect.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForGoogleTranslation(language);
    document.documentElement.lang = pageLanguages[language];
    try {
      localStorage.setItem('site-language', language);
    } catch (error) {
      console.warn('Não foi possível salvar a preferência de idioma.', error);
    }
    showLanguageStatus(
      'Tradução solicitada ao Google Tradutor.',
    );
  } catch (error) {
    console.error('Não foi possível traduzir a página.', error);
    showLanguageStatus(
      'Não foi possível carregar a tradução. Verifique sua conexão e tente novamente.',
      'error',
      0,
    );
  }
}

if (languageSelect) {
  languageSelect.addEventListener('change', () => {
    translatePage(languageSelect.value);
  });

  try {
    const savedLanguage = localStorage.getItem('site-language');

    if (savedLanguage && isSupportedLanguage(savedLanguage)) {
      languageSelect.value = savedLanguage;

      if (savedLanguage !== 'pt') {
        translatePage(savedLanguage);
      }
    }
  } catch (error) {
    console.warn('Não foi possível restaurar o idioma salvo.', error);
  }
}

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
