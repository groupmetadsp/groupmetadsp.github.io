(function(){
"use strict";
if(window.parent!==window)return;
var page=location.pathname.toLowerCase();
var isConfigurator=page.endsWith("/configurator.html");
var isMassing=page.endsWith("/massing.html");
if(!isConfigurator&&!isMassing)return;
var dock=document.createElement("div");
dock.className="meta-tool-jump";
var style=document.createElement("style");
style.textContent=".meta-tool-jump{position:fixed;top:10px;right:12px;z-index:1000001;display:flex;gap:7px;padding:6px;border:1px solid rgba(130,140,145,.35);border-radius:9px;background:rgba(247,249,250,.88);box-shadow:0 8px 24px rgba(21,38,50,.14);backdrop-filter:blur(12px)}.meta-start-pending .meta-tool-jump{visibility:visible!important}.meta-tool-jump button{min-height:34px;border:1px solid #b8c4ca;border-radius:7px;background:#fff;color:#273943;padding:7px 12px;font:700 12px Manrope,Inter,'Segoe UI',Arial,sans-serif;cursor:pointer}.meta-tool-jump button:hover{border-color:#b95228;color:#9b401e}.meta-tool-jump .primary{border-color:#b95228;background:#b95228;color:#fff}.meta-tool-jump .primary:hover{background:#a84822;color:#fff}@media(max-width:720px){.meta-tool-jump{top:auto;right:8px;bottom:8px}.meta-tool-jump button{padding:7px 9px}}";
document.head.appendChild(style);
function button(label,primary,handler){var b=document.createElement("button");b.type="button";b.textContent=label;if(primary)b.className="primary";b.addEventListener("click",handler);dock.appendChild(b);}
if(isConfigurator){
 button("← Массинг",false,function(){location.href="index.html#massing";});
 button("Передать этаж →",true,function(){
  try{
   if(typeof window.getMetaMassingPayload!=="function")throw Error("Конфигуратор ещё загружается");
   var payload=window.getMetaMassingPayload();
   payload.placementMode="create";
   localStorage.setItem("meta-floor-transfer-v1",JSON.stringify(payload));
   location.href="index.html#massing";
  }catch(err){alert(err&&err.message?err.message:String(err));}
 });
}else{
 button("← Конфигуратор",false,function(){location.href="index.html#configurator";});
}
document.body.appendChild(dock);
})();
