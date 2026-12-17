document.querySelectorAll('form[data-endpoint]').forEach((form) => {
  const msg = form.parentElement.querySelector('.msg');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = 'Sending…';
    try {
      const res = await fetch(form.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Try again.');
      form.reset();
      msg.textContent = form.dataset.success;
    } catch (err) { msg.textContent = err.message; }
  });
});
