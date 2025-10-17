
const SID4 = '0269'; 


const el = id => document.getElementById(id);
const appTitleEl = el('app-title');
const analyticsEl = el('analytics');
const addForm = el('add-form');
const taskInput = el('task-input');
const errorEl = el('error');
const listsWrapper = el('lists');
const activeListEl = el('active-list');
const doneListEl = el('done-list');


function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


function createStore(storageKey) {
  
  let tasks = [];


  const raw = localStorage.getItem(storageKey);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      
      if (Array.isArray(parsed)) tasks = parsed;
    } catch (e) {
      tasks = [];
    }
  }

  function persist() {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
  }

  function deepClone(arr) {
    
    return arr.map(t => ({ id: t.id, title: t.title, done: t.done }));
  }

  return {
    add(item) {
      
      tasks = [...tasks, { id: item.id, title: item.title, done: !!item.done }];
      persist();
      return deepClone(tasks);
    },
    toggle(id) {
      tasks = tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t));
      persist();
      return deepClone(tasks);
    },
    remove(id) {
      tasks = tasks.filter(t => t.id !== id);
      persist();
      return deepClone(tasks);
    },
    list() {
      return deepClone(tasks);
    }
  };
}


const store = createStore(`focustasks_${SID4}`);


function summarize(tasks) {
  const active = tasks.filter(t => !t.done).length;
  const done = tasks.filter(t => t.done).length;
  const total = active + done;
  const pct = total === 0 ? 0 : Math.round((done / total) * 1000) / 10;
  return { active, done, pct };
}


function renderAnalytics() {
  const s = summarize(store.list());
  analyticsEl.textContent = `Active: ${s.active} · Done: ${s.done} · Done %: ${s.pct.toFixed(1)}%`;
  
  appTitleEl.textContent = `FocusTasks ${SID4}`;
}


function makeTaskRow(task) {
  const row = document.createElement('div');
  row.className = 'task-row';
  row.setAttribute('data-id', task.id);
  row.tabIndex = 0;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-toggle';
  checkbox.checked = !!task.done;
  checkbox.setAttribute('aria-label', task.title ? `Toggle ${task.title}` : 'Toggle task');

  const title = document.createElement('div');
  title.className = 'task-title';

  title.innerHTML = escapeHTML(task.title);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'icon-btn delete-btn';
  delBtn.setAttribute('aria-label', `Delete ${task.title}`);
  delBtn.textContent = 'Delete';

  actions.appendChild(delBtn);

  row.appendChild(checkbox);
  row.appendChild(title);
  row.appendChild(actions);

  return row;
}


function renderLists() {
  const tasks = store.list();
  const activeTasks = tasks.filter(t => !t.done);
  const doneTasks = tasks.filter(t => t.done);

 
  activeListEl.textContent = '';
  doneListEl.textContent = '';

  
  const activeNodes = activeTasks.map(makeTaskRow);
  activeNodes.forEach(n => activeListEl.appendChild(n)); 
  const doneNodes = doneTasks.map(makeTaskRow);
  doneNodes.forEach(n => doneListEl.appendChild(n));

  renderAnalytics();
}


function isBlank(str) {
  return !str || /^\s*$/.test(str);
}


function uid() {
  return Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}


listsWrapper.addEventListener('click', (ev) => {
  const target = ev.target;

  const row = target.closest('.task-row');
  if (!row) return;

  const id = row.getAttribute('data-id');
  if (!id) return;

  
  if (target.classList.contains('delete-btn')) {
    store.remove(id);
    renderLists();
    return;
  }

  
  if (target.classList.contains('task-toggle')) {
    store.toggle(id);
    renderLists();
    return;
  }

  
  if (target === row) {
    store.toggle(id);
    renderLists();
  }
});


listsWrapper.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter') {
    const row = ev.target.closest && ev.target.closest('.task-row');
    if (!row) return;
    const id = row.getAttribute('data-id');
    if (id) {
      store.toggle(id);
      renderLists();
      ev.preventDefault();
    }
  }
});


addForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const raw = taskInput.value;
  if (isBlank(raw)) {
    errorEl.hidden = false;
    errorEl.textContent = 'Please enter a non-empty task title.';
    return;
  }
  errorEl.hidden = true;
  
  const title = String(raw).trim();
  const newId = uid();
  store.add({ id: newId, title, done: false });
  taskInput.value = '';
  renderLists();
  taskInput.focus();
});


document.addEventListener('DOMContentLoaded', () => {
 
  appTitleEl.textContent = `FocusTasks ${SID4}`;
  renderLists();
});


