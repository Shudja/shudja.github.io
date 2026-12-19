const tools = document.querySelector('.tools');
const filters = tools.querySelectorAll('button');
const search = tools.querySelector('input');
const collections = document.querySelectorAll('.collection');
const empty = document.getElementById('empty');
const statusText = document.getElementById('status');
let category = 'all';

function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function filterPapers() {
  const terms = normalize(search.value).split(' ');
  let total = 0;

  for (const button of filters) {
    button.setAttribute('aria-pressed', button.dataset.type === category);
  }
  for (const section of collections) {
    const selected = category === 'all' || category === section.id;
    let found = 0;
    for (const paper of section.querySelectorAll('.paper')) {
      // Keep the search scoped to titles, authors and citation metadata.
      const text = normalize(Array.from(paper.children)
        .filter(node => !node.matches('.abstract'))
        .map(node => node.textContent).join(' '));
      paper.hidden = !selected || !terms.every(term => text.includes(term));
      if (!paper.hidden) found++;
    }
    section.hidden = found === 0;
    total += found;
  }
  empty.hidden = total !== 0;
  statusText.textContent = total + (total === 1 ? ' matching paper' : ' matching papers');
}

for (const button of filters) {
  button.addEventListener('click', () => {
    category = button.dataset.type;
    filterPapers();
  });
}
empty.querySelector('button').addEventListener('click', () => {
  category = 'all';
  search.value = '';
  filterPapers();
  search.focus();
});
search.addEventListener('input', filterPapers);
window.addEventListener('pageshow', filterPapers);
tools.hidden = false;
