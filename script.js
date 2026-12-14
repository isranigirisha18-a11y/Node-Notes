const STORAGE_KEY = "notenest_notes_v1";
const THEME_KEY = "notenest_theme";

const starterNotes = [
  {id:1,title:"Welcome to NoteNest ✨",body:"This is your personal space to collect thoughts, plans and ideas.\n\nClick this card to edit it, or create a new note using the button above.",category:"Personal",color:"#26354a",pinned:true,favorite:true,createdAt:Date.now()-86400000,updatedAt:Date.now()-3600000},
  {id:2,title:"Study goals for this week",body:"• Revise class notes\n• Complete pending assignments\n• Practise a few questions every day\n\nSmall steps add up!",category:"Study",color:"#26354a",pinned:false,favorite:false,createdAt:Date.now()-7200000,updatedAt:Date.now()-7200000},
  {id:3,title:"Ideas to explore",body:"A place to keep all those random ideas before they disappear. Add your own thoughts here!",category:"Ideas",color:"#26354a",pinned:false,favorite:true,createdAt:Date.now()-3600000,updatedAt:Date.now()-1800000}
];

let notes = loadNotes();
let activeFilter = "all";
let activeCategory = "";
let sortMode = "updated";
let editingId = null;

const $ = (id) => document.getElementById(id);
const grid = $("notesGrid");
const modal = $("noteModal");

function loadNotes() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : starterNotes;
  } catch {
    return starterNotes;
  }
}
function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}
function escapeHTML(value="") {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function formatDate(timestamp) {
  return new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",year:"numeric"}).format(new Date(timestamp));
}
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"),2200);
}
function visibleNotes() {
  let result = [...notes];
  if (activeFilter === "pinned") result = result.filter(n => n.pinned);
  if (activeFilter === "favorites") result = result.filter(n => n.favorite);
  if (activeCategory) result = result.filter(n => n.category === activeCategory);
  const query = $("searchInput").value.trim().toLowerCase();
  if (query) result = result.filter(n => `${n.title} ${n.body} ${n.category}`.toLowerCase().includes(query));
  if (sortMode === "updated") result.sort((a,b) => Number(b.pinned)-Number(a.pinned) || b.updatedAt-a.updatedAt);
  if (sortMode === "created") result.sort((a,b) => b.createdAt-a.createdAt);
  if (sortMode === "az") result.sort((a,b) => a.title.localeCompare(b.title));
  return result;
}
function render() {
  const list = visibleNotes();
  grid.innerHTML = list.map(note => `
    <article class="note-card ${note.pinned ? "pinned" : ""}" data-id="${note.id}" style="background:linear-gradient(145deg,${escapeHTML(note.color || "#26354a")}88,var(--card))">
      <div class="note-card-top">
        <span class="category-tag">${escapeHTML(note.category)}</span>
        <div class="card-actions">
          <button class="mini-action ${note.pinned ? "selected" : ""}" data-action="pin" title="${note.pinned ? "Unpin" : "Pin"} note" aria-label="Pin note">${note.pinned ? "📌" : "⌖"}</button>
          <button class="mini-action ${note.favorite ? "selected" : ""}" data-action="favorite" title="Toggle favorite" aria-label="Favorite note">${note.favorite ? "♥" : "♡"}</button>
        </div>
      </div>
      <h3>${escapeHTML(note.title || "Untitled note")}</h3>
      <p class="note-preview">${escapeHTML(note.body || "No additional text...")}</p>
      <div class="note-card-footer"><span>${formatDate(note.updatedAt)}</span><span>Open note ↗</span></div>
    </article>`).join("");
  $("emptyState").classList.toggle("hidden",list.length !== 0);
  grid.classList.toggle("hidden",list.length === 0);
  $("allCount").textContent = notes.length;
  $("viewCount").textContent = list.length;
  $("viewTitle").childNodes[0].textContent = activeCategory || ({all:"All notes",pinned:"Pinned notes",favorites:"Favorites"}[activeFilter] || "All notes") + " ";
  document.querySelectorAll(".nav-item").forEach(btn => {
    const isActive = btn.dataset.filter === activeFilter && !activeCategory ||
      btn.dataset.category === activeCategory && !!activeCategory;
    btn.classList.toggle("active",isActive);
  });
}
function openEditor(note=null) {
  editingId = note ? note.id : null;
  $("editorLabel").textContent = note ? "EDIT NOTE" : "NEW NOTE";
  $("noteTitle").value = note?.title || "";
  $("noteBody").value = note?.body || "";
  $("noteCategory").value = note?.category || "Personal";
  $("noteColor").value = note?.color || "#26354a";
  $("deleteNoteBtn").classList.toggle("hidden",!note);
  modal.classList.remove("hidden");
  $("noteTitle").focus();
}
function closeEditor() {
  modal.classList.add("hidden");
  editingId = null;
}
function saveNote() {
  const title = $("noteTitle").value.trim();
  const body = $("noteBody").value.trim();
  if (!title && !body) {
    toast("Write a title or some note text first.");
    $("noteTitle").focus();
    return;
  }
  const now = Date.now();
  if (editingId !== null) {
    const note = notes.find(n => n.id === editingId);
    if (!note) return;
    Object.assign(note,{title:title || "Untitled note",body,category:$("noteCategory").value,color:$("noteColor").value,updatedAt:now});
    toast("Your note has been updated.");
  } else {
    notes.unshift({id:now,title:title || "Untitled note",body,category:$("noteCategory").value,color:$("noteColor").value,pinned:false,favorite:false,createdAt:now,updatedAt:now});
    toast("New note saved.");
  }
  persist(); closeEditor(); render();
}
function deleteNote() {
  if (editingId === null) return;
  if (!confirm("Delete this note permanently?")) return;
  notes = notes.filter(n => n.id !== editingId);
  persist(); closeEditor(); render(); toast("Note deleted.");
}

