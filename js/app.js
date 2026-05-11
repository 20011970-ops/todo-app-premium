/**
 * Todo App Logic
 */

// State
let todos = JSON.parse(localStorage.getItem('todos')) || [];
let currentFilter = 'all';
let currentSort = 'newest';
let searchQuery = '';
let deleteTargetId = null;

// DOM Elements
const todoList = document.getElementById('todo-list');
const todoForm = document.getElementById('todo-form');
const modalOverlay = document.getElementById('modal-overlay');
const deleteOverlay = document.getElementById('delete-overlay');
const emptyState = document.getElementById('empty-state');
const filterTitle = document.getElementById('filter-title');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const btnOpenModal = document.getElementById('btn-open-modal');
const btnCloseModal = document.getElementById('modal-close');
const btnCancelModal = document.getElementById('btn-cancel');
const btnClearDone = document.getElementById('btn-clear-done');
const btnDeleteConfirm = document.getElementById('delete-confirm');
const btnDeleteCancel = document.getElementById('delete-cancel');
const charCount = document.getElementById('char-count');
const inputTitle = document.getElementById('input-title');
const categoryChips = document.getElementById('category-chips');
const inputCategory = document.getElementById('input-category');

// Initial Render
render();

// --- Functions ---

function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
}

function updateStats() {
    const total = todos.length;
    const active = todos.filter(t => !t.completed).length;
    const completed = total - active;
    const high = todos.filter(t => t.priority === 'high' && !t.completed).length;

    // Badges in sidebar
    document.getElementById('badge-all').textContent = total;
    document.getElementById('badge-active').textContent = active;
    document.getElementById('badge-completed').textContent = completed;

    // Stat cards
    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-active').textContent = active;
    document.getElementById('stat-completed').textContent = completed;
    document.getElementById('stat-high').textContent = high;

    // Progress bar
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    document.getElementById('progress-percent').textContent = `${percent}%`;
    document.getElementById('progress-fill').style.width = `${percent}%`;
}

