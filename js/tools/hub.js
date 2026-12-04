/* Tools home page: filter the cards as you type. The search text is only compared, never inserted into the page. */
const q = document.getElementById('q'), empty = document.getElementById('empty');
q.addEventListener('input', () => {
  const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let any = false;
  document.querySelectorAll('.cat').forEach(cat => {
    let shown = 0;
    cat.querySelectorAll('.tool').forEach(t => { const ok = words.every(w => t.dataset.q.includes(w)); t.hidden = !ok; if (ok) shown++; });
    cat.hidden = !shown; if (shown) any = true;
  });
  empty.style.display = any ? 'none' : 'block';
});
