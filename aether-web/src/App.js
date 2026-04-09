import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [files, setFiles] = useState([
    { id: 1, name: 'main.py', language: 'python', content: 'a = 15\nb = 25\nprint(a + b)' }
  ]);
  const [activeFileId, setActiveFileId] = useState(1);

  // The 5 Pipeline Outputs
  const [baseHexFile, setBaseHexFile] = useState('// Actual Hex Code...');
  const [keyFile, setKeyFile] = useState('// Generator Key...');
  const [mutatedHexFile, setMutatedHexFile] = useState('// Random Hex Code...');
  const [binFile, setBinFile] = useState('// Random Binary Code...');
  const [consoleOut, setConsoleOut] = useState('// Terminal output...');

  // --- UI RESIZER STATES ---
  const [panelHeight, setPanelHeight] = useState(35); // Bottom terminal height
  const [sidebarWidth, setSidebarWidth] = useState(250); // Left explorer width

  const activeFile = files.find(f => f.id === activeFileId);

  const handleNewFile = () => {
    const fileName = prompt("Enter file name (e.g., script.py, app.cpp):");
    if (!fileName) return;

    let lang = 'aether';
    if (fileName.endsWith('.py')) lang = 'python';
    if (fileName.endsWith('.cpp')) lang = 'cpp';

    const newFile = {
      id: Date.now(),
      name: fileName,
      language: lang,
      content: '// Start coding here...'
    };
    
    setFiles([...files, newFile]);
    setActiveFileId(newFile.id);
  };

  const handleDeleteFile = (id, e) => {
    e.stopPropagation();
    if (files.length === 1) {
      alert("You must keep at least one file open.");
      return;
    }
    const updatedFiles = files.filter(f => f.id !== id);
    setFiles(updatedFiles);
    
    if (activeFileId === id) {
      setActiveFileId(updatedFiles[0].id);
    }
  };

  const handleClearTerminal = () => {
    setConsoleOut('// Terminal output cleared...');
  };

  const handleEditorChange = (e) => {
    const updatedFiles = files.map(f => 
      f.id === activeFileId ? { ...f, content: e.target.value } : f
    );
    setFiles(updatedFiles);
  };

  const handleCompile = async () => {
    try {
        setConsoleOut("Executing code...");
        
        const response = await axios.post('http://localhost:5000/compile', {
            source_code: activeFile.content,
            language: activeFile.language
        });
        
        setBaseHexFile(response.data.base_hex);
        setKeyFile(response.data.key_file);
        setMutatedHexFile(response.data.mutated_hex);
        setBinFile(response.data.bin_file);
        setConsoleOut(response.data.output);
        
    } catch (error) {
        setConsoleOut("[!] Connection Error. Is the Python server running?");
    }
  };

  // --- TERMINAL RESIZER (Vertical Drag) ---
  const startTerminalResizing = (mouseDownEvent) => {
    mouseDownEvent.preventDefault();
    const handleMouseMove = (mouseMoveEvent) => {
      const newHeight = ((window.innerHeight - mouseMoveEvent.clientY) / window.innerHeight) * 100;
      if (newHeight > 10 && newHeight < 85) { 
        setPanelHeight(newHeight);
      }
    };
    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // --- NEW: SIDEBAR RESIZER (Horizontal Drag) ---
  const startSidebarResizing = (mouseDownEvent) => {
    mouseDownEvent.preventDefault();
    const handleMouseMove = (mouseMoveEvent) => {
      const newWidth = mouseMoveEvent.clientX;
      if (newWidth > 150 && newWidth < 600) { // Keep sidebar between 150px and 600px
        setSidebarWidth(newWidth);
      }
    };
    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <div className="app-container">
      {/* NEW: THE TOP TITLE BAR */}
      <header className="app-header">
        <span className="app-logo">⚡</span> AETHER COMPILER
      </header>

      <div className="vscode-layout">
        {/* LEFT SIDE: File Explorer (Now dynamically sized!) */}
        <div className="sidebar" style={{ width: `${sidebarWidth}px` }}>
          <div className="sidebar-header">EXPLORER</div>
          <button className="new-file-btn" onClick={handleNewFile}>+ New File</button>
          <div className="file-list">
            {files.map(file => (
              <div 
                key={file.id} 
                className={`file-item ${file.id === activeFileId ? 'active' : ''}`}
                onClick={() => setActiveFileId(file.id)}
              >
                <span>📄 {file.name}</span>
                <button className="delete-file-btn" title="Delete File" onClick={(e) => handleDeleteFile(file.id, e)}>✕</button>
              </div>
            ))}
          </div>
        </div>

        {/* --- NEW: THE SIDEBAR DRAG BAR --- */}
        <div className="sidebar-resizer" onMouseDown={startSidebarResizing}></div>

        <div className="workspace">
          <div className="top-bar">
            <div className="active-tab">{activeFile?.name}</div>
            <button onClick={handleCompile} className="run-btn">▶ Run & Compile</button>
          </div>

          <div className="editor-container">
            <textarea 
              className="code-editor"
              value={activeFile?.content || ''}
              onChange={handleEditorChange}
              spellCheck="false"
            />
          </div>

          {/* THE TERMINAL DRAG BAR */}
          <div className="resizer" onMouseDown={startTerminalResizing}></div>

          <div className="bottom-panel" style={{ height: `${panelHeight}%` }}>
            <div className="output-box">
              <div className="output-title">1. ACTUAL CODE (HEX)</div>
              <pre>{baseHexFile}</pre>
            </div>
            <div className="output-box">
              <div className="output-title">2. GENERATOR KEY</div>
              <pre>{keyFile}</pre>
            </div>
            <div className="output-box">
              <div className="output-title">3. RANDOM HEX</div>
              <pre>{mutatedHexFile}</pre>
            </div>
            <div className="output-box">
              <div className="output-title">4. RANDOM BINARY</div>
              <pre>{binFile}</pre>
            </div>
            <div className="output-box terminal-box">
              <div className="output-title terminal-title">
                  <span>5. TERMINAL</span>
                  <span className="clear-btn" onClick={handleClearTerminal}>⊘ Clear</span>
              </div>
              <pre>{consoleOut}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;