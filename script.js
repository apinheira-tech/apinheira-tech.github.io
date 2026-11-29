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

const quoteForm = document.querySelector('#quote-form');
const quoteStatus = document.querySelector('#quote-status');
const quoteSubmit = document.querySelector('#quote-submit');
const quoteModeNote = document.querySelector('#quote-mode-note');
const quoteOtherField = document.querySelector('#quote-other-field');
const quoteOtherScope = document.querySelector('#quote-other-scope');
const quoteStartedAt = { value: 0 };
const quoteCooldownKey = 'quote-request-last-success';
const quoteCooldownDuration = 60 * 1000;
const quoteServiceTypes = new Set([
  'backend',
  'integration',
  'data-processing',
  'architecture',
  'other',
]);
const quoteNamePattern = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,'’&()\/-]*$/u;
const quoteEmailPattern = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const quoteSummaryPattern = /^[\p{L}\p{M}\p{N}\p{P}\p{S}\s]*$/u;
const quoteControlCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;

// Configure only with the HTTPS same-origin Spring API endpoint; never put credentials here.
const quoteApiEndpoint = null;
let quoteCooldownTimer;
let quoteLastSuccess = 0;

function setQuoteStatus(message, state = 'info') {
  if (!quoteStatus) {
    return;
  }

  quoteStatus.textContent = message;
  quoteStatus.dataset.state = state;
}

function setQuoteFieldError(field, message) {
  const errorElement = document.querySelector(`#${field.id}-error`);

  field.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (errorElement) {
    errorElement.textContent = message;
  }
}

function validateQuoteForm() {
  const name = quoteForm.elements.namedItem('name');
  const email = quoteForm.elements.namedItem('email');
  const serviceType = quoteForm.elements.namedItem('serviceType');
  const otherScope = quoteForm.elements.namedItem('otherScope');
  const summary = quoteForm.elements.namedItem('summary');
  let valid = true;

  const normalizedName = name.value.trim();
  const normalizedEmail = email.value.trim();
  const normalizedOtherScope = otherScope.value.trim();
  const normalizedSummary = summary.value.trim();

  const fields = [
    [name, normalizedName.length > 0 && normalizedName.length <= 100 && quoteNamePattern.test(normalizedName),
      'Informe um nome ou empresa válido (até 100 caracteres).'],
    [email, normalizedEmail.length <= 150 && quoteEmailPattern.test(normalizedEmail),
      'Informe um e-mail válido com até 150 caracteres.'],
    [serviceType, quoteServiceTypes.has(serviceType.value),
      'Selecione um tipo de serviço da lista.'],
    ...(serviceType.value === 'other'
      ? [[otherScope, normalizedOtherScope.length > 0 && normalizedOtherScope.length <= 150
        && quoteSummaryPattern.test(normalizedOtherScope) && !quoteControlCharacters.test(normalizedOtherScope),
      'Descreva o outro escopo (até 150 caracteres).']]
      : []),
    [summary, normalizedSummary.length > 0 && normalizedSummary.length <= 1000
      && quoteSummaryPattern.test(normalizedSummary) && !quoteControlCharacters.test(normalizedSummary),
    'Escreva um resumo válido com até 1.000 caracteres.'],
  ];

  fields.forEach(([field, isValid, message]) => {
    setQuoteFieldError(field, isValid ? '' : message);
    valid = valid && isValid;
  });

  if (!valid) {
    fields.find(([, isValid]) => !isValid)?.[0].focus();
    setQuoteStatus('Revise os campos destacados antes de continuar.', 'error');
    return null;
  }

  return {
    name: normalizedName,
    email: normalizedEmail,
    serviceType: serviceType.value,
    ...(serviceType.value === 'other' ? { otherScope: normalizedOtherScope } : {}),
    // Keep user text as untrusted plain data; JSON is transport, not an XSS/AI-injection defense.
    summary: normalizedSummary,
  };
}

function getQuoteCooldownRemaining() {
  let lastSuccess = quoteLastSuccess;

  try {
    lastSuccess = Number(sessionStorage.getItem(quoteCooldownKey)) || lastSuccess;
  } catch (error) {
    console.warn('Não foi possível consultar o limite local de envios.', error);
  }

  return Math.max(0, quoteCooldownDuration - (Date.now() - lastSuccess));
}

