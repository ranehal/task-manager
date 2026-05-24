"use client";

import { useState, useEffect, useRef } from 'react';

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [isGrid, setIsGrid] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Drag and Drop State
  const [draggedIndex, setDraggedIndex] = useState(null);

  // Form states
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [assigned, setAssigned] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [start, setStart] = useState('');
  const [deadline, setDeadline] = useState('');
  
  // Description Mode: Text or List
  const [descMode, setDescMode] = useState('text'); // 'text' or 'list'
  const [description, setDescription] = useState('');
  const [listItems, setListItems] = useState(['']); // Start with one empty item for the list

  // Use refs to always have latest data for async callbacks/intervals
  const tasksRef = useRef([]);
  const logsRef = useRef([]);
  
  useEffect(() => {
    tasksRef.current = tasks;
    logsRef.current = logs;
  }, [tasks, logs]);

  useEffect(() => {
    // Hide welcome splash after 1 second
    setTimeout(() => setShowSplash(false), 1000);
    
    // Initial data load from CSV API
    fetchDB();

    // Check deadlines every 5 seconds for popup notifications
    const deadlineTimer = setInterval(checkDeadlines, 5000);
    
    // Trigger re-render every 10 seconds to update dynamic gradients
    const colorTimer = setInterval(() => setTasks(prev => [...prev]), 10000);

    return () => {
      clearInterval(deadlineTimer);
      clearInterval(colorTimer);
    };
  }, []);

  const fetchDB = async () => {
    try {
      const res = await fetch('/api/db');
      const data = await res.json();
      if (data.tasks) setTasks(data.tasks);
      if (data.logs) setLogs(data.logs);
    } catch(e) {
      console.error("Failed to load DB from CSV", e);
    }
  };

  const saveDB = async (updatedTasks, updatedLogs) => {
    try {
      await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: updatedTasks, logs: updatedLogs })
      });
    } catch(e) {
      console.error("Failed to save to CSV", e);
    }
  };

  const addLog = async (message) => {
    const time = new Date().toLocaleString();
    const newLog = `[${time}] ${message}`;
    const newLogs = [newLog, ...logsRef.current].slice(0, 50);
    setLogs(newLogs);
    saveDB(tasksRef.current, newLogs);
  };

  const saveTasks = (newTasks) => {
    setTasks(newTasks);
    saveDB(newTasks, logsRef.current);
  };

  const checkDeadlines = () => {
    const currentTasks = tasksRef.current;
    let updated = false;
    const now = new Date().getTime();

    const newTasks = currentTasks.map(task => {
      if (!task.completed && !task.notified) {
        const deadlineTime = new Date(task.deadline).getTime();
        if (!isNaN(deadlineTime) && now >= deadlineTime) {
          alert(`DEADLINE PASSED: ${task.title} (Assigned to ${task.assigned})`);
          task.notified = true;
          updated = true;
          addLog(`System notified deadline for: ${task.title} (Owner: ${task.owner}, Assigned to: ${task.assigned})`);
        }
      }
      return task;
    });

    if (updated) saveTasks(newTasks);
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    
    const finalDesc = descMode === 'list' 
      ? JSON.stringify(listItems.filter(i => i.trim() !== ''))
      : description;

    const newTask = {
      id: Date.now().toString(),
      title, owner, assigned, priority, start, deadline, 
      descMode,
      description: finalDesc,
      completed: false, notified: false
    };

    const newTasks = [...tasks, newTask];
    saveTasks(newTasks);
    addLog(`User ${owner} created task "${title}" assigned to ${assigned}`);
    
    // Reset form
    setTitle(''); setOwner(''); setAssigned(''); setPriority('Medium');
    setStart(''); setDeadline(''); setDescription(''); setListItems(['']); setDescMode('text');
    setModalVisible(false);
  };

  const deleteTask = (id) => {
    const task = tasks.find(t => t.id === id);
    const newTasks = tasks.filter(t => t.id !== id);
    saveTasks(newTasks);
    if (task) addLog(`User ${task.owner} deleted task "${task.title}"`);
  };

  const toggleComplete = (id) => {
    const newTasks = tasks.map(t => {
      if (t.id === id) {
        t.completed = !t.completed;
        addLog(`Task "${t.title}" marked as ${t.completed ? 'completed' : 'incomplete'} by user ${t.assigned}`);
      }
      return t;
    });
    saveTasks(newTasks);
  };

  const loadTestCases = () => {
    if (confirm("This will add 50 test task scenarios to your dashboard. Continue?")) {
      const testTasks = [];
      const now = new Date().getTime();
      const owners = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve'];
      const assignees = ['Frank', 'Grace', 'Heidi', 'Ivan', 'Judy'];
      const priorities = ['Low', 'Medium', 'High'];
      
      for (let i = 1; i <= 50; i++) {
        const isList = i % 2 === 0;
        const startOffset = (Math.random() * 14 - 7) * 24 * 60 * 60 * 1000;
        const duration = (Math.random() * 7 + 1) * 24 * 60 * 60 * 1000;
        const startTime = new Date(now + startOffset);
        const deadlineTime = new Date(startTime.getTime() + duration);
        
        const formatTime = (d) => {
          const pad = (n) => n.toString().padStart(2, '0');
          return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        };

        const listItems = [`Research requirement ${i}`, `Draft initial implementation ${i}`, `Review phase ${i}`];

        testTasks.push({
          id: (Date.now() + i).toString(),
          title: `Test Task Scenario ${i}`,
          owner: owners[i % owners.length],
          assigned: assignees[i % assignees.length],
          priority: priorities[i % priorities.length],
          start: formatTime(startTime),
          deadline: formatTime(deadlineTime),
          descMode: isList ? 'list' : 'text',
          description: isList ? JSON.stringify(listItems) : `Test description for scenario ${i}.`,
          completed: i % 5 === 0,
          notified: false
        });
      }
      
      const newTasks = [...tasks, ...testTasks];
      const time = new Date().toLocaleString();
      const newLog = `[${time}] System loaded 50 test case scenarios. Initiated by System Admin.`;
      const newLogs = [newLog, ...logs].slice(0, 50);
      
      setTasks(newTasks);
      setLogs(newLogs);
      saveDB(newTasks, newLogs);
    }
  };

  const handleDragStart = (index) => {
    setDraggedIndex(index);
  };

  const handleDrop = (index) => {
    if (draggedIndex !== null && draggedIndex !== index) {
      const newTasks = [...tasks];
      const temp = newTasks[draggedIndex];
      newTasks[draggedIndex] = newTasks[index];
      newTasks[index] = temp;
      saveTasks(newTasks);
      addLog(`Tasks rearranged via mouse drag-and-drop`);
    }
    setDraggedIndex(null);
  };

  const getCardColor = (task) => {
    if (task.completed) return '#8bc34a';
    const now = new Date().getTime();
    const st = new Date(task.start).getTime();
    const dl = new Date(task.deadline).getTime();
    if (isNaN(st) || isNaN(dl)) return '#ffffff';
    if (now < st) return '#ffffff';
    if (now > dl) return '#ffcdd2';
    const totalTime = dl - st;
    const timePassed = now - st;
    const percent = timePassed / totalTime;
    const r = Math.round(255 * percent);
    const g = Math.round(255 * (1 - percent));
    return `rgba(${r}, ${g}, 0, 0.4)`;
  };

  const renderDescription = (task) => {
    if (task.descMode === 'list') {
      let items = [];
      try { items = JSON.parse(task.description); } catch(e) {}
      return (
        <ul style={{ paddingLeft: '20px', marginTop: '5px' }}>
          {items.map((it, idx) => <li key={idx}>{it}</li>)}
        </ul>
      );
    }
    return <p style={{ fontStyle: 'italic', marginTop: '5px' }}>{task.description}</p>;
  };

  if (showSplash) {
    return <div id="welcome-screen"><h1>Welcome User!</h1><p>Loading your dashboard...</p></div>;
  }

  let displayTasks = [...tasks];
  if (!isGrid) {
    displayTasks.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  }

  return (
    <div className="app-container">
      <header>
        <h1>Task Manager</h1>
        <div className="controls">
          <button onClick={() => setModalVisible(true)}>Add Task</button>
          <button onClick={loadTestCases} style={{backgroundColor: '#ff9800'}}>Load 50 Test Cases</button>
          <button onClick={() => setIsGrid(!isGrid)}>
            {isGrid ? 'Switch to List View' : 'Switch to Grid View'}
          </button>
          <button onClick={() => window.open('/database.csv', '_blank')}>View raw CSV database</button>
        </div>
      </header>

      <main>
        <div className={isGrid ? 'grid-view' : 'list-view'}>
          {displayTasks.map((task, i) => {
            const origIndex = tasks.findIndex(t => t.id === task.id);
            return (
              <div 
                key={task.id} className="task-card"
                style={{ backgroundColor: getCardColor(task) }}
                draggable="true" onDragStart={() => handleDragStart(origIndex)}
                onDragOver={(e) => e.preventDefault()} onDrop={() => handleDrop(origIndex)}
              >
                <button className="delete-btn" onClick={() => deleteTask(task.id)}>X</button>
                <h3>{task.title}</h3>
                <p><strong>Owner:</strong> {task.owner} | <strong>Assigned to:</strong> {task.assigned}</p>
                <p><strong>Priority:</strong> {task.priority}</p>
                <p><strong>Start:</strong> {new Date(task.start).toLocaleString()}</p>
                <p><strong>Deadline:</strong> {new Date(task.deadline).toLocaleString()}</p>
                {renderDescription(task)}
                <button className={`big-complete-btn ${task.completed ? 'completed' : ''}`} onClick={() => toggleComplete(task.id)}>
                  {task.completed ? 'Undo Completion' : 'Mark Completed'}
                </button>
              </div>
            );
          })}
        </div>
      </main>

      <section id="activity-section">
        <h2>Recent Activity (Live CSV Database)</h2>
        <ul id="activity-list">
          {logs.map((log, i) => <li key={i}>{log}</li>)}
        </ul>
      </section>

      {modalVisible && (
        <div className="modal">
          <div className="modal-content">
            <span className="close-btn" onClick={() => setModalVisible(false)}>&times;</span>
            <h2>Create New Task</h2>
            <form onSubmit={handleAddTask}>
              <label>Title:</label>
              <input type="text" required value={title} onChange={e => setTitle(e.target.value)} />
              <label>Owner:</label>
              <input type="text" required value={owner} onChange={e => setOwner(e.target.value)} />
              <label>Assigned To:</label>
              <input type="text" required value={assigned} onChange={e => setAssigned(e.target.value)} />
              <label>Priority:</label>
              <select value={priority} onChange={e => setPriority(e.target.value)}><option>Low</option><option>Medium</option><option>High</option></select>
              <label>Start Date & Time:</label>
              <input type="datetime-local" required value={start} onChange={e => setStart(e.target.value)} />
              <label>Deadline Date & Time:</label>
              <input type="datetime-local" required value={deadline} onChange={e => setDeadline(e.target.value)} />
              <label>Description Mode:</label>
              <select value={descMode} onChange={e => setDescMode(e.target.value)}><option value="text">Notepad / Plain Text</option><option value="list">Checklist / Bullet List</option></select>
              {descMode === 'text' ? (
                <><label>Notepad Content:</label><textarea rows="3" required value={description} onChange={e => setDescription(e.target.value)}></textarea></>
              ) : (
                <><label>List Items:</label>
                  {listItems.map((item, idx) => (
                    <input key={idx} type="text" placeholder={`Item ${idx + 1}`} required={idx === 0} value={item} onChange={e => {
                      const newItems = [...listItems]; newItems[idx] = e.target.value; setListItems(newItems);
                    }} />
                  ))}
                  <button type="button" onClick={() => setListItems([...listItems, ''])} style={{marginTop: '5px', padding: '5px'}}>+ Add Another Item</button>
                </>
              )}
              <button type="submit" className="submit-btn">Save Task</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}