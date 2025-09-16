import React, { useState, useReducer, useContext, createContext, useMemo, useCallback, useRef, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Moon, Sun, Filter } from 'lucide-react';

// Theme Context
const ThemeContext = createContext();

const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem('theme', JSON.stringify(isDark));
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    setIsDark(prev => !prev);
  }, []);

  const theme = {
    isDark,
    toggleTheme,
    colors: {
      bg: isDark ? 'bg-gray-900' : 'bg-gray-50',
      cardBg: isDark ? 'bg-gray-800' : 'bg-white',
      text: isDark ? 'text-white' : 'text-gray-900',
      textSecondary: isDark ? 'text-gray-300' : 'text-gray-600',
      border: isDark ? 'border-gray-700' : 'border-gray-200',
      input: isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300',
      button: isDark ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-500 hover:bg-blue-600'
    }
  };

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};

// Task Reducer
const taskReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_TASK':
      return [...state, { ...action.payload, id: Date.now() }];
    case 'UPDATE_TASK':
      return state.map(task => 
        task.id === action.payload.id ? { ...task, ...action.payload.updates } : task
      );
    case 'DELETE_TASK':
      return state.filter(task => task.id !== action.payload);
    case 'LOAD_TASKS':
      return action.payload;
    default:
      return state;
  }
};

// Custom hook for localStorage persistence
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return initialValue;
    }
  });

  const setValue = useCallback((value) => {
    try {
      setStoredValue(value);
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Error writing to localStorage:', error);
    }
  }, [key]);

  return [storedValue, setValue];
};

