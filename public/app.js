const $ = selector => document.querySelector(selector);
const card = $('#card');
const library = $('dialog');
const notice = $('#notice');
const helpText = notice.textContent;
const storageKey = 'vocab-v1';
const initialState = { imports: [], active: 0, progress: [] };
let state = initialState;
let books, book, progress;
let savedOnly = false;

function report(text) {
  $('#error').hidden = false;
  $('#error').textContent = text;
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    $('#error').hidden = true;
    return true;
  } catch {
    report('No se han podido guardar los cambios en este navegador.');
    return false;
  }
}

function openBook(index, filter = false) {
  state.active = index;
  book = books[index];
  progress = state.progress[index] ??= { index: 0, saved: [] };
  savedOnly = filter && progress.saved.length > 0;
  if (savedOnly && !progress.saved.includes(progress.index)) progress.index = progress.saved[0];
  $('#title').textContent = book.title;
  $('#author').textContent = book.author;
  library.close();
  render();
}

function render() {
  const { index } = progress;
  const entry = book.entries[index];
  const parts = entry.word.match(/^(.+?)\s+(\(.+\))$/);
  const word = parts ? parts[1] : entry.word;
  $('#word').textContent = word;
  $('#word').classList.toggle('long', word.length > 13);
  $('#variant').textContent = parts?.[2] || '';
  $('#type').textContent = entry.type;
  $('#term').textContent = entry.word;
  $('#translation').textContent = entry.translation;
  $('#context').textContent = entry.context;
  $('#front').hidden = false;
  $('#back').hidden = true;
  updateControls();
}

function updateControls() {
  const { index, saved } = progress;
  $('#save').setAttribute('aria-pressed', saved.includes(index));
  $('#showAll').hidden = !savedOnly;
  const count = savedOnly ? saved.length : book.entries.length;
  $('#current').textContent = 1 + (savedOnly ? saved.indexOf(index) : index);
  $('#total').textContent = count;
  $('#prev').disabled = $('#next').disabled = count === 1;
}

function animate(from) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    card.animate([{ transform: from, opacity: .63 }, { transform: 'none', opacity: 1 }],
      { duration: 185, easing: 'ease-out' });
  }
}

function move(step) {
  const { saved, index } = progress;
  const count = savedOnly ? saved.length : book.entries.length;
  if (count === 1) return;
  const next = ((savedOnly ? saved.indexOf(index) : index) + count + step) % count;
  progress.index = savedOnly ? saved[next] : next;
  render();
  persist();
  animate('translateX(' + step * 18 + 'px)');
}

$('#prev').onclick = () => move(-1);
$('#next').onclick = () => move(1);
$('#showAll').onclick = () => openBook(state.active);
$('#save').onclick = () => {
  const { saved, index } = progress;
  const pos = saved.indexOf(index);
  if (pos === -1) {
    saved.push(index);
    saved.sort((a, b) => a - b);
  } else {
    saved.splice(pos, 1);
    if (!saved.length) savedOnly = false;
    if (savedOnly) progress.index = saved[pos % saved.length];
  }
  if (index !== progress.index) render();
  else updateControls();
  persist();
};

let start, swiped = false;
card.onpointerdown = event => {
  if (!event.isPrimary) return;
  start = event;
  swiped = false;
  card.setPointerCapture(event.pointerId);
};
card.onpointercancel = () => { start = null; };
card.onpointerup = event => {
  if (!start || event.pointerId !== start.pointerId) return;
  const dx = event.clientX - start.clientX;
  const dy = event.clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) {
    swiped = true;
    move(dx < 0 ? 1 : -1);
  }
};
card.onclick = event => {
  if (swiped && event.detail) return;
  $('#front').hidden = !$('#front').hidden;
  $('#back').hidden = !$('#front').hidden;
  animate('perspective(800px) rotateX(-15deg) scale(.98)');
};
document.onkeydown = event => {
  if (library.open || !book || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'ArrowLeft') move(-1);
  if (event.key === 'ArrowRight') move(1);
};

function choose(index, filter) {
  openBook(index, filter);
  persist();
}