function startQuoteCooldown() {
  quoteLastSuccess = Date.now();

  try {
    sessionStorage.setItem(quoteCooldownKey, String(quoteLastSuccess));
  } catch (error) {
    console.warn('Não foi possível salvar o limite local de envios.', error);
  }

  window.clearInterval(quoteCooldownTimer);

  const updateCooldown = () => {
    const remainingSeconds = Math.ceil(getQuoteCooldownRemaining() / 1000);

    if (remainingSeconds <= 0) {
      window.clearInterval(quoteCooldownTimer);
      quoteSubmit.disabled = false;
      quoteSubmit.querySelector('.quote-submit__label').textContent = 'Solicitar Orçamento';
      setQuoteStatus('Você já pode enviar uma nova solicitação.');
      return;
    }

    quoteSubmit.disabled = true;
    quoteSubmit.querySelector('.quote-submit__label').textContent = `Aguarde ${remainingSeconds}s`;
    setQuoteStatus(`Nova solicitação disponível em ${remainingSeconds} segundos.`);
  };

  updateCooldown();
  quoteCooldownTimer = window.setInterval(updateCooldown, 1000);
}

async function submitQuoteRequest(payload) {
  const endpoint = new URL(quoteApiEndpoint, window.location.href);

  if (endpoint.protocol !== 'https:' || endpoint.origin !== window.location.origin) {
    throw new Error('O endpoint precisa usar HTTPS e a mesma origem do site.');
  }

  const headers = { 'Content-Type': 'application/json' };
  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content;

  if (csrfToken) {
    headers['X-CSRF-TOKEN'] = csrfToken;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);

  try {
    // The API must use prepared statements/parameterized queries; never concatenate these values into SQL.
    const response = await fetch(endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error('A solicitação não foi aceita pelo serviço.');
    }
  } finally {
    window.clearTimeout(timeout);
  }
}

if (quoteForm && quoteSubmit) {
  quoteSubmit.disabled = false;

  quoteForm.elements.namedItem('serviceType').addEventListener('change', (event) => {
    const showOtherScope = event.target.value === 'other';
    quoteOtherField.hidden = !showOtherScope;
    quoteOtherScope.disabled = !showOtherScope;
    quoteOtherScope.required = showOtherScope;

    if (!showOtherScope) {
      quoteOtherScope.value = '';
      setQuoteFieldError(quoteOtherScope, '');
    }
  });

  if (quoteApiEndpoint) {
    quoteModeNote.hidden = true;
  }

  quoteForm.addEventListener('focusin', () => {
    if (!quoteStartedAt.value) {
      quoteStartedAt.value = Date.now();
    }
  }, { once: true });

  quoteForm.addEventListener('input', (event) => {
    if (event.target.matches('input:not([type="hidden"]), select, textarea')) {
      if (!quoteStartedAt.value) {
        quoteStartedAt.value = Date.now();
      }

      setQuoteFieldError(event.target, '');
    }
  });

  quoteForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const payload = validateQuoteForm();
    if (!payload) {
      return;
    }

    const honeypot = quoteForm.elements.namedItem('website');
    if (honeypot.value) {
      setQuoteStatus('Não foi possível processar a solicitação.', 'error');
      return;
    }

    if (!quoteStartedAt.value) {
      quoteStartedAt.value = Date.now();
    }

    if (!quoteStartedAt.value || Date.now() - quoteStartedAt.value < 3000) {
      setQuoteStatus('Aguarde alguns segundos antes de enviar o formulário.', 'error');
      return;
    }

    if (getQuoteCooldownRemaining() > 0) {
      startQuoteCooldown();
      return;
    }

    if (!quoteApiEndpoint) {
      setQuoteStatus('Dados validados; nenhum dado foi enviado. Integração pendente. Entre em contato diretamente.');
      return;
    }

    quoteSubmit.disabled = true;
    quoteSubmit.setAttribute('aria-busy', 'true');
    quoteSubmit.classList.add('is-loading');
    quoteSubmit.querySelector('.quote-submit__label').textContent = 'Enviando…';
    setQuoteStatus('Enviando sua solicitação…');

    try {
      await submitQuoteRequest(payload);
      quoteForm.reset();
      quoteStartedAt.value = 0;
      quoteForm.querySelectorAll('[aria-invalid]').forEach((field) => {
        field.removeAttribute('aria-invalid');
      });
      startQuoteCooldown();
      setQuoteStatus('Solicitação enviada. Obrigada pelo contato.');
    } catch (error) {
      console.error('Não foi possível concluir o envio da solicitação de orçamento.', error);
      setQuoteStatus('Não foi possível enviar agora. Tente novamente mais tarde.', 'error');
      quoteSubmit.disabled = false;
    } finally {
      quoteSubmit.removeAttribute('aria-busy');
      quoteSubmit.classList.remove('is-loading');
      if (!quoteSubmit.disabled) {
        quoteSubmit.querySelector('.quote-submit__label').textContent = 'Solicitar Orçamento';
      }
    }
  });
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
