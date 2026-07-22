/**
 * TaskFlow - Premium Todos Application
 * Core JavaScript Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- STATE ---
  let todos = [];
  let currentTheme = 'dark';
  let statusFilter = 'all';
  let categoryFilterVal = 'all';
  let searchQuery = '';
  let currentSort = 'created-desc';

  // --- BOOTSTRAP INSTANCES ---
  let editModal = null;
  if (typeof bootstrap !== 'undefined') {
    editModal = new bootstrap.Modal(document.getElementById('editModal'));
  }

  // --- DOM ELEMENTS ---
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById('themeToggle');
  const themeToggleIcon = document.getElementById('themeToggleIcon');
  
  // Stats
  const statTotal = document.getElementById('statTotal');
  const statCompleted = document.getElementById('statCompleted');
  const statPercent = document.getElementById('statPercent');
  const statProgress = document.getElementById('statProgress');
  
  // Form
  const todoForm = document.getElementById('todoForm');
  const taskInput = document.getElementById('taskInput');
  const categoryInput = document.getElementById('categoryInput');
  const priorityInput = document.getElementById('priorityInput');
  const dueDateInput = document.getElementById('dueDateInput');
  
  // Filters & Controls
  const searchInput = document.getElementById('searchInput');
  const sortBySelect = document.getElementById('sortBy');
  const statusFiltersContainer = document.getElementById('statusFilters');
  const categoryFilterSelect = document.getElementById('categoryFilter');
  const clearCompletedBtn = document.getElementById('clearCompletedBtn');
  
  // Lists & States
  const todoListContainer = document.getElementById('todoList');
  const emptyStateContainer = document.getElementById('emptyState');
  const toastContainer = document.getElementById('toastContainer');

  // Edit Modal Form
  const editForm = document.getElementById('editForm');
  const editTaskId = document.getElementById('editTaskId');
  const editTaskInput = document.getElementById('editTaskInput');
  const editCategoryInput = document.getElementById('editCategoryInput');
  const editPriorityInput = document.getElementById('editPriorityInput');
  const editDueDateInput = document.getElementById('editDueDateInput');

  // --- INITIALIZE APPLICATION ---
  init();

  function init() {
    loadTheme();
    loadTodos();
    setupEventListeners();
    render();
  }

  // --- LOCAL STORAGE ---
  function loadTodos() {
    try {
      const stored = localStorage.getItem('taskflow_todos');
      todos = stored ? JSON.parse(stored) : getSampleTodos();
    } catch (e) {
      console.error('Error parsing stored todos, resetting data.', e);
      todos = getSampleTodos();
    }
  }

  function saveTodos() {
    localStorage.setItem('taskflow_todos', JSON.stringify(todos));
  }

  function getSampleTodos() {
    return [
      {
        id: 1,
        text: 'Design TaskFlow dashboard layout',
        completed: false,
        priority: 'High',
        category: 'Work',
        dueDate: getFutureDate(1),
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
      },
      {
        id: 2,
        text: 'Buy healthy snacks for the week',
        completed: false,
        priority: 'Low',
        category: 'Shopping',
        dueDate: getFutureDate(3),
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
      },
      {
        id: 3,
        text: 'Complete morning cardio routine',
        completed: true,
        priority: 'Medium',
        category: 'Health',
        dueDate: getFutureDate(0),
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
      }
    ];
  }

  function getFutureDate(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().split('T')[0];
  }

  // --- THEME MANAGEMENT ---
  function loadTheme() {
    const savedTheme = localStorage.getItem('taskflow_theme');
    if (savedTheme) {
      currentTheme = savedTheme;
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      currentTheme = prefersDark ? 'dark' : 'light';
    }
    applyTheme(currentTheme);
  }

  function applyTheme(theme) {
    htmlEl.setAttribute('data-bs-theme', theme);
    if (theme === 'dark') {
      themeToggleIcon.className = 'bi bi-sun-fill';
    } else {
      themeToggleIcon.className = 'bi bi-moon-fill';
    }
    localStorage.setItem('taskflow_theme', theme);
  }

  function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(currentTheme);
    showToast('Theme updated', `Switched to ${currentTheme} mode.`);
  }

  // --- EVENT LISTENERS ---
  function setupEventListeners() {
    // Theme Toggle
    themeToggleBtn.addEventListener('click', toggleTheme);

    // Form Submission
    todoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!todoForm.checkValidity()) {
        e.stopPropagation();
        todoForm.classList.add('was-validated');
        return;
      }
      
      const text = taskInput.value.trim();
      const category = categoryInput.value;
      const priority = priorityInput.value;
      const dueDate = dueDateInput.value; // string (YYYY-MM-DD or empty)

      addTodo(text, category, priority, dueDate);
      
      // Reset form
      todoForm.reset();
      todoForm.classList.remove('was-validated');
    });

    // Search input
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      render();
    });

    // Sort By selector
    sortBySelect.addEventListener('change', (e) => {
      currentSort = e.target.value;
      render();
    });

    // Status filter tabs
    statusFiltersContainer.addEventListener('click', (e) => {
      const filterBtn = e.target.closest('[data-filter]');
      if (!filterBtn) return;
      
      // Remove active class from sibling links
      statusFiltersContainer.querySelectorAll('.nav-link').forEach(btn => btn.classList.remove('active'));
      filterBtn.classList.add('active');
      
      statusFilter = filterBtn.dataset.filter;
      render();
    });

    // Category filter selector
    categoryFilterSelect.addEventListener('change', (e) => {
      categoryFilterVal = e.target.value;
      render();
    });

    // Clear completed
    clearCompletedBtn.addEventListener('click', clearCompletedTodos);

    // Edit Modal Form submit
    editForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!editForm.checkValidity()) {
        e.stopPropagation();
        editForm.classList.add('was-validated');
        return;
      }

      const id = parseInt(editTaskId.value);
      const text = editTaskInput.value.trim();
      const category = editCategoryInput.value;
      const priority = editPriorityInput.value;
      const dueDate = editDueDateInput.value;

      updateTodo(id, { text, category, priority, dueDate });
      if (editModal) editModal.hide();
      showToast('Task updated', 'The task details have been saved.');
    });
  }

  // --- CRUD OPERATIONS ---

  // CREATE
  function addTodo(text, category, priority, dueDate) {
    const newTodo = {
      id: Date.now(),
      text,
      completed: false,
      priority,
      category,
      dueDate,
      createdAt: new Date().toISOString()
    };

    todos.push(newTodo);
    saveTodos();
    render();
    showToast('Task added', `"${text.substring(0, 20)}${text.length > 20 ? '...' : ''}" has been created.`, 'success');
  }

  // UPDATE (Complete toggle)
  function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    
    todo.completed = !todo.completed;
    saveTodos();
    render();
    
    if (todo.completed) {
      showToast('Task completed', 'Awesome job completing that task!', 'info');
    }
  }

  // UPDATE (Edit Details)
  function openEditModal(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    editTaskId.value = todo.id;
    editTaskInput.value = todo.text;
    editCategoryInput.value = todo.category || 'Personal';
    editPriorityInput.value = todo.priority || 'Medium';
    editDueDateInput.value = todo.dueDate || '';

    editForm.classList.remove('was-validated');
    if (editModal) editModal.show();
  }

  function updateTodo(id, updatedFields) {
    todos = todos.map(todo => {
      if (todo.id === id) {
        return { ...todo, ...updatedFields };
      }
      return todo;
    });
    saveTodos();
    render();
  }

  // DELETE
  function deleteTodoWithAnimation(id, cardElement) {
    if (!cardElement) return;

    // Apply animation class
    cardElement.classList.add('removing');
    
    // Wait for animation to finish
    cardElement.addEventListener('animationend', () => {
      todos = todos.filter(t => t.id !== id);
      saveTodos();
      render();
      showToast('Task deleted', 'The task has been permanently removed.', 'danger');
    }, { once: true });
  }

  // CLEAR COMPLETED
  function clearCompletedTodos() {
    const initialLength = todos.length;
    todos = todos.filter(t => !t.completed);
    const deletedCount = initialLength - todos.length;

    if (deletedCount > 0) {
      saveTodos();
      render();
      showToast('Cleared Completed', `Successfully removed ${deletedCount} completed task(s).`, 'warning');
    } else {
      showToast('No Tasks Cleared', 'There are no completed tasks to clear.', 'secondary');
    }
  }

  // --- RENDERING & DOM MANIPULATION ---
  function render() {
    const filteredTodos = getFilteredAndSortedTodos();
    
    // Render list items
    todoListContainer.innerHTML = '';
    
    if (filteredTodos.length === 0) {
      emptyStateContainer.classList.remove('d-none');
    } else {
      emptyStateContainer.classList.add('d-none');
      
      filteredTodos.forEach(todo => {
        const itemLi = createTodoListItem(todo);
        todoListContainer.appendChild(itemLi);
      });
    }

    // Render Stats
    updateStats();
  }

  function getFilteredAndSortedTodos() {
    return todos
      .filter(todo => {
        // Status filter
        if (statusFilter === 'active' && todo.completed) return false;
        if (statusFilter === 'completed' && !todo.completed) return false;

        // Category filter
        if (categoryFilterVal !== 'all' && todo.category !== categoryFilterVal) return false;

        // Search text query
        if (searchQuery && !todo.text.toLowerCase().includes(searchQuery)) return false;

        return true;
      })
      .sort((a, b) => {
        // Sorting logic
        if (currentSort === 'created-desc') {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        if (currentSort === 'created-asc') {
          return new Date(a.createdAt) - new Date(b.createdAt);
        }
        if (currentSort === 'due-asc') {
          // Sort tasks with due dates first, then without
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        }
        if (currentSort === 'priority-desc') {
          const priorityWeight = { 'High': 3, 'Medium': 2, 'Low': 1 };
          const weightA = priorityWeight[a.priority] || 2;
          const weightB = priorityWeight[b.priority] || 2;
          return weightB - weightA;
        }
        return 0;
      });
  }

  function createTodoListItem(todo) {
    const li = document.createElement('li');
    li.className = `card border-0 shadow-sm glass-card todo-card priority-${todo.priority} ${todo.completed ? 'completed' : ''}`;
    li.dataset.id = todo.id;

    // Outer flex wrapper
    const cardBody = document.createElement('div');
    cardBody.className = 'card-body p-3 d-flex align-items-center justify-content-between gap-3';
    
    // Left content wrapper (checkbox + text + badges)
    const contentWrapper = document.createElement('div');
    contentWrapper.className = 'd-flex align-items-center gap-3 flex-grow-1 overflow-hidden';

    // Custom checkmark wrapper
    const label = document.createElement('label');
    label.className = 'todo-checkbox-wrapper';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => toggleTodo(todo.id));

    label.appendChild(checkbox);
    contentWrapper.appendChild(label);

    // Text & Badges detail column
    const detailsCol = document.createElement('div');
    detailsCol.className = 'd-flex flex-column gap-1 overflow-hidden';

    // Todo text
    const textSpan = document.createElement('span');
    textSpan.className = 'todo-text fw-medium text-wrap';
    textSpan.textContent = todo.text;
    detailsCol.appendChild(textSpan);

    // Badges & Date line
    const metaDiv = document.createElement('div');
    metaDiv.className = 'd-flex flex-wrap align-items-center gap-2 mt-1';

    // Category badge
    if (todo.category) {
      const catBadge = document.createElement('span');
      catBadge.className = 'badge badge-category px-2 py-1 small';
      catBadge.textContent = todo.category;
      metaDiv.appendChild(catBadge);
    }

    // Priority badge
    if (todo.priority) {
      const prioBadge = document.createElement('span');
      prioBadge.className = `badge badge-priority-${todo.priority} px-2 py-1 small`;
      prioBadge.textContent = `${todo.priority} Priority`;
      metaDiv.appendChild(prioBadge);
    }

    // Due Date Display
    if (todo.dueDate) {
      const dateIndicator = document.createElement('span');
      dateIndicator.className = 'date-indicator';
      
      const parsedDate = new Date(todo.dueDate + 'T00:00:00');
      const today = new Date();
      today.setHours(0,0,0,0);
      
      const diffTime = parsedDate - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      // Build formatted date string
      const options = { month: 'short', day: 'numeric' };
      const formattedDate = parsedDate.toLocaleDateString(undefined, options);

      // Icon calendar
      const calIcon = document.createElement('i');
      calIcon.className = 'bi bi-calendar3 me-1';
      dateIndicator.appendChild(calIcon);
      
      const dateText = document.createTextNode(formattedDate);
      dateIndicator.appendChild(dateText);

      if (!todo.completed) {
        if (diffDays < 0) {
          dateIndicator.classList.add('overdue');
          dateIndicator.title = 'Overdue!';
          const warnIcon = document.createElement('i');
          warnIcon.className = 'bi bi-exclamation-triangle-fill ms-1';
          dateIndicator.appendChild(warnIcon);
        } else if (diffDays === 0) {
          dateIndicator.classList.add('due-soon');
          dateIndicator.title = 'Due today';
          const infoText = document.createTextNode(' (Today)');
          dateIndicator.appendChild(infoText);
        } else if (diffDays === 1) {
          dateIndicator.classList.add('due-soon');
          const infoText = document.createTextNode(' (Tomorrow)');
          dateIndicator.appendChild(infoText);
        }
      }
      metaDiv.appendChild(dateIndicator);
    }

    detailsCol.appendChild(metaDiv);
    contentWrapper.appendChild(detailsCol);
    cardBody.appendChild(contentWrapper);

    // Right Action Buttons wrapper
    const actionsWrapper = document.createElement('div');
    actionsWrapper.className = 'd-flex align-items-center gap-1 flex-shrink-0';

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-action btn-action-edit';
    editBtn.title = 'Edit Task';
    editBtn.innerHTML = '<i class="bi bi-pencil"></i>';
    editBtn.addEventListener('click', () => openEditModal(todo.id));
    actionsWrapper.appendChild(editBtn);

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-action btn-action-delete';
    deleteBtn.title = 'Delete Task';
    deleteBtn.innerHTML = '<i class="bi bi-trash"></i>';
    deleteBtn.addEventListener('click', () => deleteTodoWithAnimation(todo.id, li));
    actionsWrapper.appendChild(deleteBtn);

    cardBody.appendChild(actionsWrapper);
    li.appendChild(cardBody);

    return li;
  }

  // --- STATS LOGIC ---
  function updateStats() {
    const totalCount = todos.length;
    const completedCount = todos.filter(t => t.completed).length;
    
    statTotal.textContent = totalCount;
    statCompleted.textContent = completedCount;
    
    let percentage = 0;
    if (totalCount > 0) {
      percentage = Math.round((completedCount / totalCount) * 100);
    }
    
    statPercent.textContent = `${percentage}%`;
    statProgress.style.width = `${percentage}%`;
    statProgress.setAttribute('aria-valuenow', percentage);
  }

  // --- TOAST NOTIFICATIONS ---
  function showToast(title, message, type = 'primary') {
    const toastId = 'toast_' + Date.now();
    
    // Choose icon and border based on toast type
    let iconClass = 'bi-info-circle';
    let typeBorder = 'border-primary';
    
    if (type === 'success') {
      iconClass = 'bi-check-circle-fill text-success';
      typeBorder = 'border-success';
    } else if (type === 'danger') {
      iconClass = 'bi-exclamation-octagon-fill text-danger';
      typeBorder = 'border-danger';
    } else if (type === 'warning') {
      iconClass = 'bi-exclamation-triangle-fill text-warning';
      typeBorder = 'border-warning';
    } else if (type === 'info') {
      iconClass = 'bi-info-circle-fill text-info';
      typeBorder = 'border-info';
    }

    const toastHTML = `
      <div id="${toastId}" class="toast align-items-center ${typeBorder} border-1" role="alert" aria-live="assertive" aria-atomic="true" data-bs-delay="4000">
        <div class="d-flex">
          <div class="toast-body d-flex gap-2 align-items-center">
            <i class="bi ${iconClass} fs-5"></i>
            <div>
              <strong class="d-block text-main">${title}</strong>
              <span class="small text-dim">${message}</span>
            </div>
          </div>
          <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
      </div>
    `;

    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    const toastEl = document.getElementById(toastId);
    
    if (typeof bootstrap !== 'undefined') {
      const bsToast = new bootstrap.Toast(toastEl);
      bsToast.show();

      // Clean up toast element from DOM after it's hidden
      toastEl.addEventListener('hidden.bs.toast', () => {
        toastEl.remove();
      });
    } else {
      // Fallback if bootstrap is not loaded
      setTimeout(() => {
        toastEl.remove();
      }, 4000);
    }
  }
});