// TaskForm Component
const TaskForm = ({ onAddTask, editingTask, onUpdateTask, onCancelEdit }) => {
  const theme = useContext(ThemeContext);
  const [title, setTitle] = useState(editingTask?.title || '');
  const [status, setStatus] = useState(editingTask?.status || 'todo');
  const titleInputRef = useRef(null);

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setStatus(editingTask.status);
    }
    titleInputRef.current?.focus();
  }, [editingTask]);

  const handleSubmit = useCallback((e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!title.trim()) return;

    const taskData = {
      title: title.trim(),
      status,
      createdAt: editingTask?.createdAt || new Date().toISOString()
    };

    if (editingTask) {
      onUpdateTask(editingTask.id, taskData);
    } else {
      onAddTask(taskData);
      setTimeout(() => {
        setTitle('');
        setStatus('todo');
      }, 50);
    }
  }, [title, status, editingTask, onAddTask, onUpdateTask]);

  const handleCancel = useCallback(() => {
    setTitle('');
    setStatus('todo');
    onCancelEdit();
  }, [onCancelEdit]);

  return (
    <div className={`${theme.colors.cardBg} p-6 rounded-lg shadow-lg border ${theme.colors.border}`}>
      <h2 className={`text-xl font-semibold ${theme.colors.text} mb-4`}>
        {editingTask ? 'Edit Task' : 'Add New Task'}
      </h2>
      
      <div className="space-y-4">
        <div>
          <label className={`block text-sm font-medium ${theme.colors.text} mb-2`}>
            Title
          </label>
          <input
            ref={titleInputRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${theme.colors.input} ${theme.colors.text}`}
            placeholder="Enter task title..."
            required
          />
        </div>

        <div>
          <label className={`block text-sm font-medium ${theme.colors.text} mb-2`}>
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${theme.colors.input} ${theme.colors.text}`}
          >
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleSubmit}
            className={`flex-1 ${theme.colors.button} text-white px-4 py-2 rounded-md hover:shadow-md transition-all duration-200 flex items-center justify-center gap-2`}
          >
            <Plus size={16} />
            {editingTask ? 'Update Task' : 'Add Task'}
          </button>
          
          {editingTask && (
            <button
              onClick={handleCancel}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// TaskItem Component
const TaskItem = React.memo(({ task, onEdit, onDelete, onToggleStatus }) => {
  const theme = useContext(ThemeContext);
  
  const statusColors = {
    todo: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'in-progress': 'bg-blue-100 text-blue-800 border-blue-200',
    completed: 'bg-green-100 text-green-800 border-green-200'
  };

  const statusLabels = {
    todo: 'To Do',
    'in-progress': 'In Progress',
    completed: 'Completed'
  };

  if (theme.isDark) {
    statusColors.todo = 'bg-yellow-900 text-yellow-200 border-yellow-700';
    statusColors['in-progress'] = 'bg-blue-900 text-blue-200 border-blue-700';
    statusColors.completed = 'bg-green-900 text-green-200 border-green-700';
  }

  const handleEdit = useCallback(() => onEdit(task), [onEdit, task]);
  const handleDelete = useCallback(() => onDelete(task.id), [onDelete, task.id]);
  const handleToggle = useCallback(() => onToggleStatus(task), [onToggleStatus, task]);

  return (
    <div className={`${theme.colors.cardBg} p-4 rounded-lg shadow border ${theme.colors.border} hover:shadow-md transition-all duration-200 transform hover:scale-[1.01]`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h3 className={`font-medium ${theme.colors.text} ${task.status === 'completed' ? 'line-through opacity-75' : ''}`}>
            {task.title}
          </h3>
          <div className="flex items-center gap-2 mt-2">
            <span className={`px-2 py-1 text-xs rounded-full border ${statusColors[task.status]}`}>
              {statusLabels[task.status]}
            </span>
            <span className={`text-xs ${theme.colors.textSecondary}`}>
              {new Date(task.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2 ml-4">
          <button
            onClick={handleToggle}
            className={`p-1 rounded hover:bg-gray-200 ${theme.isDark ? 'hover:bg-gray-700' : ''} transition-colors`}
            title="Toggle status"
          >
            <span className={`text-xs ${theme.colors.textSecondary}`}>
              {task.status === 'completed' ? '↶' : '✓'}
            </span>
          </button>
          
          <button
            onClick={handleEdit}
            className={`p-1 rounded hover:bg-gray-200 ${theme.isDark ? 'hover:bg-gray-700' : ''} transition-colors`}
            title="Edit task"
          >
            <Edit2 size={14} className={theme.colors.textSecondary} />
          </button>
          
          <button
            onClick={handleDelete}
            className={`p-1 rounded hover:bg-red-100 ${theme.isDark ? 'hover:bg-red-900' : ''} transition-colors`}
            title="Delete task"
          >
            <Trash2 size={14} className="text-red-500" />
          </button>
        </div>
      </div>
    </div>
  );
});

// SearchAndFilter Component
const SearchAndFilter = ({ searchTerm, onSearchChange, filterStatus, onFilterChange }) => {
  const theme = useContext(ThemeContext);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="flex flex-col sm:flex-row gap-4 mb-6">
      <div className="flex-1 relative">
        <Search size={16} className={`absolute left-3 top-3 ${theme.colors.textSecondary}`} />
        <input
          ref={searchInputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search tasks... (Ctrl+K)"
          className={`w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${theme.colors.input} ${theme.colors.text}`}
        />
      </div>
      
      <div className="relative">
        <Filter size={16} className={`absolute left-3 top-3 ${theme.colors.textSecondary}`} />
        <select
          value={filterStatus}
          onChange={(e) => onFilterChange(e.target.value)}
          className={`pl-10 pr-8 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${theme.colors.input} ${theme.colors.text} min-w-[140px]`}
        >
          <option value="all">All Tasks</option>
          <option value="todo">To Do</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>
    </div>
  );
};

// Main TaskManager Component
const TaskManager = () => {
  const theme = useContext(ThemeContext);
  
  const [tasks, dispatch] = useReducer(taskReducer, []);
  const [editingTask, setEditingTask] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [persistedTasks, setPersistedTasks] = useLocalStorage('tasks', []);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    dispatch({ type: 'LOAD_TASKS', payload: persistedTasks });
  }, [persistedTasks]);

  useEffect(() => {
    if (tasks.length > 0 || persistedTasks.length > 0) {
      setPersistedTasks(tasks);
    }
  }, [tasks, setPersistedTasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter = filterStatus === 'all' || task.status === filterStatus;
      return matchesSearch && matchesFilter;
    });
  }, [tasks, searchTerm, filterStatus]);

  const taskStats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(task => task.status === 'completed').length;
    const inProgress = tasks.filter(task => task.status === 'in-progress').length;
    const todo = tasks.filter(task => task.status === 'todo').length;
    
    return { total, completed, inProgress, todo };
  }, [tasks]);

  const handleAddTask = useCallback((taskData) => {
    setIsLoading(true);
    requestAnimationFrame(() => {
      dispatch({ type: 'ADD_TASK', payload: taskData });
      setIsLoading(false);
    });
  }, []);

  const handleUpdateTask = useCallback((id, updates) => {
    dispatch({ type: 'UPDATE_TASK', payload: { id, updates } });
    setEditingTask(null);
  }, []);

  const handleDeleteTask = useCallback((id) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      dispatch({ type: 'DELETE_TASK', payload: id });
      if (editingTask?.id === id) {
        setEditingTask(null);
      }
    }
  }, [editingTask]);

  const handleEditTask = useCallback((task) => {
    setEditingTask(task);
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingTask(null);
  }, []);

  const handleToggleStatus = useCallback((task) => {
    const nextStatus = {
      'todo': 'in-progress',
      'in-progress': 'completed',
      'completed': 'todo'
    };
    
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: task.id,
        updates: { status: nextStatus[task.status] }
      }
    });
  }, []);

  return (
    <div className={`min-h-screen transition-colors duration-200 ${theme.colors.bg}`}>
      <div className="max-w-4xl mx-auto p-6">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className={`text-3xl font-bold ${theme.colors.text}`}>Task Manager</h1>
            <p className={`${theme.colors.textSecondary} mt-1`}>
              Organize your tasks efficiently
            </p>
          </div>
          
          <button
            onClick={theme.toggleTheme}
            className={`p-2 rounded-lg border ${theme.colors.border} ${theme.colors.cardBg} hover:shadow-md transition-all duration-200`}
            title={`Switch to ${theme.isDark ? 'light' : 'dark'} mode`}
          >
            {theme.isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total', value: taskStats.total, color: 'text-gray-600' },
            { label: 'To Do', value: taskStats.todo, color: 'text-yellow-600' },
            { label: 'In Progress', value: taskStats.inProgress, color: 'text-blue-600' },
            { label: 'Completed', value: taskStats.completed, color: 'text-green-600' }
          ].map((stat) => (
            <div key={stat.label} className={`${theme.colors.cardBg} p-4 rounded-lg border ${theme.colors.border} text-center`}>
              <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
              <div className={`text-sm ${theme.colors.textSecondary}`}>{stat.label}</div>
            </div>
          ))}
        </div>

        <TaskForm
          onAddTask={handleAddTask}
          editingTask={editingTask}
          onUpdateTask={handleUpdateTask}
          onCancelEdit={handleCancelEdit}
        />

        <div className="mt-8">
          <SearchAndFilter
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            filterStatus={filterStatus}
            onFilterChange={setFilterStatus}
          />
        </div>

        <div className="space-y-3">
          {isLoading && (
            <div className={`${theme.colors.cardBg} p-4 rounded-lg border ${theme.colors.border} animate-pulse`}>
              <div className={`h-4 ${theme.colors.border} bg-current opacity-20 rounded mb-2`}></div>
              <div className={`h-3 ${theme.colors.border} bg-current opacity-20 rounded w-1/2`}></div>
            </div>
          )}
          {filteredTasks.length > 0 ? (
            filteredTasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                onEdit={handleEditTask}
                onDelete={handleDeleteTask}
                onToggleStatus={handleToggleStatus}
              />
            ))
          ) : !isLoading ? (
            <div className={`${theme.colors.cardBg} p-8 rounded-lg border ${theme.colors.border} text-center`}>
              <p className={theme.colors.textSecondary}>
                {tasks.length === 0 
                  ? "No tasks yet. Create your first task above!" 
                  : "No tasks match your search criteria."
                }
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

// Main App Component
const App = () => {
  return (
    <ThemeProvider>
      <TaskManager />
    </ThemeProvider>
  );
};

export default App;