function render() {
    let filtered = [...todos];

    // Filter by status/priority
    if (currentFilter === 'active') {
        filtered = filtered.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filtered = filtered.filter(t => t.completed);
    } else if (['high', 'medium', 'low'].includes(currentFilter)) {
        filtered = filtered.filter(t => t.priority === currentFilter);
    }

    // Filter by search
    if (searchQuery) {
        filtered = filtered.filter(t => 
            t.title.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }

    // Sort
    const priorityMap = { high: 3, medium: 2, low: 1 };
    filtered.sort((a, b) => {
        if (currentSort === 'newest') return b.createdAt - a.createdAt;
        if (currentSort === 'oldest') return a.createdAt - b.createdAt;
        if (currentSort === 'priority') return priorityMap[b.priority] - priorityMap[a.priority];
        if (currentSort === 'alpha') return a.title.localeCompare(b.title);
        return 0;
    });

    // Clear and render
    todoList.innerHTML = '';
    
    if (filtered.length === 0) {
        emptyState.hidden = false;
    } else {
        emptyState.hidden = true;
        filtered.forEach(todo => {
            const li = document.createElement('li');
            li.className = `todo-item ${todo.priority} ${todo.completed ? 'completed' : ''}`;
            li.innerHTML = `
                <div class="todo-checkbox" onclick="toggleTodo('${todo.id}')">
                    ${todo.completed ? '<i class="fa-solid fa-check"></i>' : ''}
                </div>
                <div class="todo-content">
                    <div class="todo-title">${todo.title}</div>
                    <div class="todo-meta">
                        ${todo.category ? `<span class="meta-item category-tag">${todo.category}</span>` : ''}
                        ${todo.dueDate ? `
                            <span class="meta-item">
                                <i class="fa-regular fa-calendar"></i> ${todo.dueDate}
                            </span>
                        ` : ''}
                        <span class="meta-item">
                            <i class="fa-solid fa-circle priority-${todo.priority}"></i> 
                            ${todo.priority === 'high' ? '높음' : todo.priority === 'medium' ? '보통' : '낮음'}
                        </span>
                    </div>
                </div>
                <div class="todo-actions">
                    <button class="btn-action" onclick="openEditModal('${todo.id}')" title="수정">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn-action delete" onclick="confirmDelete('${todo.id}')" title="삭제">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;
            todoList.appendChild(li);
        });
    }

    updateStats();
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-exclamation-circle';
    
    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- Event Handlers ---

function toggleTodo(id) {
    todos = todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    saveTodos();
    render();
}

function confirmDelete(id) {
    deleteTargetId = id;
    deleteOverlay.hidden = false;
}

btnDeleteConfirm.addEventListener('click', () => {
    if (deleteTargetId) {
        todos = todos.filter(t => t.id !== deleteTargetId);
        saveTodos();
        render();
        showToast('할 일이 삭제되었습니다.', 'success');
        deleteOverlay.hidden = true;
        deleteTargetId = null;
    }
});

btnDeleteCancel.addEventListener('click', () => {
    deleteOverlay.hidden = true;
    deleteTargetId = null;
});

function openEditModal(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    document.getElementById('modal-title').textContent = '할 일 수정';
    document.getElementById('edit-id').value = todo.id;
    document.getElementById('input-title').value = todo.title;
    document.getElementById('input-priority').value = todo.priority;
    document.getElementById('input-due').value = todo.dueDate || '';
    document.getElementById('input-category').value = todo.category || '';
    
    // Update chips
    document.querySelectorAll('.chip').forEach(c => {
        c.classList.toggle('active', c.dataset.value === (todo.category || ''));
    });
    
    document.getElementById('btn-submit').innerHTML = '<i class="fa-solid fa-check"></i> 수정하기';
    modalOverlay.hidden = false;
    inputTitle.focus();
}

btnOpenModal.addEventListener('click', () => {
    document.getElementById('modal-title').textContent = '새 할 일 추가';
    todoForm.reset();
    document.getElementById('edit-id').value = '';
    document.getElementById('input-category').value = '';
    document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c.dataset.value === ''));
    document.getElementById('btn-submit').innerHTML = '<i class="fa-solid fa-plus"></i> 추가하기';
    modalOverlay.hidden = false;
    inputTitle.focus();
});

function closeModal() {
    modalOverlay.hidden = true;
}

btnCloseModal.addEventListener('click', closeModal);
btnCancelModal.addEventListener('click', closeModal);

todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const id = document.getElementById('edit-id').value;
    const title = document.getElementById('input-title').value.trim();
    const priority = document.getElementById('input-priority').value;
    const dueDate = document.getElementById('input-due').value;
    const category = document.getElementById('input-category').value;

    if (!title) {
        showToast('내용을 입력해주세요.', 'error');
        return;
    }

    if (id) {
        // Edit
        todos = todos.map(t => t.id === id ? { 
            ...t, title, priority, dueDate, category 
        } : t);
        showToast('할 일이 수정되었습니다.');
    } else {
        // Add
        const newTodo = {
            id: Date.now().toString(),
            title,
            priority,
            dueDate,
            category,
            completed: false,
            createdAt: Date.now()
        };
        todos.push(newTodo);
        showToast('새 할 일이 추가되었습니다.');
    }

    saveTodos();
    render();
    closeModal();
});

// Filter Buttons
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        currentFilter = btn.dataset.filter;
        
        // Update Title
        const names = {
            all: '전체 할 일',
            active: '진행 중인 할 일',
            completed: '완료된 할 일',
            high: '높은 우선순위',
            medium: '보통 우선순위',
            low: '낮은 우선순위'
        };
        filterTitle.textContent = names[currentFilter] || '할 일 목록';
        
        render();
    });
});

// Search
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    render();
});

// Sort
sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    render();
});

// Clear Done
btnClearDone.addEventListener('click', () => {
    const doneCount = todos.filter(t => t.completed).length;
    if (doneCount === 0) {
        showToast('완료된 항목이 없습니다.', 'error');
        return;
    }
    todos = todos.filter(t => !t.completed);
    saveTodos();
    render();
    showToast(`${doneCount}개의 항목을 삭제했습니다.`);
});

// Char count
inputTitle.addEventListener('input', (e) => {
    charCount.textContent = `${e.target.value.length} / 100`;
});

// Category Chips
categoryChips.addEventListener('click', (e) => {
    if (e.target.classList.contains('chip')) {
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        e.target.classList.add('active');
        inputCategory.value = e.target.dataset.value;
    }
});

// Close modal on escape
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        modalOverlay.hidden = true;
        deleteOverlay.hidden = true;
    }
});
