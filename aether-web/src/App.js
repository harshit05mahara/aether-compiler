import React, { useState } from 'react';
import axios from 'axios';
import './App.css';
import Editor from "@monaco-editor/react";

function App() {
  const [files, setFiles] = useState([
    { id: 'source-1', name: 'script.aether', language: 'aether', content: 'let a = 10;\nprint a + 5 * 2;', isOutput: false }
  ]);
  
  // TABS & EDITOR STATE
  const [openTabs, setOpenTabs] = useState(['source-1']);
  const [activeSourceId, setActiveSourceId] = useState('source-1'); // Controls the Left Screen
  const [activeOutputId, setActiveOutputId] = useState(null);       // Controls the Right Screen (Split View)
  
  // UI STATE
  const [consoleOut, setConsoleOut] = useState('// Terminal output...');
  const [panelHeight, setPanelHeight] = useState(30); 
  const [sidebarWidth, setSidebarWidth] = useState(250);

  const activeSourceFile = files.find(f => f.id === activeSourceId);
  const activeOutputFile = files.find(f => f.id === activeOutputId);

  // --- SMART CLICK HANDLER ---
  const handleOpenFile = (id) => {
    const file = files.find(f => f.id === id);
    if (file?.isOutput) {
      // If it's an executable, open it in the RIGHT split screen!
      setActiveOutputId(id);
    } else {
      // If it's source code, open it in the LEFT tabs!
      if (!openTabs.includes(id)) setOpenTabs([...openTabs, id]);
      setActiveSourceId(id);
    }
  };

  const handleCloseTab = (id, e) => {
    e.stopPropagation();
    const newTabs = openTabs.filter(tabId => tabId !== id);
    setOpenTabs(newTabs);
    if (activeSourceId === id) setActiveSourceId(newTabs.length > 0 ? newTabs[newTabs.length - 1] : null);
  };

  const handleNewFile = () => {
    const fileName = prompt("Enter file name (e.g., script.aether):");
    if (!fileName) return;
    const lang = fileName.endsWith('.py') ? 'python' : fileName.endsWith('.cpp') ? 'cpp' : 'aether';
    
    const newFile = { id: Date.now().toString(), name: fileName, language: lang, content: '// Start coding...', isOutput: false };
    setFiles(prev => [...prev, newFile]);
    setOpenTabs(prev => [...prev, newFile.id]);
    setActiveSourceId(newFile.id);
  };

  const handleDeleteFile = (id, e) => {
    e.stopPropagation();
    const fileToDelete = files.find(f => f.id === id);
    const updatedFiles = files.filter(f => f.id !== id);
    
    if (updatedFiles.filter(f => !f.isOutput).length === 0) {
      alert("You must keep at least one source file open.");
      return;
    }
    
    setFiles(updatedFiles);
    
    if (fileToDelete?.isOutput) {
        if (activeOutputId === id) setActiveOutputId(null);
    } else {
        const newTabs = openTabs.filter(tabId => tabId !== id);
        setOpenTabs(newTabs);
        if (activeSourceId === id) setActiveSourceId(newTabs.length > 0 ? newTabs[newTabs.length - 1] : null);
    }
  };

  const handleMonacoChange = (value) => {
    setFiles(files.map(f => f.id === activeSourceId ? { ...f, content: value } : f));
  };

  const handleDownload = () => {
    if (!activeOutputFile) return;
    const cleanFileName = activeOutputFile.name.replace(/[^\w.-]/g, '').trim();
    const element = document.createElement("a");
    const file = new Blob([activeOutputFile.content], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = cleanFileName || 'download.txt';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // --- THE FIXED OVERWRITE LOGIC ---
  const handleParseTree = async () => {
    if (!activeSourceFile) return; 
    try {
        setConsoleOut("Generating Parse Tree...");
        const response = await axios.post('http://localhost:5000/parse', { source_code: activeSourceFile.content });
        const baseName = activeSourceFile.name.split('.')[0] || 'file';

        // Keeps all files EXCEPT the old ast-out file (Overwrites it!)
        const keptFiles = files.filter(f => f.id !== 'ast-out');
        const treeFile = { id: 'ast-out', name: `🌳 ${baseName}.ast`, language: 'text', content: response.data.tree, isOutput: true };
        
        setFiles([...keptFiles, treeFile]);
        setActiveOutputId('ast-out'); // Auto-opens right split screen
        setConsoleOut("[+] Parse Tree generated successfully in Explorer.");
    } catch (error) {
        setConsoleOut("[!] Connection Error! Check if Python server is running.");
    }
  };

  const handleCompile = async () => {
    if (!activeSourceFile) return; 
    try {
        setConsoleOut("Executing compilation pipeline...");
        const response = await axios.post('http://localhost:5000/compile', { source_code: activeSourceFile.content, language: activeSourceFile.language });
        const baseName = activeSourceFile.name.split('.')[0] || 'file';

        // Keeps all source code, deletes the old artifacts (Overwrites them!)
        const keptFiles = files.filter(f => !f.isOutput || f.id === 'ast-out');
        
        const outputFiles = [
            { id: 'hex-out', name: `⚙️ ${baseName}.hex`, language: 'text', content: response.data.base_hex, isOutput: true },
            { id: 'key-out', name: `🔑 ${baseName}.key`, language: 'text', content: response.data.key_file, isOutput: true },
            { id: 'mut-out', name: `🎲 ${baseName}_mut.hex`, language: 'text', content: response.data.mutated_hex, isOutput: true },
            { id: 'bin-out', name: `📦 ${baseName}.bin`, language: 'text', content: response.data.bin_file, isOutput: true }
        ];

        setFiles([...keptFiles, ...outputFiles]);
        setActiveOutputId('bin-out'); // Auto-opens right split screen
        setConsoleOut(response.data.output + "\n\n[SUCCESS] Artifacts updated and previewed!");
    } catch (error) {
        setConsoleOut("[!] Connection Error! Check if Python server is running.");
    }
  };

  // RESIZERS
  const startTerminalResizing = (e) => {
    e.preventDefault();
    const move = (ev) => {
      const h = ((window.innerHeight - ev.clientY) / window.innerHeight) * 100;
      if (h > 10 && h < 85) setPanelHeight(h);
    };
    const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
    document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
  };

  const startSidebarResizing = (e) => {
    e.preventDefault();
    const move = (ev) => { if (ev.clientX > 150 && ev.clientX < 600) setSidebarWidth(ev.clientX); };
    const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
    document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
  };

  return (
    <div className="app-container">
      <header className="app-header"><span className="app-logo">⚡</span> AETHER COMPILER STUDIO</header>
      <div className="vscode-layout">
        
        {/* LEFT SIDEBAR */}
        <div className="sidebar" style={{ width: `${sidebarWidth}px` }}>
          <div className="sidebar-header">EXPLORER</div>
          <button className="new-file-btn" onClick={handleNewFile}>+ New Source File</button>
          <div className="file-list">
            <div className="sidebar-section-title">SOURCE CODE</div>
            {files.filter(f => !f.isOutput).map(file => (
              <div key={file.id} className={`file-item ${file.id === activeSourceId ? 'active' : ''}`} onClick={() => handleOpenFile(file.id)}>
                <span>📄 {file.name}</span>
                <button className="delete-file-btn" onClick={(e) => handleDeleteFile(file.id, e)}>✕</button>
              </div>
            ))}
            
            <div className="sidebar-section-title" style={{ marginTop: '20px' }}>BUILD ARTIFACTS</div>
            {files.filter(f => f.isOutput).map(file => (
              <div key={file.id} className={`file-item output-item ${file.id === activeOutputId ? 'active' : ''}`} onClick={() => handleOpenFile(file.id)}>
                <span>{file.name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="sidebar-resizer" onMouseDown={startSidebarResizing}></div>
        
        {/* RIGHT WORKSPACE */}
        <div className="workspace">
          
          {/* THE VS CODE TABS */}
          <div className="top-bar">
            <div className="tabs-container">
              {openTabs.map(tabId => {
                const tabFile = files.find(f => f.id === tabId);
                if (!tabFile) return null;
                return (
                  <div key={tabId} className={`editor-tab ${activeSourceId === tabId ? 'active' : ''}`} onClick={() => setActiveSourceId(tabId)}>
                    <span className="tab-name">{tabFile.name}</span>
                    <span className="tab-close" onClick={(e) => handleCloseTab(tabId, e)}>✕</span>
                  </div>
                );
              })}
            </div>
            
            <div className="action-buttons">
              <button onClick={handleParseTree} className="run-btn tree-btn">🌳 Parse Tree</button>
              <button onClick={handleCompile} className="run-btn">▶ Compile Build</button>
            </div>
          </div>
          
          {/* THE SPLIT SCREEN EDITOR CONTAINER */}
          <div className="editor-container" style={{ display: 'flex', flexDirection: 'row' }}>
              
              {/* LEFT HALF: Your Source Code */}
              <div style={{ flex: 1, minWidth: 0, borderRight: activeOutputId ? '2px solid var(--border-color)' : 'none' }}>
                  {activeSourceFile ? (
                      <Editor height="100%" defaultLanguage={activeSourceFile.language || 'text'} theme="vs-dark" value={activeSourceFile.content || ''} onChange={handleMonacoChange} options={{ minimap: { enabled: false }, fontSize: 15, fontFamily: "'Courier New', monospace", smoothScrolling: true, cursorBlinking: "smooth", padding: { top: 15 } }} />
                  ) : (
                      <div className="empty-editor-message">No source file is open. Select a file from the Explorer.</div>
                  )}
              </div>

              {/* RIGHT HALF: The Executable Preview (Only visible when you click a .hex file!) */}
              {activeOutputId && activeOutputFile && (
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', backgroundColor: 'rgba(0,0,0,0.3)' }}>
                      {/* The Preview Action Bar */}
                      <div style={{ height: '35px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 15px', backgroundColor: 'rgba(20,20,30,0.8)' }}>
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#a5d6ff', letterSpacing: '1px' }}>{activeOutputFile.name} (Preview)</span>
                          <div style={{ display: 'flex', gap: '10px' }}>
                              <button onClick={handleDownload} className="run-btn" style={{ fontSize: '10px', padding: '2px 8px', borderColor: '#a5d6ff', color: '#a5d6ff' }}>⬇️ Download</button>
                              <button onClick={() => setActiveOutputId(null)} style={{ background: 'none', border: 'none', color: '#ff5555', cursor: 'pointer', fontWeight: 'bold' }}>✕ Close</button>
                          </div>
                      </div>
                      
                      {/* The Read-Only Artifact Code */}
                      <div style={{ flex: 1 }}>
                          <Editor height="100%" defaultLanguage={activeOutputFile.language || 'text'} theme="vs-dark" value={activeOutputFile.content || ''} options={{ minimap: { enabled: false }, fontSize: 15, fontFamily: "'Courier New', monospace", smoothScrolling: true, cursorBlinking: "smooth", padding: { top: 15 }, readOnly: true }} />
                      </div>
                  </div>
              )}

          </div>
          
          <div className="resizer" onMouseDown={startTerminalResizing}></div>
          <div className="bottom-panel" style={{ height: `${panelHeight}%` }}>
            <div className="output-box terminal-box" style={{ borderRight: 'none' }}>
              <div className="output-title terminal-title"><span>🖥️ LIVE TERMINAL</span><span className="clear-btn" onClick={() => setConsoleOut('')}>⊘ Clear</span></div>
              <pre>{consoleOut}</pre>
            </div>
          </div>
        </div>
      </div>
      
      <footer className="status-bar">
        <div className="status-left"><span className="status-item">⚙️ AETHER ENGINE: ONLINE</span></div>
        <div className="status-right"><span className="status-item">LANG: {activeSourceFile?.language?.toUpperCase() || 'NONE'}</span></div>
      </footer>
    </div>
  );
}

export default App;