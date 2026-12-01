<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { api } from './client.js';
  const DEFAULT_FILE='sample.txt';
  let adult=$state(false), raw=$state(''), files=$state<{ name: string }[]>([]), error=$state(''), busy=$state(false);
  // File whose text is in the field untouched; cleared on manual edits.
  let loadedName=$state<string | null>(null);
  let listSeq=0, loadSeq=0;
  const isAdultFile=(name: string) => name.startsWith('18_');
  const label=(name: string) => isAdultFile(name) ? name.slice(3)+' (18+)' : name;
  const shown=$derived(files.filter(f => adult || !isAdultFile(f.name)));
  const message=(e: unknown) => e instanceof Error ? e.message : String(e);
  async function refresh() {
    const seq=++listSeq;
    try {
      const list=(await api('/api/questions'+(adult?'?adult=1':''))).files;
      if (seq===listSeq) { files=list; error=''; }
    } catch(e) { if (seq===listSeq) error=message(e); }
  }
  onMount(async () => {
    await refresh();
    if (!raw.trim() && files.some(f => f.name===DEFAULT_FILE)) await load(DEFAULT_FILE, true);
  });
  function onAdultChange(event: Event) {
    adult=(event.currentTarget as HTMLInputElement).checked;
    if (adult) void refresh();
    if (!adult && loadedName && isAdultFile(loadedName)) { raw=''; loadedName=null; loadSeq++; }
  }
  function onInput() { loadedName=null; loadSeq++; }
  async function load(name: string, onlyIfEmpty=false) {
    const seq=++loadSeq;
    try {
      const content=(await api('/api/questions/'+encodeURIComponent(name)+(adult?'?adult=1':''))).content;
      if (seq!==loadSeq || (onlyIfEmpty && raw.trim()) || (isAdultFile(name) && !adult)) return;
      raw=content; loadedName=name; error='';
    } catch(e) { if (seq===loadSeq) error=message(e); }
  }
  async function create() {
    if (busy || !raw.trim()) return;
    busy=true; error='';
    try {
      const {gameId}=await api('/api/game',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({questions:raw.split('\n').map(x=>x.trim()).filter(Boolean)})});
      await goto('/game/'+gameId);
    } catch(e) { error=e instanceof Error ? e.message : String(e); } finally { busy=false; }
  }
</script>
<svelte:head><title>Traffic Lights Game</title></svelte:head>
<main class="container">
  <div class="intro">
    <h1>Traffic Lights Game</h1>
    <p><strong>A realtime two-player game for couples and friends.</strong></p>
    <p>Create a game and share the invite link. Answer the same questions with 🟢 Yes, 🟡 Maybe, or 🔴 No. Compare your answers after each round and talk about what surprised you.</p>
  </div>
  <aside class="privacy" aria-label="Privacy">
    <strong>No account required.</strong> The game saves your questions, answers, comments, and a generated player ID so you can resume and view results. Please don’t enter sensitive or identifying information.
  </aside>
  <label class="row"><input type="checkbox" checked={adult} onchange={onAdultChange} /> I'm 18+</label>
  <textarea bind:value={raw} oninput={onInput} rows="8" placeholder="Enter questions, one per line"></textarea>
  {#if shown.length}<div class="server-files">Or pick from server files: <div class="row wrap">{#each shown as f (f.name)}<button class="secondary" onclick={() => load(f.name)}>{label(f.name)}</button>{/each}</div></div>{/if}
  <div class="row"><button disabled={!raw.trim() || busy} onclick={create}>Create Game</button></div>
  {#if error}<p role="alert">{error}</p>{/if}
</main>

<style>

.container {
  max-width: 720px;
  margin: 2rem auto;
  display: grid;
  gap: 1.5rem;
  padding: 2rem;
  background-color: #f9f9f9;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  color: #333;
}

h1 {
  text-align: center;
  color: #2c3e50;
  font-size: 2.2em;
}

.intro h1 { margin: 0 0 .65rem; }
.intro p { margin: .35rem 0 0; line-height: 1.5; }
.privacy {
  padding: .75rem 1rem;
  border-radius: 8px;
  background: #e9ecef;
  line-height: 1.5;
}

.row {
  display: flex;
  align-items: center;
  gap: .75rem;
}

.wrap { flex-wrap: wrap; }

textarea {
  width: 100%;
  padding: 0.8rem;
  border: 1px solid #ccc;
  border-radius: 8px;
  font-size: 1em;
  min-height: 120px;
  resize: vertical;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.06);
  transition: border-color 0.3s ease;
}

textarea:focus {
  border-color: #007bff;
  outline: none;
}

button {
  padding: 0.8rem 1.5rem;
  border: none;
  border-radius: 8px;
  background-color: #007bff;
  color: white;
  font-size: 1.1em;
  cursor: pointer;
  transition: background-color 0.3s ease, transform 0.1s ease;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
}

.secondary {
  background: #e9ecef;
  color: #333;
}

.server-files {
  display: grid;
  gap: .5rem;
}


button:hover {
  background-color: #0056b3;
  transform: translateY(-1px);
}

button:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

input[type="checkbox"] {
  width: 1.2em;
  height: 1.2em;
  accent-color: #007bff;
}





</style>
