class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.selectedCategory = 'all';
        this.searchQuery = '';
        this.editingTask = null;
        
        this.categories = {
            work: { name: 'کار', color: '#8B5CF6' },
            personal: { name: 'شخصی', color: '#10B981' },
            shopping: { name: 'خرید', color: '#F59E0B' },
            health: { name: 'سلامتی', color: '#DB2777' }
        };

        this.init();
    }

    init() {
        this.bindEvents();
        this.render();
        this.updateCounts();
    }

    bindEvents() {
        document.getElementById('filterNav').addEventListener('click', e => {
            if (e.target.closest('[data-filter]')) {
                this.setFilter(e.target.closest('[data-filter]').dataset.filter);
            }
        });

        document.getElementById('categoryNav').addEventListener('click', e => {
            if (e.target.closest('[data-category]')) {
                this.setCategory(e.target.closest('[data-category]').dataset.category);
            }
        });

        document.getElementById('searchInput').addEventListener('input', e => {
            this.searchQuery = e.target.value;
            this.render();
        });

        document.getElementById('newTaskBtn').addEventListener('click', () => this.openTaskModal());
        document.getElementById('closeModalBtn')?.addEventListener('click', () => this.closeTaskModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeTaskModal());
        document.getElementById('taskForm').addEventListener('submit', e => {
            e.preventDefault();
            this.handleTaskSubmit();
        });

        document.getElementById('clearCompletedBtn')?.addEventListener('click', () => this.clearCompleted());
        document.getElementById('taskModal').addEventListener('click', e => {
            if (e.target === document.getElementById('taskModal')) this.closeTaskModal();
        });
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    loadTasks() {
        const saved = localStorage.getItem('tasks');
        return saved ? JSON.parse(saved) : [];
    }

    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    setFilter(filter) {
        this.currentFilter = filter;
        this.updateActiveFilter();
        this.render();
        this.updatePageTitle();
    }

    setCategory(category) {
        this.selectedCategory = category;
        this.updateActiveCategory();
        this.render();
    }

    updateActiveFilter() {
        document.querySelectorAll('[data-filter]').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-filter="${this.currentFilter}"]`).classList.add('active');
    }

    updateActiveCategory() {
        document.querySelectorAll('[data-category]').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-category="${this.selectedCategory}"]`).classList.add('active');
    }

    updatePageTitle() {
        const titles = {
            all: 'تمام تسک‌ها',
            active: 'تسک‌های در حال انجام',
            completed: 'تسک‌های انجام شده'
        };
        document.getElementById('pageTitle').textContent = titles[this.currentFilter] || 'تمام تسک‌ها';
    }

    updateCounts() {
        const counts = {
            all: this.tasks.length,
            active: this.tasks.filter(t => !t.completed).length,
            completed: this.tasks.filter(t => t.completed).length
        };

        Object.keys(counts).forEach(key => {
            const el = document.getElementById(`count-${key}`);
            if (el) el.textContent = counts[key];
        });

        const clearBtn = document.getElementById('clearCompletedBtn');
        if (clearBtn) {
            if (counts.completed > 0) {
                clearBtn.style.display = 'flex';
                clearBtn.textContent = `پاک کردن انجام شده‌ها (${counts.completed})`;
            } else {
                clearBtn.style.display = 'none';
            }
        }
    }

    getFilteredTasks() {
        let filtered = [...this.tasks];

        if (this.currentFilter === 'active') filtered = filtered.filter(t => !t.completed);
        if (this.currentFilter === 'completed') filtered = filtered.filter(t => t.completed);

        if (this.selectedCategory !== 'all') filtered = filtered.filter(t => t.category === this.selectedCategory);

        if (this.searchQuery.trim()) {
            const q = this.searchQuery.toLowerCase().trim();
            filtered = filtered.filter(t => t.title.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q)));
        }

        return filtered.sort((a,b)=>{
            if(a.completed!==b.completed) return a.completed?1:-1;
            const priorityOrder = {high:3, medium:2, low:1};
            const diff = priorityOrder[b.priority]-priorityOrder[a.priority];
            if(diff!==0) return diff;
            return new Date(b.createdAt)-new Date(a.createdAt);
        });
    }

    render() {
        const filteredTasks = this.getFilteredTasks();
        const taskList = document.getElementById('taskList');
        const emptyState = document.getElementById('emptyState');

        if (filteredTasks.length === 0) {
            taskList.style.display = 'none';
            emptyState.style.display = 'block';
            const messages = {
                all: 'اولین تسک خودت را بساز!',
                active: 'هیچ تسک فعالی وجود ندارد.',
                completed: 'هیچ تسک انجام شده‌ای نداریم.'
            };
            document.getElementById('emptyMessage').textContent = messages[this.currentFilter] || 'تسکی پیدا نشد!';
        } else {
            taskList.style.display = 'block';
            emptyState.style.display = 'none';
            taskList.innerHTML = filteredTasks.map(t => this.renderTask(t)).join('');
        }
        this.updateCounts();
    }

    renderTask(task) {
        const cat = this.categories[task.category];
        const priorityClass = `priority-${task.priority}`;
        return `
            <div class="task-item p-4 bg-white border rounded shadow-sm ${task.completed?'opacity-75':''}">
                <div class="flex items-start gap-3">
                    <button onclick="taskManager.toggleComplete('${task.id}')" class="mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center ${task.completed?'bg-green-500 border-green-500 text-white':'border-gray-300'}">
                        ${task.completed?'<i class="fas fa-check text-xs"></i>':''}
                    </button>
                    <div class="flex-1 min-w-0">
                        <div class="flex justify-between items-start">
                            <div class="flex-1">
                                <h3 class="${task.completed?'line-through text-gray-500':''} font-medium text-gray-900">${task.title}</h3>
                                ${task.description?`<p class="${task.completed?'line-through':''} text-sm text-gray-600 mt-1">${task.description}</p>`:''}
                            </div>
                            <div class="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onclick="taskManager.editTask('${task.id}')" class="p-1 text-gray-400 hover:text-purple-600"><i class="fas fa-edit w-4 h-4"></i></button>
                                <button onclick="taskManager.deleteTask('${task.id}')" class="p-1 text-gray-400 hover:text-red-600"><i class="fas fa-trash w-4 h-4"></i></button>
                            </div>
                        </div>
                        <div class="flex items-center gap-2 mt-2 text-xs text-gray-600">
                            <span class="flex items-center gap-1"><span class="category-dot" style="background-color:${cat.color}"></span>${cat.name}</span>
                            <span class="px-2 py-1 rounded border ${priorityClass} flex items-center gap-1"><i class="fas fa-flag w-3 h-3"></i>${task.priority}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    openTaskModal(task=null) {
        this.editingTask = task;
        const modal = document.getElementById('taskModal');
        const form = document.getElementById('taskForm');
        form.reset();
        if(task){
            document.getElementById('modalTitle').textContent='ویرایش تسک';
            document.getElementById('submitBtn').textContent='بروزرسانی';
            document.getElementById('taskTitle').value=task.title;
            document.getElementById('taskDescription').value=task.description||'';
            document.getElementById('taskPriority').value=task.priority;
            document.getElementById('taskCategory').value=task.category;
            document.getElementById('taskDueDate').value=task.dueDate||'';
        } else {
            document.getElementById('modalTitle').textContent='تسک جدید';
            document.getElementById('submitBtn').textContent='ایجاد تسک';
        }
        modal.style.display='flex';
        document.getElementById('taskTitle').focus();
    }

    closeTaskModal() {
        document.getElementById('taskModal').style.display='none';
        this.editingTask=null;
    }

    handleTaskSubmit() {
        const title=document.getElementById('taskTitle').value.trim();
        if(!title) return;
        const taskData={
            title,
            description:document.getElementById('taskDescription').value.trim()||null,
            priority:document.getElementById('taskPriority').value,
            category:document.getElementById('taskCategory').value,
            dueDate:document.getElementById('taskDueDate').value||null,
            completed:false
        };
        if(this.editingTask){
            const index=this.tasks.findIndex(t=>t.id===this.editingTask.id);
            if(index!==-1) this.tasks[index]={...this.editingTask,...taskData,updatedAt:new Date().toISOString()};
        } else {
            const newTask={id:this.generateId(),...taskData,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
            this.tasks.unshift(newTask);
        }
        this.saveTasks();
        this.render();
        this.closeTaskModal();
    }

    toggleComplete(id){
        const task=this.tasks.find(t=>t.id===id);
        if(task){task.completed=!task.completed;task.updatedAt=new Date().toISOString();this.saveTasks();this.render();}
    }

    editTask(id){const task=this.tasks.find(t=>t.id===id);if(task)this.openTaskModal(task);}
    deleteTask(id){if(confirm('آیا از حذف این تسک مطمئن هستید؟')){this.tasks=this.tasks.filter(t=>t.id!==id);this.saveTasks();this.render();}}
    clearCompleted(){if(confirm('آیا از پاک کردن تمام تسک‌های انجام شده مطمئن هستید؟')){this.tasks=this.tasks.filter(t=>!t.completed);this.saveTasks();this.render();}}
}

const taskManager=new TaskManager();

if(taskManager.tasks.length===0){
    const sampleTasks=[
        {id:'sample1',title:'ارائه پروژه',description:'تهیه و ارسال پروپوزال',priority:'high',category:'work',dueDate:null,completed:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
        {id:'sample2',title:'خرید روزانه',description:'شیر، نان، تخم مرغ',priority:'medium',category:'shopping',dueDate:null,completed:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
        {id:'sample3',title:'پیگیری سلامتی',description:'ویزیت دکتر و چکاپ',priority:'low',category:'health',dueDate:null,completed:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}
    ];
    taskManager.tasks=sampleTasks;
    taskManager.saveTasks();
    taskManager.render();
}
