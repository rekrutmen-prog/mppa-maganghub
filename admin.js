import {db,auth} from "./firebase-config.js";
import {GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {doc,getDoc,getDocs,collection,query,orderBy,limit,runTransaction,setDoc,deleteDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import {brands,regions,validateStore,publicSnapshot,recruitmentStatus} from "./model.js";
const $=id=>document.getElementById(id);
const ownerEmail="talentacquisitionmppa@gmail.com";
const masterRef=doc(db,"catalog","master"),publicRef=doc(db,"catalog","public");
let user=null,master=null,editing=null,busy=false,session=0;
const msg=t=>$("message").textContent=t;
function opt(select,items){for(const v of items){const o=document.createElement("option");o.value=v;o.textContent=v;select.append(o);}}
opt($("region"),regions);opt($("regionFilter"),regions);opt($("brand"),brands);
function visible(id,yes){$(id).hidden=!yes;}
const errorText=e=>e.code==="permission-denied"?"Akses ditolak. Periksa Firebase Rules dan akun admin.":e.message||String(e);
$("login").onclick=async()=>{try{await signInWithPopup(auth,new GoogleAuthProvider());}catch(e){msg(errorText(e));}};
$("logout").onclick=()=>signOut(auth);
onAuthStateChanged(auth,async u=>{
 const seq=++session;user=u;master=null;$("identity").textContent=u?.email||"";
 visible("logout",!!u);visible("dashboard",false);visible("initPanel",false);visible("loginPanel",!u);
 if(!u){msg("Silakan login.");return;}
 try{
  if(!u.emailVerified||(! (u.email===ownerEmail) && !(await getDoc(doc(db,"admins",u.email))).exists())){msg("Akun ini tidak terdaftar sebagai admin.");return;}
  if(seq!==session)return;
  await reload(seq);
 }catch(e){if(seq===session)msg(errorText(e));}
});
async function reload(seq=session){
 const snap=await getDoc(masterRef);if(seq!==session)return;
 if(!snap.exists()){visible("initPanel",user.email===ownerEmail);visible("dashboard",false);msg("Database belum diinisialisasi. Admin utama perlu mengimpor data.");return;}
 master=snap.data();visible("initPanel",false);visible("dashboard",true);visible("adminsPanel",user.email===ownerEmail);
 $("batch").value=master.batch;render();msg("Data siap. Setiap penyimpanan memperbarui portal publik.");
 if(user.email===ownerEmail)await loadAdmins();
}
async function save(next,action,expected,initial=false){
 if(busy)throw Error("Penyimpanan sedang berjalan.");busy=true;
 const actor=user, event=doc(collection(db,"activity"));
 try{
 const result=await runTransaction(db,async tx=>{
  const old=await tx.get(masterRef);
  if(initial?old.exists():!old.exists()||old.data().revision!==expected)throw Error("Data telah berubah. Klik Refresh, lalu ulangi perubahan.");
  const nextMaster={...next,revision:initial?1:expected+1,updatedAt:serverTimestamp(),updatedBy:actor.email};
  if(nextMaster.stores.length>300)throw Error("Maksimal 300 lokasi dalam versi ini.");
  if(new TextEncoder().encode(JSON.stringify(nextMaster.stores)).length>700000)throw Error("Data mendekati kapasitas dokumen. Hubungi pengelola sistem.");
  tx.set(masterRef,nextMaster);tx.set(publicRef,publicSnapshot(nextMaster));
  tx.set(event,{action,email:actor.email,at:serverTimestamp(),revision:nextMaster.revision});
  return nextMaster;
 });
 if(user?.uid===actor.uid){master=result;render();await reload();}
 return result;
 }finally{busy=false;}
}
$("seed").onclick=async()=>{const b=$("seed");b.disabled=true;try{const r=await fetch("./seed.json",{cache:"no-store"});if(!r.ok)throw Error("File seed.json tidak tersedia.");const stores=await r.json();if(stores.length!==77)throw Error("Data awal tidak lengkap.");stores.forEach(validateStore);await save({batch:"Batch 3 Angkatan 2 (2026)",stores},"Import 77 lokasi",0,true);msg("77 lokasi berhasil diimpor.");}catch(e){msg(errorText(e));}finally{b.disabled=false;}};
function render(){
 if(!master)return;
 const stores=master.stores;
 $("portalComingSoon").checked=master.portalComingSoon===true;
 $("portalModeLabel").textContent=master.portalComingSoon===true?"Coming Soon":"Live";
 $("total").textContent=stores.length;$("openCount").textContent=stores.filter(s=>recruitmentStatus(s)==="open").length;$("soonCount").textContent=stores.filter(s=>recruitmentStatus(s)==="comingSoon").length;$("placementCount").textContent=stores.filter(s=>s.placement&&!s.archived).length;
 const search=$("search").value.toLowerCase(),region=$("regionFilter").value,status=$("statusFilter").value;
 const visibleStores=stores.filter(s=>(s.name+" "+s.address).toLowerCase().includes(search)&&(!region||region===s.region)&&(!status||recruitmentStatus(s)===status));
 $("rows").replaceChildren();
 for(const s of visibleStores){
 const tr=document.createElement("tr");const info=document.createElement("td");const b=document.createElement("strong");b.textContent=s.name;const sm=document.createElement("small");sm.textContent=s.address;info.append(b,document.createElement("br"),sm);tr.append(info);
 for(const value of [s.region,({archived:"Archived",open:"Open",comingSoon:"Coming Soon",closed:"Closed"})[recruitmentStatus(s)],s.archived?"Hidden":s.placement?"Visible":"Hidden"]){const td=document.createElement("td");td.textContent=value;tr.append(td);}
 const td=document.createElement("td"),btn=document.createElement("button");btn.textContent="Edit";btn.onclick=()=>edit(s);const del=document.createElement("button");del.textContent="Delete";del.className="danger";
 const revision=master.revision;del.onclick=()=>removeStore(s,revision,del);td.append(btn,del);tr.append(td);$("rows").append(tr);
 }
 $("lastUpdate").textContent="Revision "+master.revision+" · "+(master.updatedBy||"");
}
for(const id of ["search","regionFilter","statusFilter"])$(id).addEventListener(id==="search"?"input":"change",render);
$("reload").onclick=()=>reload().catch(e=>msg(errorText(e)));
$("portalComingSoon").onchange=async()=>{
 const control=$("portalComingSoon"),next=control.checked,revision=master?.revision;
 if(!master||busy){control.checked=master?.portalComingSoon===true;return;}
 control.disabled=true;
 try {
  await save({...master,portalComingSoon:next},next?"Portal Coming Soon ON":"Portal Coming Soon OFF",revision);
  msg(next?"Coming Soon aktif. Portal pendaftaran menampilkan halaman Segera Hadir.":"Portal pendaftaran kembali Live.");
 }catch(e){msg(errorText(e));control.checked=master?.portalComingSoon===true;}
 finally{control.disabled=false;render();}
};
$("saveBatch").onclick=async()=>{try{const batch=$("batch").value.trim();if(!batch)throw Error("Nama batch wajib diisi.");await save({...master,batch},"Update label batch",master.revision);msg("Batch tersimpan.");}catch(e){msg(errorText(e));}};
function edit(s){editing={id:s?.id||crypto.randomUUID(),revision:master.revision};$("editorTitle").textContent=s?"Edit Store":"Add Store";
 for(const k of ["name","address","applyUrl","mapsUrl"])$(k).value=s?.[k]||"";
 $("brand").value=s?.brand||"Hypermart";$("region").value=s?.region||"Jabodetabek";$("recruitmentStatus").value=s&&!s.archived?recruitmentStatus(s):"closed";$("placement").checked=s?.placement??true;$("archived").checked=s?.archived||false;$("editError").textContent="";$("editor").showModal();}
$("add").onclick=()=>edit(null);$("cancel").onclick=()=>$("editor").close();
$("editForm").onsubmit=async e=>{e.preventDefault();const btn=$("saveStore");btn.disabled=true;
 try{
 const s={id:editing.id,name:$("name").value.trim(),address:$("address").value.trim(),brand:$("brand").value,region:$("region").value,applyUrl:$("applyUrl").value.trim(),mapsUrl:$("mapsUrl").value.trim(),open:$("recruitmentStatus").value==="open",comingSoon:$("recruitmentStatus").value==="comingSoon",placement:$("placement").checked,archived:$("archived").checked};
 if(s.archived){s.open=false;s.comingSoon=false;s.placement=false;}validateStore(s);
 const exists=master.stores.some(x=>x.id===s.id);
 if(master.stores.some(x=>x.id!==s.id&&x.name.toLowerCase()===s.name.toLowerCase()&&x.region===s.region))throw Error("Nama store sudah ada di wilayah ini.");
 await save({...master,stores:exists?master.stores.map(x=>x.id===s.id?s:x):[...master.stores,s]},(exists?"Edit ":"Tambah ")+s.name,editing.revision);
 $("editor").close();msg("Perubahan tersimpan dan dipublikasikan.");
 }catch(e){$("editError").textContent=errorText(e);}finally{btn.disabled=false;}
};
async function removeStore(s,revision,button){
 if(!master||master.revision!==revision){msg("Data telah berubah. Klik Refresh, lalu coba lagi.");return;}
 if(!confirm("Hapus permanen "+s.name+"? Store akan hilang dari database dan kedua portal. Tidak bisa dipulihkan melalui Admin Panel."))return;
 button.disabled=true;
 try {
  await save({...master,stores:master.stores.filter(x=>x.id!==s.id)},"Delete "+s.name,revision);
  msg("Store "+s.name+" telah dihapus dan perubahan dipublikasikan.");
 } catch(e){msg(errorText(e));}
 finally{button.disabled=false;}
}
async function loadAdmins(){
 const snaps=await getDocs(collection(db,"admins"));const div=$("adminList");div.replaceChildren();
 const p=document.createElement("p");p.textContent=ownerEmail+" (Admin utama)";div.append(p);
 for(const d of snaps.docs){const r=document.createElement("p");r.textContent=d.id+" ";const b=document.createElement("button");b.textContent="Cabut akses";b.onclick=async()=>{if(!confirm("Cabut akses "+d.id+"?"))return;try{await deleteDoc(d.ref);await loadAdmins();msg("Akses dicabut.");}catch(e){msg(errorText(e));}};r.append(b);div.append(r);}
}
$("addAdmin").onclick=async()=>{try{const email=$("newEmail").value.trim().toLowerCase();if(!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)||email===ownerEmail)throw Error("Masukkan email Google yang valid.");await setDoc(doc(db,"admins",email),{addedAt:serverTimestamp()});$("newEmail").value="";await loadAdmins();msg("Admin ditambahkan.");}catch(e){msg(errorText(e));}};
$("loadLog").onclick=async()=>{try{const q=await getDocs(query(collection(db,"activity"),orderBy("at","desc"),limit(30)));$("log").replaceChildren();for(const d of q.docs){const x=d.data(),p=document.createElement("p");p.textContent=(x.at?.toDate().toLocaleString("id-ID")||"")+" · "+x.email+" · "+x.action;$("log").append(p);}}catch(e){msg(errorText(e));}};