$("newNoteBtn").addEventListener("click",()=>openEditor());
$("emptyNewBtn").addEventListener("click",()=>openEditor());
$("closeEditor").addEventListener("click",closeEditor);
$("saveNoteBtn").addEventListener("click",saveNote);
$("deleteNoteBtn").addEventListener("click",deleteNote);
$("searchInput").addEventListener("input",render);
modal.addEventListener("click",event=>{if(event.target===modal)closeEditor();});

document.querySelectorAll(".nav-item").forEach(button=>{
  button.addEventListener("click",()=>{
    activeCategory = button.dataset.category || "";
    activeFilter = button.dataset.filter || "all";
    render();
  });
});
document.querySelectorAll(".filter-pill").forEach(button=>{
  button.addEventListener("click",()=>{
    sortMode = button.dataset.sort;
    document.querySelectorAll(".filter-pill").forEach(b=>b.classList.toggle("active",b===button));
    render();
  });
});
grid.addEventListener("click",event=>{
  const card = event.target.closest(".note-card");
  if (!card) return;
  const note = notes.find(n=>n.id===Number(card.dataset.id));
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action==="pin") {
    note.pinned=!note.pinned; note.updatedAt=Date.now(); persist(); render(); return;
  }
  if (action==="favorite") {
    note.favorite=!note.favorite; note.updatedAt=Date.now(); persist(); render(); return;
  }
  openEditor(note);
});
document.querySelectorAll(".theme-dot").forEach(button=>{
  button.addEventListener("click",()=>{
    const theme=button.dataset.themeChoice;
    document.body.dataset.theme=theme;
    localStorage.setItem(THEME_KEY,theme);
    document.querySelectorAll(".theme-dot").forEach(b=>b.classList.toggle("active",b===button));
  });
});
const savedTheme=localStorage.getItem(THEME_KEY)||"twilight";
document.body.dataset.theme=savedTheme;
document.querySelectorAll(".theme-dot").forEach(b=>b.classList.toggle("active",b.dataset.themeChoice===savedTheme));

document.addEventListener("keydown",event=>{
  if ((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==="k") {
    event.preventDefault(); $("searchInput").focus();
  }
  if (event.key==="Escape" && !modal.classList.contains("hidden")) closeEditor();
  if ((event.ctrlKey||event.metaKey) && event.key==="Enter" && !modal.classList.contains("hidden")) saveNote();
});

render();
