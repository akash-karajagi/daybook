(() => {
  'use strict';

  const STORAGE_KEY = 'daybook.tasks.v1';

  const elements = {
    form: document.querySelector('#add-form'),
    input: document.querySelector('#task-input'),
    list: document.querySelector('#task-list'),
    emptyState: document.querySelector('#empty-state'),
    emptyTitle: document.querySelector('#empty-title'),
    emptyNote: document.querySelector('#empty-note'),
    progressTitle: document.querySelector('#progress-title'),
    progressNote: document.querySelector('#progress-note'),
    progressValue: document.querySelector('#progress-value'),
    progressBar: document.querySelector('#bar-fill'),
    taskCount: document.querySelector('#total-label'),
    remainingCount: document.querySelector('#remaining-label'),
    clearButton: document.querySelector('#clear-button'),
    date: document.querySelector('#today'),
    filters: [...document.querySelectorAll('.filter')]
  };

  let tasks = loadTasks();
  let currentFilter = 'all';

  function loadTasks() {
    try {
      const savedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

      if (!Array.isArray(savedTasks)) return [];

      return savedTasks
        .filter(task => task && typeof task.text === 'string' && typeof task.done === 'boolean')
        .map((task, index) => ({
          id: task.id || `saved-${index}`,
          text: task.text,
          done: task.done
        }));
    } catch {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // The list still works for this visit if browser storage is unavailable.
    }
  }

  function makeIcon(pathData) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');

    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    path.setAttribute('d', pathData);
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    svg.append(path);
    return svg;
  }

  function makeTaskRow(task) {
    const row = document.createElement('li');
    const checkButton = document.createElement('button');
    const label = document.createElement('span');
    const deleteButton = document.createElement('button');

    row.className = `task-row${task.done ? ' done' : ''}`;

    checkButton.className = 'check';
    checkButton.type = 'button';
    checkButton.setAttribute(
      'aria-label',
      task.done ? `Mark ${task.text} as to do` : `Complete ${task.text}`
    );
    checkButton.setAttribute('aria-pressed', String(task.done));
    checkButton.append(makeIcon('m5 12.5 4 4L19 7'));
    checkButton.addEventListener('click', () => {
      task.done = !task.done;
      saveTasks();
      render();
    });

    label.className = 'task-text';
    label.textContent = task.text;

    deleteButton.className = 'delete-button';
    deleteButton.type = 'button';
    deleteButton.setAttribute('aria-label', `Delete ${task.text}`);
    deleteButton.append(
      makeIcon('M4 7h16M10 11v6m4-6v6M6.5 7l.7 13h9.6l.7-13M9 7V4h6v3')
    );
    deleteButton.addEventListener('click', () => {
      tasks = tasks.filter(item => item.id !== task.id);
      saveTasks();
      render();
    });

    row.append(checkButton, label, deleteButton);
    return row;
  }

  function getVisibleTasks() {
    if (currentFilter === 'done') {
      return tasks.filter(task => task.done);
    }

    if (currentFilter === 'active') {
      return tasks.filter(task => !task.done);
    }

    return tasks;
  }

  function updateEmptyState(visibleTasks) {
    const isEmpty = visibleTasks.length === 0;
    elements.emptyState.classList.toggle('visible', isEmpty);

    if (!isEmpty) return;

    if (tasks.length === 0) {
      elements.emptyTitle.textContent = 'A clear page.';
      elements.emptyNote.textContent = 'Add a task above and get the ball rolling.';
    } else if (currentFilter === 'done') {
      elements.emptyTitle.textContent = 'Nothing checked off yet.';
      elements.emptyNote.textContent = 'Completed tasks will show up here.';
    } else {
      elements.emptyTitle.textContent = 'You’re all caught up.';
      elements.emptyNote.textContent = 'Take a breath. You finished what you set out to do.';
    }
  }

  function render() {
    const visibleTasks = getVisibleTasks();
    const completedCount = tasks.filter(task => task.done).length;
    const openCount = tasks.length - completedCount;
    const progress = tasks.length ? Math.round(completedCount / tasks.length * 100) : 0;

    elements.list.replaceChildren(...visibleTasks.map(makeTaskRow));
    updateEmptyState(visibleTasks);

    elements.progressValue.textContent = `${completedCount} / ${tasks.length}`;
    elements.progressBar.style.width = `${progress}%`;
    elements.progressTitle.textContent = tasks.length && openCount === 0
      ? 'You made it happen'
      : 'Your day, your pace';
    elements.progressNote.textContent = getProgressMessage(openCount);
    elements.taskCount.textContent = tasks.length ? `· ${tasks.length}` : '';
    elements.remainingCount.textContent = tasks.length
      ? `${openCount} ${openCount === 1 ? 'task' : 'tasks'} left`
      : 'Nothing on your list yet';
    elements.clearButton.disabled = completedCount === 0;
  }

  function getProgressMessage(openCount) {
    if (tasks.length === 0) return 'A little progress goes a long way.';
    if (openCount === 0) return 'Everything is checked off. Nicely done.';
    return `${openCount} ${openCount === 1 ? 'task' : 'tasks'} left to go. Keep your rhythm.`;
  }

  function setFilter(filter) {
    currentFilter = filter;

    elements.filters.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    });

    render();
  }

  elements.form.addEventListener('submit', event => {
    event.preventDefault();

    const text = elements.input.value.trim();
    if (!text) return;

    tasks.unshift({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      text,
      done: false
    });

    setFilter('all');
    saveTasks();
    elements.form.reset();
    elements.input.focus();
  });

  elements.filters.forEach(button => {
    button.addEventListener('click', () => setFilter(button.dataset.filter));
  });

  elements.clearButton.addEventListener('click', () => {
    tasks = tasks.filter(task => !task.done);
    saveTasks();
    render();
  });

  elements.date.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(new Date());

  render();
})();
