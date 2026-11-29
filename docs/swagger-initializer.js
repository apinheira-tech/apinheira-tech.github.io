window.addEventListener('load', () => {
  if (!window.SwaggerUIBundle) {
    document.querySelector('#docs-error').hidden = false;
    return;
  }

  window.SwaggerUIBundle({
    url: './openapi.yaml',
    dom_id: '#swagger-ui',
    deepLinking: true,
    displayRequestDuration: true,
    docExpansion: 'list',
    filter: true,
    persistAuthorization: false,
    supportedSubmitMethods: [],
    validatorUrl: null,
  });
});