function removeBook(index) {
  if (!confirm('¿Eliminar «' + books[index].title + '» y su progreso de este dispositivo?')) return;
  books.splice(index, 1);
  state.imports.splice(index - 1, 1);
  state.progress.splice(index, 1);
  if (index === state.active) openBook(0);
  else {
    if (index < state.active) state.active--;
    listBooks();
  }
  persist();
}

function listBooks() {
  $('#books').replaceChildren();
  books.forEach(({title, entries}, index) => {
    const item = document.createElement('div');
    item.className = 'book-item';
    item.innerHTML = '<div class="row"><button class="choose"><span></span><small></small></button></div>';
    item.querySelector('span').textContent = title;
    item.querySelector('small').textContent = entries.length === 1 ? '1 palabra' : entries.length + ' palabras';
    item.querySelector('.choose').onclick = () => choose(index, false);
    if (index > 0) {
      const remove = document.createElement('button');
      remove.className = 'remove';
      remove.innerHTML = '<svg aria-hidden="true"><use href="#trash"/></svg>';
      remove.setAttribute('aria-label', 'Eliminar ' + title);
      remove.onclick = () => removeBook(index);
      item.querySelector('.row').append(remove);
    }
    const count = state.progress[index]?.saved.length;
    if (count) {
      const marked = document.createElement('button');
      marked.className = 'marked';
      marked.innerHTML = '<svg aria-hidden="true"><use href="#bookmark"/></svg>';
      marked.append('Guardadas (' + count + ')');
      marked.onclick = () => choose(index, true);
      item.append(marked);
    }
    $('#books').append(item);
  });
}

$('#open').onclick = () => {
  notice.textContent = helpText;
  notice.classList.remove('invalid');
  listBooks();
  library.showModal();
};
$('#close').onclick = () => library.close();
library.onclick = event => { if (event.target === library) library.close(); };

const clean = value => typeof value === 'string' ? value.trim() : '';

function parseBook(text, filename) {
  const data = JSON.parse(text);
  if (data.format !== 'vocab' || !Array.isArray(data.entries) || !data.entries.length) throw Error();
  const entries = data.entries.map(row => {
    const word = clean(row.word);
    const translation = clean(row.translation);
    if (!word || !translation) throw Error();
    return { word, type: clean(row.type), translation, context: clean(row.context) };
  });
  return {
    title: clean(data.book?.title) || clean(data.name) || filename.replace(/\.vocab$/i, ''),
    author: clean(data.book?.author),
    entries
  };
}

// Files on iOS may give .vocab an unknown MIME type. Validate the contents after selection.
$('#add').onclick = () => $('#file').click();
$('#file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  notice.classList.add('invalid');
  if (file.size > 5_000_000) {
    notice.textContent = 'El archivo supera los 5 MB. Prueba con un libro más pequeño.';
    return;
  }
  let incoming;
  try {
    incoming = parseBook(await file.text(), file.name);
  } catch {
    notice.textContent = 'No se pudo leer el archivo. Elige un .vocab con palabras y traducciones.';
    return;
  }
  const duplicate = books.findIndex(existing => JSON.stringify(existing) === JSON.stringify(incoming));
  if (duplicate >= 0) return choose(duplicate, false);
  const previous = state.active;
  state.imports.push(incoming);
  state.active = books.length;
  if (!persist()) {
    state.active = previous;
    state.imports.pop();
    notice.textContent = 'No hay espacio disponible para guardar este libro.';
    return;
  }
  books.push(incoming);
  openBook(state.active);
};

async function init() {
  $('#open').disabled = true;
  const sample = await fetch('fellowship.json').then(response => response.json());
  try {
    state = JSON.parse(localStorage.getItem(storageKey)) ?? initialState;
  } catch {
    report('No se puede leer el progreso en este navegador.');
  }
  books = [sample, ...state.imports];
  openBook(state.active);
  $('main').hidden = false;
  $('#open').disabled = false;
}
init().catch(() => report('No se ha podido abrir el libro. Recarga la página para volver a intentarlo.'));
