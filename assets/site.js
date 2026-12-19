const toolbar = document.querySelector('.toolbar');
const openNav = toolbar.querySelector('.menu-toggle');
const openSearch = toolbar.querySelector('.search-toggle');
const nav = document.querySelector('.sidebar nav');

function makeDialog(className, label, markup) {
  const dialog = document.createElement('dialog');
  dialog.className = className;
  dialog.setAttribute('aria-label', label);
  dialog.innerHTML = markup;
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target.closest('a') || event.clientX > bounds.right || event.clientY > bounds.bottom) {
      dialog.close();
    }
  });
  document.body.append(dialog);
  return dialog;
}

const drawer = makeDialog('drawer', 'Site navigation', `
  <button aria-label="Close navigation">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19 19 5"/></svg>
  </button>`);
drawer.append(nav.cloneNode(true));
openNav.addEventListener('click', () => drawer.showModal());
openNav.hidden = false;
matchMedia('(min-width: 1280px)').addEventListener('change', () => drawer.close());
window.addEventListener('scroll', () => toolbar.classList.toggle('scrolled', scrollY > 0), { passive: true });

const find = makeDialog('find', 'Site search', `
  <div class="search-field" role="search">
    <button aria-label="Back to site">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m8-8-8 8 8 8"/></svg>
    </button>
    <input type="search" placeholder="Search this site" aria-label="Search this site" autofocus>
  </div>
  <div class="results" hidden>
    <label>Search in
      <select>
        <option value="">All pages</option>
        <option value="publications">Publications</option>
        <option value="working">Working papers</option>
        <option value="other">Miscellaneous research</option>
      </select>
    </label>
    <p role="status"></p>
    <ul></ul>
  </div>`);

const query = find.querySelector('input');
const category = find.querySelector('select');
const results = find.querySelector('.results');
const statusText = results.querySelector('p');
const list = results.querySelector('ul');
const entries = [];
let started = false;
let pending = 0;
let failed = false;

function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

// Derive search results from the static pages, so additions need no separate index.
function indexPage(doc, url, label) {
  const main = doc.querySelector('main');
  const intro = main.querySelector('.bio')?.textContent || '';
  entries.push({ title: label, url, text: normalize(label + ' ' + main.querySelector('h1').textContent + ' ' + intro) });
  for (const item of main.querySelectorAll('section li')) {
    const group = item.closest('section');
    const paper = item.querySelector('.paper-title');
    const title = (paper || item).textContent.trim();
    const meta = item.querySelector('strong[title]')?.title || '';
    const text = normalize([label, group.querySelector('h2').textContent, item.textContent, meta].join(' '));
    const anchor = paper?.id || group.id;
    entries.push({ title, text, url: url + '#' + anchor, group: group.id });
  }
}

function renderMatches() {
  const words = normalize(query.value).split(' ').filter(Boolean);
  results.hidden = !words.length && !category.value && !failed;
  list.replaceChildren();
  if (results.hidden) return;
  const matches = entries.filter(entry =>
    (!category.value || category.value === entry.group) &&
    words.every(word => entry.text.includes(word))
  );
  for (const match of matches) {
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.textContent = match.title;
    link.href = match.url;
    row.append(link);
    list.append(row);
  }
  statusText.textContent = pending ? 'Searching…' : matches.length + (matches.length === 1 ? ' result' : ' results');
  if (failed) statusText.textContent += ' · Some pages could not be searched.';
}

async function loadIndex() {
  const links = Array.from(nav.querySelectorAll('a'));
  pending = links.length;
  for (const link of links) {
    const url = link.getAttribute('href');
    const label = link.textContent;
    try {
      if (link.origin !== location.origin) {
        entries.push({ title: label, url, text: 'cv curriculum vitae' });
      } else if (link.hasAttribute('aria-current')) {
        indexPage(document, url, label);
      } else {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Page unavailable');
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        indexPage(doc, url, label);
      }
    } catch {
      failed = true;
    }
    pending--;
    renderMatches();
  }
}

openSearch.addEventListener('click', () => {
  find.showModal();
  query.select();
  if (!started) {
    started = true;
    loadIndex();
  }
});
openSearch.hidden = false;
query.addEventListener('input', renderMatches);
category.addEventListener('change', renderMatches);
query.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !pending) list.querySelector('a')?.click();
});
