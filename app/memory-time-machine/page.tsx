'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock3, GitCompareArrows, RotateCcw, ShieldCheck } from 'lucide-react';
import type { MemoryRecord } from '../../lib/memory-core';
import type { MemoryVersion } from '../../lib/memory-governance';
import { compareMemoryVersions, revertMemory } from '../../lib/memory-history';
import { loadMemorySnapshot, saveMemorySnapshot } from '../../lib/encrypted-memory-store';

type Snapshot = Awaited<ReturnType<typeof loadMemorySnapshot>>;

export default function MemoryTimeMachine() {
  const [snapshot, setSnapshot] = useState<Snapshot>(null);
  const [memoryId, setMemoryId] = useState('');
  const [versionId, setVersionId] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      const loaded = await loadMemorySnapshot();
      setSnapshot(loaded);
      setMemoryId(current => loaded?.memories.some(memory => memory.id === current) ? current : loaded?.memories[0]?.id ?? '');
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to load memory history.');
    }
  }

  useEffect(() => { void refresh(); }, []);

  const memories = snapshot?.memories ?? [];
  const history = (snapshot?.history ?? []) as MemoryVersion[];
  const selectedMemory = memories.find(memory => memory.id === memoryId);
  const versions = useMemo(
    () => history.filter(entry => entry.memoryId === memoryId).sort((a, b) => b.version - a.version),
    [history, memoryId]
  );
  const selectedVersion = versions.find(entry => String(entry.version) === versionId) ?? versions[0];
  const differences = selectedVersion && selectedMemory
    ? compareMemoryVersions(selectedVersion, {
        id: 'current-' + selectedMemory.id,
        memoryId: selectedMemory.id,
        version: 0,
        at: new Date().toISOString(),
        snapshot: selectedMemory,
        reason: 'current'
      })
    : [];

  async function restore() {
    if (!snapshot || !selectedMemory || !selectedVersion) return;
    setBusy(true);
    try {
      const restored = revertMemory(history, selectedMemory.id, selectedVersion.version);
      const next = snapshot.memories.map(memory => memory.id === restored.id ? restored : memory);
      const saved = await saveMemorySnapshot(next, snapshot.events ?? []);
      setSnapshot(saved);
      setVersionId('');
      setMessage('Version restored as the new current state. The previous timeline remains available.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to restore this version.');
    } finally {
      setBusy(false);
    }
  }

  return <main style={{minHeight:'100vh',background:'#08090b',color:'#f4f4f5',padding:24,fontFamily:'system-ui,sans-serif'}}>
    <div style={{maxWidth:900,margin:'0 auto'}}>
      <Link href="/memory-vault" style={{color:'#aaa',textDecoration:'none',display:'inline-flex',gap:8,alignItems:'center'}}><ArrowLeft size={15}/> Back to Memory Vault</Link>
      <header style={{margin:'42px 0 28px'}}>
        <div style={{display:'flex',alignItems:'center',gap:9,color:'#aebd78',fontSize:12,letterSpacing:'.14em'}}><Clock3 size={16}/> AFTERIMAGE / TIME MACHINE</div>
        <h1 style={{fontSize:'clamp(34px,7vw,58px)',margin:'10px 0'}}>Memory Time Machine</h1>
        <p style={muted}>Review earlier versions, understand what changed, and restore a previous state. Everything stays in your local memory store.</p>
      </header>

      <section style={card}>
        <div style={{display:'flex',gap:10,alignItems:'center',color:'#b8c98b'}}><ShieldCheck size={18}/><b>Privacy and deletion</b></div>
        <p style={muted}>When a memory is forgotten or removed by retention, its historical copies are purged from this timeline too. Restoring a version creates a new current version; it does not erase the timeline.</p>
      </section>

      {message && <div role="status" style={{...card,marginTop:14,color:'#d5d5d5'}}>{message}</div>}

      {!snapshot ? <section style={{...card,marginTop:14}}><p style={muted}>No saved memory snapshot is available yet. Create a memory first, then return here.</p><Link href="/" style={button}>Create a memory</Link></section> : memories.length === 0 ? <section style={{...card,marginTop:14}}><b>No current memories</b><p style={muted}>There are no active records to browse. Deleted memories are intentionally not recoverable from this timeline.</p></section> : <>
        <section style={{...card,marginTop:14,display:'grid',gap:12}}>
          <label style={label}>Memory<select value={memoryId} onChange={event=>{setMemoryId(event.target.value);setVersionId('')}} style={field}>{memories.map(memory=><option key={memory.id} value={memory.id}>{memory.text.slice(0,90)}</option>)}</select></label>
          <label style={label}>Recorded version<select value={selectedVersion ? String(selectedVersion.version) : ''} onChange={event=>setVersionId(event.target.value)} style={field}>{versions.map(version=><option key={version.id} value={version.version}>v{version.version} · {new Date(version.at).toLocaleString()} · {version.reason}</option>)}</select></label>
          {selectedMemory && <div style={{borderTop:'1px solid #292929',paddingTop:14}}>
            <div style={{color:'#888',fontSize:11,letterSpacing:'.1em'}}>CURRENT MEMORY</div>
            <p style={{fontSize:17,lineHeight:1.55}}>{selectedMemory.text}</p>
            <div style={{color:'#888',fontSize:11,letterSpacing:'.1em',marginTop:20}}>SELECTED HISTORICAL VERSION</div>
            {selectedVersion ? <><p style={{fontSize:16,lineHeight:1.55}}>{selectedVersion.snapshot.text}</p><p style={muted}>Saved {new Date(selectedVersion.at).toLocaleString()} · {selectedVersion.reason}</p></> : <p style={muted}>No earlier versions are recorded yet. A version is captured when this memory is first saved or changed.</p>}
          </div>}
        </section>

        <section style={{...card,marginTop:14}}>
          <div style={{display:'flex',alignItems:'center',gap:9}}><GitCompareArrows size={18}/><h2 style={{fontSize:19,margin:0}}>What changed?</h2></div>
          {!selectedVersion ? <p style={muted}>No historical version selected.</p> : differences.length === 0 ? <p style={muted}>The selected version matches the current memory for all tracked fields.</p> : <div style={{display:'grid',gap:12,marginTop:12}}>{differences.map(change=><div key={change.field} style={{borderTop:'1px solid #292929',paddingTop:10}}><b style={{textTransform:'capitalize'}}>{change.field}</b><div style={{display:'grid',gap:6,marginTop:7}}><div style={diff}><small style={muted}>Selected version</small><div>{formatValue(change.before)}</div></div><div style={diff}><small style={muted}>Current value</small><div>{formatValue(change.after)}</div></div></div></div>)}</div>}
          <button disabled={busy||!selectedVersion||!selectedMemory||differences.length===0} onClick={()=>void restore()} style={{...button,marginTop:18,opacity:busy||!selectedVersion||!selectedMemory||differences.length===0?.45:1}}><RotateCcw size={14}/> {busy?'Restoring…':'Restore this version'}</button>
        </section>
        <section style={{...card,marginTop:14}}>
          <h2 style={{fontSize:19,margin:'0 0 12px'}}>Version timeline</h2>
          {versions.length===0?<p style={muted}>No versions yet.</p>:versions.map(version=><div key={version.id} style={{display:'flex',gap:12,borderTop:'1px solid #292929',padding:'12px 0'}}><Clock3 size={15} color="#aebd78"/><div><b>Version {version.version} · {version.reason}</b><div style={muted}>{new Date(version.at).toLocaleString()}</div><div style={{color:'#bbb',marginTop:4}}>{version.snapshot.text}</div></div></div>)}
        </section>
      </>}
      <footer style={{margin:'36px 0',color:'#666',fontSize:12}}>Local-first · Encrypted with the Memory Vault when enabled · No cloud history.</footer>
    </div>
  </main>;
}

function formatValue(value: unknown) {
  if (value === undefined) return '—';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

const card:React.CSSProperties={border:'1px solid #252525',background:'#101114',borderRadius:16,padding:20};
const muted:React.CSSProperties={color:'#999',lineHeight:1.6};
const label:React.CSSProperties={display:'grid',gap:7,color:'#bbb',fontSize:13};
const field:React.CSSProperties={width:'100%',boxSizing:'border-box',border:'1px solid #333',background:'#090a0c',color:'#fff',borderRadius:10,padding:12,font:'inherit'};
const button:React.CSSProperties={display:'inline-flex',alignItems:'center',gap:7,border:'1px solid #454b35',background:'#171a13',color:'#e8f0d1',borderRadius:10,padding:'10px 14px',cursor:'pointer',textDecoration:'none',fontSize:13};
const diff:React.CSSProperties={background:'#090a0c',border:'1px solid #292929',borderRadius:9,padding:10,whiteSpace:'pre-wrap',overflowWrap:'anywhere'};
