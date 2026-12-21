export const brands = ["Hypermart","Hyfresh","Foodmart","Primo","Corporate"];
export const regions = ["Head Office (Tangerang)","Jabodetabek","Jawa Barat","Jawa Tengah & DIY","Jawa Timur","Sumatera","Kalimantan","Sulawesi","Bali","NTB","NTT","Maluku","Papua"];
export function validApply(s) {
  try {const u=new URL(s);return u.protocol==="https:" && u.hostname==="maganghub.kemnaker.go.id" && /^\/magang-nasional\/penyelenggara\/[^/]+/.test(u.pathname);}catch{return false;}
}
export function validMaps(s) {
  try {const u=new URL(s);return u.protocol==="https:" && (["maps.app.goo.gl","maps.google.com"].includes(u.hostname)||(["google.com","www.google.com","www.google.co.id"].includes(u.hostname)&&u.pathname.startsWith("/maps"))||(u.hostname==="goo.gl"&&u.pathname.startsWith("/maps/")));}catch{return false;}
}
export function mapUrl(s){return validMaps(s.mapsUrl)?s.mapsUrl:"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(s.name+", "+s.address);}
export function logo(s){return "assets/images/"+(s.brand==="Corporate"?"mppa putih.png":s.brand.toLowerCase()+".png");}
export function publicSnapshot(master) {
  return {revision:master.revision,batch:master.batch,stores:master.stores.filter(s=>!s.archived&&(s.placement||(s.open&&validApply(s.applyUrl)))).map(s=>({id:s.id,name:s.name,region:s.region,address:s.address,brand:s.brand,placement:s.placement,open:s.open&&validApply(s.applyUrl),applyUrl:s.open&&validApply(s.applyUrl)?s.applyUrl:"",mapsUrl:s.placement?mapUrl(s):""}))};
}
export function validateStore(s){
 if(!s.name.trim()||s.name.length>160||!s.address.trim()||s.address.length>250||!regions.includes(s.region)||!brands.includes(s.brand)) throw Error("Lengkapi nama, wilayah, brand dan alamat.");
 if(s.applyUrl&&(!validApply(s.applyUrl)||s.applyUrl.length>500))throw Error("Link MagangHub tidak valid.");
 if(s.mapsUrl&&(!validMaps(s.mapsUrl)||s.mapsUrl.length>1000))throw Error("Gunakan link Google Maps yang valid.");
 if(s.open&&!validApply(s.applyUrl))throw Error("Lowongan Open wajib memiliki link MagangHub.");
}
