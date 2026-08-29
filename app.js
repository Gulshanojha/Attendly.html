const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const KEY="attendly_v1";
let state=JSON.parse(localStorage.getItem(KEY)||"null")||{
 classes:[
  {id:1,subject:"Mathematics",day:"Monday",start:"09:00",end:"10:00",room:"Room 101"},
  {id:2,subject:"Digital Electronics",day:"Monday",start:"10:00",end:"11:00",room:"Lab 2"},
  {id:3,subject:"Physics",day:"Tuesday",start:"09:00",end:"10:00",room:"Room 204"},
  {id:4,subject:"Programming",day:"Wednesday",start:"11:00",end:"12:00",room:"Lab 1"}
 ],
 attendance:{}
};
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function esc(s){return String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function dateKey(d=new Date()){return d.toISOString().slice(0,10)}
function todayName(){return DAYS[new Date().getDay()-1]||"Sunday"}
function fmtTime(t){let [h,m]=t.split(":");h=+h;return `${h%12||12}:${m} ${h>=12?"PM":"AM"}`}
function key(id,date=dateKey()){return `${date}_${id}`}
function status(c,date=dateKey()){return state.attendance[key(c.id,date)]||"pending"}
function mark(id,st,date=dateKey()){state.attendance[key(id,date)]=st;save();render();toast(st==="present"?"Marked present":"Marked absent")}
function classesToday(){return state.classes.filter(c=>c.day===todayName()).sort((a,b)=>a.start.localeCompare(b.start))}
function allSubjects(){return [...new Set(state.classes.map(c=>c.subject))].sort()}
function stats(subject){
 const cs=state.classes.filter(c=>c.subject===subject), ids=new Set(cs.map(c=>c.id)), rec=Object.entries(state.attendance).filter(([k])=>ids.has(+k.split("_")[1]));
 const p=rec.filter(([,v])=>v==="present").length, a=rec.filter(([,v])=>v==="absent").length;
 return {p,a,total:p+a,pct:p+a?Math.round(p/(p+a)*100):0};
}
function badge(pct){return pct>=75?"good":pct>=65?"warn":"bad"}
function renderDashboard(){
 const subjects=allSubjects(), totals=subjects.map(stats), p=totals.reduce((x,s)=>x+s.p,0), t=totals.reduce((x,s)=>x+s.total,0), pct=t?Math.round(p/t*100):0;
 document.getElementById("dashboard").innerHTML=`
 <div class="cards">
  <div class="card"><small>Overall Attendance</small><div class="metric ${badge(pct)}">${pct}%</div></div>
  <div class="card"><small>Classes Attended</small><div class="metric">${p}</div></div>
  <div class="card"><small>Classes Missed</small><div class="metric">${totals.reduce((x,s)=>x+s.a,0)}</div></div>
  <div class="card"><small>Subjects</small><div class="metric">${subjects.length}</div></div>
 </div>
 <div class="grid2">
  <div class="panel"><h2>Today's Classes — ${todayName()}</h2>${renderToday()}</div>
  <div class="panel"><h2>Subject Overview</h2>${subjects.length?subjects.map(s=>{let x=stats(s);return `<div class="class-row"><div class="class-info"><strong>${esc(s)}</strong><span>${x.p} present · ${x.a} absent</span></div><b class="${badge(x.pct)}">${x.pct}%</b></div>`}).join(""):`<div class="empty">Add classes to see attendance.</div>`}</div>
 </div>`;
}
function renderToday(){
 let cs=classesToday();
 if(!cs.length)return `<div class="empty">No classes scheduled today.<br>Use <b>+ Add Class</b> to create your timetable.</div>`;
 return cs.map(c=>`<div class="class-row"><div class="class-info"><strong>${esc(c.subject)}</strong><span>${fmtTime(c.start)} – ${fmtTime(c.end)} · ${esc(c.room||"No room")}</span></div><div class="actions">
 <button class="${status(c)==="present"?"present":"pending"}" onclick="mark(${c.id},'present')">✓ Present</button>
 <button class="${status(c)==="absent"?"absent":"pending"}" onclick="mark(${c.id},'absent')">✕ Absent</button>
 </div></div>`).join("");
}
function renderTimetable(){
 document.getElementById("timetable").innerHTML=`<div class="timetable-grid">${DAYS.slice(0,6).map(d=>`<div class="day-col"><h3>${d}</h3>${state.classes.filter(c=>c.day===d).sort((a,b)=>a.start.localeCompare(b.start)).map(c=>`<div class="time-card"><strong>${esc(c.subject)}</strong><small>${fmtTime(c.start)} – ${fmtTime(c.end)}</small><small>${esc(c.room||"")}</small><div class="mini-actions"><button onclick="editClass(${c.id})">Edit</button><button onclick="deleteClass(${c.id})">Delete</button></div></div>`).join("")||'<div class="empty">No classes</div>'}</div>`).join("")}</div>`;
}
function renderSubjects(){
 let ss=allSubjects();
 document.getElementById("subjects").innerHTML=`<div class="subject-grid">${ss.map(s=>{let x=stats(s);return `<div class="card subject-card"><h3>${esc(s)}</h3><span class="muted">${x.p} attended · ${x.a} missed</span><div class="percent ${badge(x.pct)}">${x.pct}%</div><div class="bar"><i style="width:${x.pct}%"></i></div><p class="muted">${x.total?`Recorded classes: ${x.total}`:"No attendance recorded yet."}</p></div>`}).join("")||'<div class="panel empty">No subjects yet.</div>'}</div>`;
}
function renderHistory(){
 let rows=[];
 Object.entries(state.attendance).forEach(([k,v])=>{let [date,id]=k.split("_"),c=state.classes.find(x=>x.id===+id);if(c)rows.push({date,c,v})});
 rows.sort((a,b)=>b.date.localeCompare(a.date));
 document.getElementById("history").innerHTML=`<div class="panel"><h2>Attendance History</h2><div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Subject</th><th>Time</th><th>Status</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${new Date(r.date+"T00:00:00").toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"numeric"})}</td><td>${esc(r.c.subject)}</td><td>${fmtTime(r.c.start)}</td><td><span class="${r.v==="present"?"good":"bad"}">${r.v==="present"?"Present":"Absent"}</span></td></tr>`).join("")||'<tr><td colspan="4" class="empty">No attendance records yet.</td></tr>'}</tbody></table></div></div>`;
}
function render(){renderDashboard();renderTimetable();renderSubjects();renderHistory()}
function openClassModal(id=null){
 document.getElementById("modal").classList.remove("hidden");
 document.getElementById("modalTitle").textContent=id?"Edit Class":"Add Class";
 document.getElementById("editId").value=id||"";
 document.getElementById("day").innerHTML=DAYS.map(d=>`<option>${d}</option>`).join("");
 if(id){let c=state.classes.find(x=>x.id===id);document.getElementById("subject").value=c.subject;document.getElementById("day").value=c.day;document.getElementById("start").value=c.start;document.getElementById("end").value=c.end;document.getElementById("room").value=c.room||""}
 else document.getElementById("classForm").reset();
}
function closeModal(){document.getElementById("modal").classList.add("hidden")}
function editClass(id){openClassModal(id)}
function deleteClass(id){if(confirm("Delete this class? Existing attendance records for it will also be removed.")){state.classes=state.classes.filter(c=>c.id!==id);Object.keys(state.attendance).forEach(k=>{if(k.endsWith("_"+id))delete state.attendance[k]});save();render();toast("Class deleted")}}
document.getElementById("classForm").addEventListener("submit",e=>{
 e.preventDefault();let id=+document.getElementById("editId").value;
 let c={id:id||Date.now(),subject:document.getElementById("subject").value.trim(),day:document.getElementById("day").value,start:document.getElementById("start").value,end:document.getElementById("end").value,room:document.getElementById("room").value.trim()};
 if(c.end<=c.start)return alert("End time must be after start time.");
 if(id){let i=state.classes.findIndex(x=>x.id===id);state.classes[i]=c}else state.classes.push(c);
 save();closeModal();render();toast(id?"Class updated":"Class added");
});
document.querySelectorAll(".nav-btn").forEach(btn=>btn.addEventListener("click",()=>{
 document.querySelectorAll(".nav-btn").forEach(x=>x.classList.remove("active"));btn.classList.add("active");
 document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));document.getElementById(btn.dataset.page).classList.add("active");
 document.getElementById("pageTitle").textContent=btn.textContent.trim();
}));
function toast(msg){let x=document.getElementById("toast");x.textContent=msg;x.classList.add("show");setTimeout(()=>x.classList.remove("show"),1800)}
document.getElementById("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
render();
