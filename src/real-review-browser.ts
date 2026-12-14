export const realReviewBrowserScript = `
for (const button of document.querySelectorAll('button[data-evidence-field]')) {
  button.addEventListener('click', async () => {
    const panel = button.closest('section').querySelector('[data-evidence-panel]');
    const generation = String(Number(panel.dataset.generation || 0) + 1); panel.dataset.generation = generation;
    const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Close source evidence';
    close.addEventListener('click', () => { panel.dataset.generation = String(Number(panel.dataset.generation) + 1); panel.hidden = true; button.focus(); });
    panel.hidden = false; panel.replaceChildren(close, document.createTextNode(' Locating original source region…')); close.focus();
    try {
      const response = await fetch('/api/real-reconciliation/' + encodeURIComponent(button.dataset.evidenceSnapshot) + '/invoices/' +
        encodeURIComponent(button.dataset.evidenceReference) + '/evidence/' + encodeURIComponent(button.dataset.evidenceField));
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Source region is unavailable.');
      if (panel.dataset.generation !== generation) return;
      while (close.nextSibling) close.nextSibling.remove();
      for (const region of result.regions) {
        const figure = document.createElement('figure');
        const frame = document.createElement('div'); frame.className = 'source-crop';
        frame.style.aspectRatio = region.imageWidth + ' / ' + region.imageHeight;
        const link = document.createElement('a'); link.href = region.imageUrl; link.target = '_blank'; link.rel = 'noreferrer';
        const image = document.createElement('img'); image.src = region.imageUrl;
        image.addEventListener('error', () => { frame.replaceChildren(document.createTextNode('Source crop could not be loaded. Inspect the original page instead.')); frame.style.aspectRatio = 'auto'; });
        image.alt = region.label + ', source page ' + region.page + ', value ' + region.quote + ', occurrence ' + region.ordinal;
        link.append(image); frame.append(link);
        for (const box of region.boxes) {
          const overlay = document.createElement('span'); overlay.className = 'source-box'; overlay.setAttribute('aria-hidden', 'true');
          overlay.style.left = (box.left / region.imageWidth * 100) + '%'; overlay.style.top = (box.top / region.imageHeight * 100) + '%';
          overlay.style.width = (box.width / region.imageWidth * 100) + '%'; overlay.style.height = (box.height / region.imageHeight * 100) + '%'; frame.append(overlay);
        }
        const caption = document.createElement('figcaption');
        caption.textContent = region.label + ' · page ' + region.page + ' · location ' + region.ordinal + ' of ' + region.occurrences + ' · ' + region.granularity +
          (region.reviewRequired ? ' · Review context: repeated or uncertain match.' : '') + ' Click the image to inspect full resolution.';
        figure.append(frame, caption); panel.append(figure);
      }
    } catch (error) { if (panel.dataset.generation === generation) panel.replaceChildren(close, document.createTextNode(' ' + error.message)); }
  });
}
for (const button of document.querySelectorAll('button[data-workflow-snapshot]')) {
  button.addEventListener('click', async () => {
    const status = [...document.querySelectorAll('[data-workflow-status]')].find(item => item.dataset.workflowStatus === button.dataset.workflowReference);
    button.disabled = true; status.textContent = 'Durable workflow: reading MCP evidence…';
    try {
      const response = await fetch('/api/real-reconciliation/' + encodeURIComponent(button.dataset.workflowSnapshot) + '/invoices/' + encodeURIComponent(button.dataset.workflowReference) + '/analyze', { method: 'POST' });
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Analysis failed.');
      status.textContent = 'Durable workflow: ' + result.phase; button.textContent = 'Refresh execution state';
    } catch (error) { status.textContent = error.message; }
    finally { button.disabled = false; }
  });
}
for (const form of document.querySelectorAll('form[data-snapshot]')) {
  let loading = false;
  let generation = 0;
  const status = form.querySelector('.review-status');
  const button = form.querySelector('button');
  const checks = () => [...form.querySelectorAll('input[type=checkbox]')];
  const endpoint = '/api/real-reconciliation/' + encodeURIComponent(form.dataset.snapshot) + '/invoices/' + encodeURIComponent(form.dataset.reference);
  const update = () => {
    button.disabled = loading || !checks().length || checks().some(box => !box.checked) ||
      (form.elements.decision.value === 'Sign off invoice' && !form.elements.check.value);
  };
  form.addEventListener('change', update);
  form.elements.check.addEventListener('change', async () => {
    const current = ++generation;
    loading = true; update(); status.textContent = 'Loading selected-payment findings…';
    try {
      const response = await fetch(endpoint + '/preview?check=' + encodeURIComponent(form.elements.check.value));
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Evidence preview failed.');
      if (current !== generation) return;
      const fieldset = form.querySelector('.acknowledgements');
      fieldset.replaceChildren();
      const legend = document.createElement('legend'); legend.textContent = 'Acknowledge each finding'; fieldset.append(legend);
      for (const finding of result.findings) {
        const label = document.createElement('label'); const box = document.createElement('input');
        box.type = 'checkbox'; box.value = finding.code;
        label.append(box, document.createTextNode(' ' + finding.label + ': ' + finding.reason)); fieldset.append(label);
      }
      status.textContent = 'Findings updated. Review and acknowledge each item.';
    } catch (error) { if (current === generation) { status.textContent = error.message; form.querySelector('.acknowledgements').replaceChildren(); } }
    finally { if (current === generation) { loading = false; update(); } }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (button.disabled) return;
    loading = true; update(); status.textContent = 'Saving invoice review…';
    try {
      const response = await fetch(endpoint + '/review', { method: 'POST', headers: {
        'content-type': 'application/json', authorization: 'Bearer ' + form.elements.key.value },
        body: JSON.stringify({ check: form.elements.check.value || null, decision: form.elements.decision.value,
          reason: form.elements.reason.value, acknowledgedFindings: checks().filter(box => box.checked).map(box => box.value) }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Review could not be saved.');
      form.elements.key.value = ''; location.reload();
    } catch (error) { status.textContent = error.message; }
    finally { loading = false; update(); }
  });
}
`;
