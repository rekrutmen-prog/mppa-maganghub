import {db} from "./firebase-config.js";
import {doc,getDoc} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import {validApply,mapUrl,logo,brands} from "./model.js";
const select=document.querySelector("#locationFilter"),results=document.querySelector("#resultsContainer"),empty=document.querySelector("#emptyState"),list=document.querySelector("#jobsList"),helper=document.querySelector("#helperText");
const placement=document.body.dataset.mode==="placement";
const orig=helper.textContent;select.disabled=true;helper.textContent="Memuat daftar lokasi...";
function el(tag,cls,txt){const e=document.createElement(tag);e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function card(s){
 const a=el("a","group bg-white border border-gray-200 hover:border-mppaBlue rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-200 flex items-center gap-4");
 a.href=placement?mapUrl(s):s.applyUrl;a.target="_blank";a.rel="noopener noreferrer";
 a.setAttribute("aria-label",(placement?"Buka Google Maps: ":"Daftar MagangHub: ")+s.name);
 const imgBox=el("div","w-[100px] h-[100px] min-w-[100px] min-h-[100px] "+(s.brand==="Corporate"?"bg-mppaRed":"bg-white")+" rounded-xl border border-gray-100 flex items-center justify-center p-2 shadow-sm shrink-0");
 const img=el("img","max-h-full max-w-full object-contain");img.src=logo(s);img.alt=s.brand;imgBox.append(img);
 const info=el("div","flex-grow min-w-0");info.append(el("h4","font-bold text-gray-800 text-sm sm:text-base break-words group-hover:text-mppaBlue transition mb-1",s.name));
 const addr=el("p","text-xs sm:text-sm text-gray-500 flex items-start gap-2 leading-relaxed");addr.append(el("i","fa-solid fa-map-pin text-mppaRed shrink-0 mt-0.5"),el("span","",s.address));info.append(addr);a.append(imgBox,info);return a;
}
try{
 const snap=await getDoc(doc(db,"catalog","public"));
 if(!snap.exists())throw Error("Daftar lokasi belum dipublikasikan.");
 const data=snap.data();document.querySelector("#batchLabel").textContent=data.batch;
 const rows=data.stores.filter(s=>brands.includes(s.brand)&&(placement?s.placement:s.open&&validApply(s.applyUrl)));
 const locations=[...new Set(rows.map(s=>s.region))].sort((a,b)=>a==="Head Office (Tangerang)"?-1:b==="Head Office (Tangerang)"?1:a.localeCompare(b,"id"));
 for(const loc of locations){let opt=el("option","",loc);opt.value=loc;select.append(opt);}
 select.disabled=!locations.length;helper.textContent=locations.length?orig:"Belum ada lokasi yang tersedia.";
 select.addEventListener("change",()=>{list.replaceChildren(...rows.filter(s=>s.region===select.value).map(card));empty.classList.add("hidden");results.classList.remove("hidden");});
}catch(e){helper.textContent="Data belum dapat dimuat. Silakan coba lagi.";empty.querySelector("h3").textContent="Daftar lokasi belum tersedia";empty.querySelector("p").textContent="Muat ulang halaman atau hubungi tim Talent Acquisition.";console.error(e);}
