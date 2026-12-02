const languageSelect = document.querySelector('#site-language');
const languageStatus = document.querySelector('#language-status');
const siteHeader = document.querySelector('.site-header');
let googleTranslateApiPromise;
let languageStatusTimer;
let googleTranslateWidgetReady = false;

const updateSiteHeaderHeight = () => {
  if (siteHeader) {
    const height = Math.ceil(siteHeader.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--site-header-height', `${height}px`);
  }
};

if (siteHeader) {
  updateSiteHeaderHeight();

  if ('ResizeObserver' in window) {
    new ResizeObserver(updateSiteHeaderHeight).observe(siteHeader);
  } else {
    window.addEventListener('resize', updateSiteHeaderHeight, { passive: true });
  }
}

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
const quoteDiscoverySource = document.querySelector('#quote-discovery-source');
const quoteDiscoverySourceDetailsField = document.querySelector('#quote-discovery-source-details-field');
const quoteDiscoverySourceDetails = document.querySelector('#quote-discovery-source-details');
const quoteIndustry = document.querySelector('#quote-industry');
const quoteIndustryDetailsField = document.querySelector('#quote-industry-details-field');
const quoteIndustryDetails = document.querySelector('#quote-industry-details');
const quoteClientType = document.querySelector('#quote-client-type');
const quoteOrganizationField = document.querySelector('#quote-organization-field');
const quoteOrganizationName = document.querySelector('#quote-organization-name');
const quoteOrganizationTypeField = document.querySelector('#quote-organization-type-field');
const quoteOrganizationType = document.querySelector('#quote-organization-type');
const quoteOrganizationSizeField = document.querySelector('#quote-organization-size-field');
const quoteOrganizationSize = document.querySelector('#quote-organization-size');
const quoteOrganizationHint = document.querySelector('#quote-organization-hint');
const quoteContactRoleField = document.querySelector('#quote-contact-role-field');
const quoteContactRole = document.querySelector('#quote-contact-role');
const quoteContactRoleLabel = document.querySelector('#quote-contact-role-label');
const quoteProfileStep = document.querySelector('#quote-step-profile');
const quoteRequestStep = document.querySelector('#quote-step-request');
const quoteNext = document.querySelector('#quote-next');
const quoteBack = document.querySelector('#quote-back');
const quoteStartedAt = { value: 0 };
const quoteCooldownKey = 'quote-request-last-success';
const quoteCooldownDuration = 60 * 1000;
const quoteOrganizationTypes = new Set([
  'mei',
  'sole-proprietorship',
  'ltda',
  'sa',
  'other',
]);
const quoteOrganizationSizes = new Set([
  'microentrepreneur',
  'microenterprise',
  'small-business',
  'medium-business',
  'large-business',
  'unknown',
]);
const quoteClientTypes = new Set(['individual', 'business']);
const quoteIndustries = new Set([
  'technology',
  'financial-services',
  'retail',
  'healthcare',
  'education',
  'other',
]);
const quoteDiscoverySources = new Set([
  'search-engine',
  'linkedin',
  'instagram',
  'referral',
  'event-community',
  'other',
]);
const quoteProjectTimelines = new Set([
  'immediate',
  'within-1-month',
  '1-3-months',
  '3-6-months',
  'exploring',
]);
const quoteInvestmentRanges = new Set([
  'under-10000',
  '10000-30000',
  '30000-60000',
  'over-60000',
]);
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

// Configure only public HTTPS API URLs here; never put credentials in the static site.
const quoteLeadApiEndpoint = null;
const quoteApiEndpoint = null;
const quoteApiConfigured = Boolean(quoteLeadApiEndpoint && quoteApiEndpoint);
let quoteCurrentStep = 'profile';
let quoteLeadId = null;
let quoteLeadProfileSnapshot = null;
let quoteLeadIdempotencyKey = null;
let quoteLeadUpdateIdempotencyKey = null;
let quoteRequestIdempotencyKey = null;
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

function validateQuoteProfile() {
  const contactName = quoteForm.elements.namedItem('contactName');
  const email = quoteForm.elements.namedItem('email');
  const phone = quoteForm.elements.namedItem('phone');
  const industryDetailsValue = quoteIndustryDetails.value.trim();
  const discoverySourceDetailsValue = quoteDiscoverySourceDetails.value.trim();
  const projectTimeline = quoteForm.elements.namedItem('projectTimeline');
  const investmentRange = quoteForm.elements.namedItem('investmentRange');
  const organizationName = quoteOrganizationName.value.trim();
  const normalizedContactName = contactName.value.trim();
  const normalizedEmail = email.value.trim();
  const normalizedPhone = phone.value.trim();
  const phoneDigits = normalizedPhone.replace(/\D/g, '');
  let valid = true;

  const fields = [
    [quoteClientType, quoteClientTypes.has(quoteClientType.value),
      'Selecione pessoa física ou pessoa jurídica.'],
    [contactName, normalizedContactName.length > 0 && normalizedContactName.length <= 100
      && quoteNamePattern.test(normalizedContactName),
    'Informe o nome completo da pessoa responsável (até 100 caracteres).'],
    [email, normalizedEmail.length <= 150 && quoteEmailPattern.test(normalizedEmail),
      'Informe um e-mail válido com até 150 caracteres.'],
    [phone, phoneDigits.length >= 10 && phoneDigits.length <= 15
      && /^\+?[\d\s().-]+$/u.test(normalizedPhone),
    'Informe um telefone com DDD e entre 10 e 15 dígitos.'],
    [projectTimeline, quoteProjectTimelines.has(projectTimeline.value),
      'Selecione uma previsão para o início do projeto.'],
    [quoteIndustry, !quoteIndustry.value || quoteIndustries.has(quoteIndustry.value),
      'Selecione uma área de atuação válida.'],
    ...(quoteIndustry.value === 'other'
      ? [[quoteIndustryDetails, industryDetailsValue.length > 0
        && industryDetailsValue.length <= 150
        && quoteSummaryPattern.test(industryDetailsValue)
        && !quoteControlCharacters.test(industryDetailsValue),
      'Informe sua área de atuação em até 150 caracteres.']]
      : []),
    [quoteDiscoverySource, !quoteDiscoverySource.value || quoteDiscoverySources.has(quoteDiscoverySource.value),
      'Selecione uma opção válida para informar como nos encontrou.'],
    ...(quoteDiscoverySource.value === 'other'
      ? [[quoteDiscoverySourceDetails, discoverySourceDetailsValue.length > 0
        && discoverySourceDetailsValue.length <= 150
        && quoteSummaryPattern.test(discoverySourceDetailsValue)
        && !quoteControlCharacters.test(discoverySourceDetailsValue),
      'Descreva como nos encontrou em até 150 caracteres.']]
      : []),
    [investmentRange, !investmentRange.value || quoteInvestmentRanges.has(investmentRange.value),
      'Selecione uma faixa de investimento válida.'],
    ...(quoteClientType.value === 'business'
      ? [[quoteOrganizationName, organizationName.length > 0 && organizationName.length <= 120
        && quoteNamePattern.test(organizationName),
      'Informe o nome da empresa (até 120 caracteres).'],
      [quoteOrganizationType, quoteOrganizationTypes.has(quoteOrganizationType.value),
        'Selecione o tipo de pessoa jurídica.'],
      [quoteOrganizationSize, quoteOrganizationSizes.has(quoteOrganizationSize.value),
        'Selecione o porte da empresa.'],
      ...(quoteContactRole.value.trim()
        ? [[quoteContactRole, quoteContactRole.value.trim().length <= 100
          && quoteNamePattern.test(quoteContactRole.value.trim()),
        'Informe uma área ou função válida (até 100 caracteres).']]
        : [])]
      : []),
  ];

  fields.forEach(([field, isValid, message]) => {
    setQuoteFieldError(field, isValid ? '' : message);
    valid = valid && isValid;
  });

  if (!valid) {
    fields.find(([, isValid]) => !isValid)?.[0].focus();
    setQuoteStatus('Revise os campos destacados nesta etapa.', 'error');
    return null;
  }

  return {
    clientType: quoteClientType.value,
    ...(quoteClientType.value === 'business' ? { organizationName } : {}),
    ...(quoteClientType.value === 'business'
      ? {
        organizationType: quoteOrganizationType.value,
        organizationSize: quoteOrganizationSize.value,
        ...(quoteContactRole.value.trim() ? { contactRole: quoteContactRole.value.trim() } : {}),
      }
      : {}),
    contactName: normalizedContactName,
    email: normalizedEmail,
    phone: normalizedPhone,
    ...(quoteIndustry.value ? { industry: quoteIndustry.value } : {}),
    ...(quoteIndustry.value === 'other' ? { industryDetails: industryDetailsValue } : {}),
    ...(quoteDiscoverySource.value ? { discoverySource: quoteDiscoverySource.value } : {}),
    ...(quoteDiscoverySource.value === 'other'
      ? { discoverySourceDetails: discoverySourceDetailsValue }
      : {}),
    projectTimeline: projectTimeline.value,
    ...(investmentRange.value ? { investmentRange: investmentRange.value } : {}),
    followUpConsent: quoteForm.elements.namedItem('followUpConsent').checked,
  };
}

function validateQuoteRequest() {
  const serviceType = quoteForm.elements.namedItem('serviceType');
  const otherScope = quoteForm.elements.namedItem('otherScope');
  const challenge = quoteForm.elements.namedItem('challenge');
  const summary = quoteForm.elements.namedItem('summary');
  let valid = true;

  const normalizedOtherScope = otherScope.value.trim();
  const normalizedChallenge = challenge.value.trim();
  const normalizedSummary = summary.value.trim();

  const fields = [
    [serviceType, quoteServiceTypes.has(serviceType.value),
      'Selecione um tipo de serviço da lista.'],
    ...(serviceType.value === 'other'
      ? [[otherScope, normalizedOtherScope.length > 0 && normalizedOtherScope.length <= 150
        && quoteSummaryPattern.test(normalizedOtherScope) && !quoteControlCharacters.test(normalizedOtherScope),
      'Descreva o outro escopo (até 150 caracteres).']]
      : []),
    [challenge, normalizedChallenge.length > 0 && normalizedChallenge.length <= 1200
        && quoteSummaryPattern.test(normalizedChallenge) && !quoteControlCharacters.test(normalizedChallenge),
    'Descreva o problema ou desafio em até 1.200 caracteres.'],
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
    serviceType: serviceType.value,
    ...(serviceType.value === 'other' ? { otherScope: normalizedOtherScope } : {}),
    challenge: normalizedChallenge,
    // Keep user text as untrusted plain data; JSON is transport, not an XSS/AI-injection defense.
    summary: normalizedSummary,
  };
}

function showQuoteStep(step) {
  quoteCurrentStep = step;
  const showProfile = step === 'profile';
  const profileProgress = document.querySelector('#quote-progress-profile');
  const requestProgress = document.querySelector('#quote-progress-request');

  quoteProfileStep.hidden = !showProfile;
  quoteRequestStep.hidden = showProfile;
  profileProgress.classList.toggle('is-current', showProfile);
  requestProgress.classList.toggle('is-current', !showProfile);

  if (showProfile) {
    profileProgress.setAttribute('aria-current', 'step');
    requestProgress.removeAttribute('aria-current');
  } else {
    profileProgress.removeAttribute('aria-current');
    requestProgress.setAttribute('aria-current', 'step');
  }

  (showProfile
    ? document.querySelector('#quote-profile-title')
    : document.querySelector('#quote-request-title')).focus();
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

function createIdempotencyKey() {
  // This protects retries; the persisted lead ID must always come from the API.
  return typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : null;
}

async function sendQuoteJson(endpointValue, payload, {
  method = 'POST',
  expectedStatus = 202,
  idempotencyKey,
} = {}) {
  const endpoint = new URL(endpointValue, window.location.href);

  if (endpoint.protocol !== 'https:') {
    throw new Error('O endpoint precisa usar HTTPS.');
  }
  const headers = { 'Content-Type': 'application/json' };

  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey;
  }

  const csrfToken = endpoint.origin === window.location.origin
    ? document.querySelector('meta[name="csrf-token"]')?.content
    : null;

  if (csrfToken) {
    headers['X-CSRF-TOKEN'] = csrfToken;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(endpoint, {
      method,
      credentials: 'omit',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (response.status !== expectedStatus) {
      throw new Error('A solicitação não foi aceita pelo serviço.');
    }

    return response.status === 204 ? null : response.json();
  } finally {
    window.clearTimeout(timeout);
  }
}

async function createQuoteLead(payload) {
  const result = await sendQuoteJson(quoteLeadApiEndpoint, payload, {
    idempotencyKey: quoteLeadIdempotencyKey,
  });

  if (!result || typeof result.id !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(result.id)) {
    throw new Error('A resposta do serviço não contém um identificador de lead válido.');
  }

  return result.id;
}

async function updateQuoteLead(payload) {
  const endpoint = new URL(quoteLeadApiEndpoint, window.location.href);
  endpoint.pathname = `${endpoint.pathname.replace(/\/$/u, '')}/${encodeURIComponent(quoteLeadId)}`;

  await sendQuoteJson(endpoint.href, payload, {
    method: 'PATCH',
    expectedStatus: 200,
    idempotencyKey: quoteLeadUpdateIdempotencyKey,
  });
}

async function submitQuoteRequest(payload) {
  return sendQuoteJson(quoteApiEndpoint, payload, {
    idempotencyKey: quoteRequestIdempotencyKey,
  });
}

if (quoteForm && quoteSubmit) {
  quoteClientType.addEventListener('change', (event) => {
    const isBusiness = event.target.value === 'business';
    quoteOrganizationField.hidden = !isBusiness;
    quoteOrganizationTypeField.hidden = !isBusiness;
    quoteOrganizationSizeField.hidden = !isBusiness;
    quoteOrganizationHint.hidden = !isBusiness;
    quoteContactRoleField.hidden = !isBusiness;
    quoteOrganizationName.disabled = !isBusiness;
    quoteOrganizationName.required = isBusiness;
    quoteOrganizationType.disabled = !isBusiness;
    quoteOrganizationType.required = isBusiness;
    quoteOrganizationSize.disabled = !isBusiness;
    quoteOrganizationSize.required = isBusiness;
    quoteContactRole.disabled = !isBusiness;
    quoteContactRoleLabel.textContent = isBusiness
      ? 'da pessoa responsável pela contratação'
      : 'da pessoa solicitante';

    if (!isBusiness) {
      quoteOrganizationName.value = '';
      quoteOrganizationType.value = '';
      quoteOrganizationSize.value = '';
      quoteContactRole.value = '';
      setQuoteFieldError(quoteOrganizationName, '');
      setQuoteFieldError(quoteOrganizationType, '');
      setQuoteFieldError(quoteOrganizationSize, '');
      setQuoteFieldError(quoteContactRole, '');
    }
  });

  quoteIndustry.addEventListener('change', (event) => {
    const showDetails = event.target.value === 'other';
    quoteIndustryDetailsField.hidden = !showDetails;
    quoteIndustryDetails.disabled = !showDetails;
    quoteIndustryDetails.required = showDetails;

    if (!showDetails) {
      quoteIndustryDetails.value = '';
      setQuoteFieldError(quoteIndustryDetails, '');
    }
  });

  quoteDiscoverySource.addEventListener('change', (event) => {
    const showDetails = event.target.value === 'other';
    quoteDiscoverySourceDetailsField.hidden = !showDetails;
    quoteDiscoverySourceDetails.disabled = !showDetails;
    quoteDiscoverySourceDetails.required = showDetails;

    if (!showDetails) {
      quoteDiscoverySourceDetails.value = '';
      setQuoteFieldError(quoteDiscoverySourceDetails, '');
    }
  });

  quoteNext.addEventListener('click', async () => {
    const profile = validateQuoteProfile();
    if (!profile) {
      return;
    }

    if (quoteApiConfigured && (!quoteLeadId || JSON.stringify(profile) !== quoteLeadProfileSnapshot)) {
      quoteNext.disabled = true;
      quoteNext.setAttribute('aria-busy', 'true');
      quoteNext.textContent = quoteLeadId ? 'Atualizando pré-qualificação…' : 'Registrando pré-qualificação…';
      setQuoteStatus(quoteLeadId
        ? 'Atualizando a pré-qualificação com segurança…'
        : 'Registrando a pré-qualificação com segurança…');

      try {
        if (quoteLeadId) {
          quoteLeadUpdateIdempotencyKey ??= createIdempotencyKey();
          await updateQuoteLead(profile);
          quoteLeadUpdateIdempotencyKey = null;
        } else {
          quoteLeadIdempotencyKey ??= createIdempotencyKey();
          quoteLeadId = await createQuoteLead(profile);
          quoteLeadIdempotencyKey = null;
        }
        quoteLeadProfileSnapshot = JSON.stringify(profile);
      } catch (error) {
        console.error('Não foi possível salvar a pré-qualificação.', error);
        setQuoteStatus('Não foi possível salvar as alterações agora. Tente novamente mais tarde.', 'error');
        return;
      } finally {
        quoteNext.disabled = false;
        quoteNext.removeAttribute('aria-busy');
        quoteNext.textContent = 'Continuar para a solicitação';
      }
    }

    showQuoteStep('request');
    setQuoteStatus(quoteLeadId
      ? 'Etapa 1 de 2 concluída. Sua pré-qualificação foi registrada; continue com a solicitação.'
      : 'Etapa 1 de 2 validada neste navegador. Nenhum dado foi enviado ou salvo.');
  });

  quoteBack.addEventListener('click', () => {
    showQuoteStep('profile');
    setQuoteStatus('Você pode revisar ou atualizar seu perfil.');
  });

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

  if (quoteApiConfigured) {
    quoteModeNote.hidden = true;
  }

  if ((quoteApiEndpoint || quoteLeadApiEndpoint) && !quoteApiConfigured) {
    quoteModeNote.hidden = false;
    quoteModeNote.textContent = 'Configuração incompleta: os endpoints de pré-qualificação e solicitação precisam estar disponíveis juntos. Nenhum dado será enviado até ambos estarem configurados.';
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

    if (quoteCurrentStep !== 'request') {
      return;
    }

    const request = validateQuoteRequest();
    if (!request) {
      return;
    }

    const payload = {
      ...request,
      ...(quoteLeadId ? { leadId: quoteLeadId } : {}),
    };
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

    if (!quoteApiConfigured) {
      setQuoteStatus('Solicitação validada apenas nesta página. Nenhum dado foi enviado ou salvo; a integração com a API ainda não está disponível.');
      return;
    }

    if (!quoteLeadId) {
      setQuoteStatus('A pré-qualificação ainda não foi registrada. Volte à etapa anterior e tente novamente.', 'error');
      showQuoteStep('profile');
      return;
    }

    quoteSubmit.disabled = true;
    quoteSubmit.setAttribute('aria-busy', 'true');
    quoteSubmit.classList.add('is-loading');
    quoteSubmit.querySelector('.quote-submit__label').textContent = 'Enviando…';
    setQuoteStatus('Enviando sua solicitação…');

    try {
      quoteRequestIdempotencyKey ??= createIdempotencyKey();
      await submitQuoteRequest(payload);
      quoteRequestIdempotencyKey = null;
      quoteForm.reset();
      quoteOrganizationField.hidden = true;
      quoteOrganizationTypeField.hidden = true;
      quoteOrganizationSizeField.hidden = true;
      quoteContactRoleField.hidden = true;
      quoteOrganizationName.disabled = true;
      quoteOrganizationName.required = false;
      quoteOrganizationType.disabled = true;
      quoteOrganizationType.required = false;
      quoteOrganizationSize.disabled = true;
      quoteOrganizationSize.required = false;
      quoteContactRole.disabled = true;
      quoteContactRoleLabel.textContent = 'da pessoa solicitante';
      quoteOtherField.hidden = true;
      quoteOtherScope.disabled = true;
      quoteOtherScope.required = false;
      quoteLeadId = null;
      quoteLeadProfileSnapshot = null;
      quoteLeadIdempotencyKey = null;
      quoteLeadUpdateIdempotencyKey = null;
      showQuoteStep('profile');
      quoteStartedAt.value = 0;
      quoteForm.querySelectorAll('[aria-invalid]').forEach((field) => {
        field.removeAttribute('aria-invalid');
        const errorElement = document.querySelector(`#${field.id}-error`);
        if (errorElement) {
          errorElement.textContent = '';
        }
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

hoverMenus.forEach((menu) => {
  menu.addEventListener('toggle', () => {
    if (!menu.open) {
      return;
    }

    hoverMenus.forEach((otherMenu) => {
      if (otherMenu !== menu) {
        otherMenu.removeAttribute('open');
      }
    });
  });
});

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

document.querySelectorAll('header a[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => {
    hoverMenus.forEach((menu) => menu.removeAttribute('open'));
    updateSiteHeaderHeight();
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
      primaryBorderColor: '#4169E1',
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
