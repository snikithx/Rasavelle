
/* Rasavelle Digital Cookbook extensions — local-first, no external AI claims. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const read=(key,fallback)=>{try{const v=JSON.parse(localStorage.getItem('rasavelle_'+key));return v==null?fallback:v}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem('rasavelle_'+key,JSON.stringify(value))}catch(e){notify('Storage is full. Remove some data or photos and try again.')}};
const notify=msg=>{if(typeof toast==='function')toast(msg);else alert(msg)};
// The main recipe catalogue is intentionally independent from the 11 x 20 World Cuisine showcase below.
const allRecipes=()=>[...(typeof recipes!=='undefined'?recipes:[]),...read('personal_recipes',[])];
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validPages=['home','discover','meal-types','collections','about','saved-portal','cook-portal','ai-assistant','weekly-planner','my-cookbook','cook-with-what-you-have','explore-world','profile','personal-recipe-detail'];
document.querySelectorAll('.nav a[data-route]').forEach(a=>{
 if(validPages.includes(a.dataset.route))a.addEventListener('click',e=>{e.preventDefault();showPortal(a.dataset.route)});
});
const originalShow=window.showPortal;
if(typeof originalShow==='function'){
 window.showPortal=function(id,...args){originalShow(id,...args);if(id!=='my-cookbook')document.getElementById('personalRecipeDetail')?.classList.remove('is-open');if(id==='weekly-planner')renderWeek();if(id==='my-cookbook')renderJournal();if(id==='cook-with-what-you-have')renderPantry();if(id==='profile')renderProfile();};
}
document.querySelectorAll('[data-route]').forEach(a=>{if(validPages.includes(a.dataset.route))a.setAttribute('href','#'+a.dataset.route)});

// IndexedDB stores uploaded photographs as blobs, keeping large images out of localStorage.
const DB='rasavelle-media', STORE='photos';
function openMediaDB(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window)){resolve(null);return}const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function putPhoto(id,file){const db=await openMediaDB();if(!db)return '';return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(file,id);tx.oncomplete=()=>resolve('idb:'+id);tx.onerror=()=>reject(tx.error)})}
async function getPhoto(id){const db=await openMediaDB();if(!db)return '';return new Promise(resolve=>{const req=db.transaction(STORE).objectStore(STORE).get(id);req.onsuccess=()=>resolve(req.result?URL.createObjectURL(req.result):'');req.onerror=()=>resolve('')})}
async function deletePhoto(id){const db=await openMediaDB();if(db)db.transaction(STORE,'readwrite').objectStore(STORE).delete(id)}

// Weekly planner: category-aware meal slots and week-scoped persistent shopping lists.
let weekOffset=0;
const joinedAt=(()=>{let v=localStorage.getItem('rasavelle_join_date');if(!v){v=new Date().toISOString().slice(0,10);localStorage.setItem('rasavelle_join_date',v);}return new Date(v+'T00:00:00');})();
const slots=['Breakfast','Lunch','Snacks','Dinner'];
const mondayOf=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x;};
const weekStart=offset=>{const min=mondayOf(joinedAt),max=mondayOf(new Date(Date.now()+30*86400000));let d=new Date(min);d.setDate(d.getDate()+offset*7);if(d>max)d=max;return d;};
const weekKey=d=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const recipeCategory=r=>String(r.category||'').toLowerCase();
function recipesForSlot(slot,diet='All'){
 const raw=allRecipes().filter(r=>(diet==='All'||r.diet===diet)),seen=new Set();
 const list=raw.filter(r=>{const k=norm(r.title);if(seen.has(k))return false;seen.add(k);return true;});
 const exact=list.filter(r=>recipeCategory(r)===slot.toLowerCase());
 if(exact.length)return exact;
 if(slot==='Lunch')return list.filter(r=>['lunch','dinner'].includes(recipeCategory(r)));
 if(slot==='Dinner')return list.filter(r=>['dinner','lunch'].includes(recipeCategory(r)));
 if(slot==='Snacks')return list.filter(r=>['snacks','dessert'].includes(recipeCategory(r)));
 return [];
}
function renderWeek(){
 const start=weekStart(weekOffset),end=new Date(start);end.setDate(end.getDate()+6);
 $('weekLabel').textContent=`${start.toLocaleDateString(undefined,{month:'short',day:'numeric'})} – ${end.toLocaleDateString(undefined,{month:'short',day:'numeric'})}`;
 const plan=read('meal_plans',{}),key=weekKey(start),data=plan[key]||{};
 $('weekGrid').innerHTML=Array.from({length:7},(_,i)=>{
  const d=new Date(start);d.setDate(d.getDate()+i);const day=weekKey(d),dayData=data[day]||{};
  return `<article class="day-card"><div class="day-title">${d.toLocaleDateString(undefined,{weekday:'long'})}<small>${d.toLocaleDateString(undefined,{month:'short',day:'numeric'})}</small></div>${slots.map(slot=>{
   const id=dayData[slot],custom=typeof id==='string'&&id.startsWith('custom:')?decodeURIComponent(id.slice(7)):'';
   const r=!custom?allRecipes().find(x=>String(x.id)===String(id)):null;
   const options=recipesForSlot(slot).map(x=>`<option value="${escapeHTML(x.id)}" ${String(x.id)===String(id)?'selected':''}>${escapeHTML(x.title)}</option>`).join('');
   return `<div class="meal-slot"><small>${slot}</small>${r||custom?`<strong>${escapeHTML(custom||r.title)}</strong><button data-remove-meal="${day}|${slot}" aria-label="Remove ${slot}">×</button>`:`<span class="slot-empty">No meal planned</span>`}
    <div class="meal-choice-box">
      <select data-plan-meal="${day}|${slot}" aria-label="Choose ${slot} recipe"><option value="">＋ Choose from recipes</option>${options}</select>
      ${!r&&!custom?`<input type="text" maxlength="80" placeholder="Or type your own dish · press Enter" aria-label="Or type your own ${slot} dish" data-custom-meal-input="${day}|${slot}">`:''}
    </div>
   </div>`;
  }).join('')}</article>`;
 }).join('');syncWeekNav();
}
function updatePlan(day,slot,id){
 const plans=read('meal_plans',{}),key=weekKey(weekStart(weekOffset));plans[key]??={};plans[key][day]??={};
 if(id)plans[key][day][slot]=id;else delete plans[key][day][slot];
 write('meal_plans',plans);renderWeek();
}
function syncWeekNav(){const current=weekStart(weekOffset),min=mondayOf(joinedAt),max=mondayOf(new Date(Date.now()+30*86400000));$('prevWeek').disabled=current<=min;$('nextWeek').disabled=current>=max;}
$('prevWeek').onclick=()=>{const candidate=weekStart(weekOffset-1);if(candidate>=mondayOf(joinedAt)){weekOffset--;renderWeek();}};
$('nextWeek').onclick=()=>{const candidate=weekStart(weekOffset+1);if(candidate<=mondayOf(new Date(Date.now()+30*86400000))){weekOffset++;renderWeek();}};
$('weekGrid').addEventListener('change',e=>{if(e.target.matches('[data-plan-meal]')){const [day,slot]=e.target.dataset.planMeal.split('|');updatePlan(day,slot,e.target.value)}});
$('weekGrid').addEventListener('keydown',e=>{
 const input=e.target.closest('[data-custom-meal-input]');
 if(!input||e.key!=='Enter')return;
 e.preventDefault();
 const key=input.dataset.customMealInput,name=input.value.trim();
 if(!name){input.focus();return;}
 const [day,slot]=key.split('|');
 updatePlan(day,slot,'custom:'+encodeURIComponent(name));
 notify('Your custom dish was added to the meal plan.');
});
$('weekGrid').addEventListener('click',e=>{const b=e.target.closest('[data-remove-meal]');if(b){const [day,slot]=b.dataset.removeMeal.split('|');updatePlan(day,slot,'')}});
$('generateWeek').onclick=()=>{
 const diet=$('plannerDiet').value,plans=read('meal_plans',{}),key=weekKey(weekStart(weekOffset)),plan={};
 for(let i=0;i<7;i++){
  const d=new Date(weekStart(weekOffset));d.setDate(d.getDate()+i);const day=weekKey(d);plan[day]={};
  slots.forEach((slot,j)=>{const pool=recipesForSlot(slot,diet);if(pool.length){const seed=(i*7+j*3+Math.floor(Date.now()/86400000))%pool.length;plan[day][slot]=pool[seed].id;}});
 }
 plans[key]=plan;write('meal_plans',plans);renderWeek();notify('A balanced week has been planned.');
};
$('resetWeekBtn').onclick=()=>{
 if(!confirm('Reset only this week’s meals and shopping list? Other weeks will stay unchanged.'))return;
 const plans=read('meal_plans',{}),key=weekKey(weekStart(weekOffset));delete plans[key];write('meal_plans',plans);
 const lists=read('shopping_lists_by_week',{});delete lists[key];write('shopping_lists_by_week',lists);
 renderWeek();$('shoppingPanel').hidden=true;notify('This week has been reset.');
};
function buildShoppingItems(){
 const start=weekStart(weekOffset),key=weekKey(start),plans=read('meal_plans',{}),week=plans[key]||{},ids=Object.values(week).flatMap(day=>Object.values(day||{}));
 const counts=new Map();
 ids.forEach(id=>{
  if(typeof id==='string'&&id.startsWith('custom:')){
   const name=decodeURIComponent(id.slice(7));const item=`Dish: ${name}`;
   if(name)counts.set(item,(counts.get(item)||0)+1);
   return;
  }
  const r=allRecipes().find(x=>String(x.id)===String(id));(r?.ingredients||[]).forEach(raw=>{
   const item=String(raw).trim();if(item)counts.set(item,(counts.get(item)||0)+1);
  });
 });
 const stored=read('shopping_lists_by_week',{}),previous=stored[key]||{};
 return [...counts.keys()].map(item=>({id:norm(item),name:item,checked:!!previous[item]?.checked}));
}
function renderShoppingList(){
 const start=weekStart(weekOffset),key=weekKey(start),stored=read('shopping_lists_by_week',{});
 const list=stored[key]?.items||buildShoppingItems();
 $('shoppingWeekLabel').textContent=`Shopping list · ${start.toLocaleDateString(undefined,{month:'short',day:'numeric'})}`;
 $('shoppingItems').innerHTML=list.length?list.map(item=>`<label class="shopping-item"><input type="checkbox" data-shop-check="${escapeHTML(item.id)}" ${item.checked?'checked':''}> <span>${escapeHTML(item.name)}</span></label>`).join(''):'<p>Add meals to this week to build its shopping list.</p>';
}
$('shoppingListBtn').onclick=()=>{
 const start=weekStart(weekOffset),key=weekKey(start),stored=read('shopping_lists_by_week',{}),fresh=buildShoppingItems();
 // Keep the user's checked state and list snapshot stable until they reset the week.
 if(!stored[key]){stored[key]={items:fresh,createdAt:new Date().toISOString()};write('shopping_lists_by_week',stored);}
 renderShoppingList();$('shoppingPanel').hidden=false;
 $('shoppingPanel').scrollIntoView({behavior:'smooth',block:'start'});
};
$('shoppingItems').addEventListener('change',e=>{
 const box=e.target.closest('[data-shop-check]');if(!box)return;
 const key=weekKey(weekStart(weekOffset)),stored=read('shopping_lists_by_week',{});stored[key]??={items:buildShoppingItems()};
 const item=stored[key].items.find(x=>x.id===box.dataset.shopCheck);if(item)item.checked=box.checked;
 write('shopping_lists_by_week',stored);
});
$('closeShopping').onclick=()=>$('shoppingPanel').hidden=true;
$('viewShoppingListBtn').onclick=()=>{renderShoppingList();$('shoppingPanel').hidden=false;$('shoppingPanel').scrollIntoView({behavior:'smooth',block:'start'});};
// Personal recipe journal
function renderJournal(){const list=read('personal_recipes',[]),q=$('personalSearch').value.toLowerCase();$('personalCount').textContent=`${list.length} recipes`;const shown=list.filter(r=>(r.title+' '+r.cuisine).toLowerCase().includes(q));$('personalRecipeGrid').innerHTML=shown.map(r=>`<article class="card personal-card"><div class="photo">${r.photo?`<img data-photo-id="${r.photoId}" alt="${escapeHTML(r.title)}">`:'<div class="personal-placeholder">✦</div>'}</div><div class="card-body"><h3 class="card-title">${escapeHTML(r.title)}</h3><p class="desc">${escapeHTML(r.description)}</p><div class="meta"><span>${r.prep+r.cook} min</span><button class="personal-view-btn" data-view-personal="${escapeHTML(r.id)}" type="button" onclick="event.preventDefault();event.stopPropagation();return window.openPersonalRecipePortal(this.dataset.viewPersonal);">View recipe <span aria-hidden="true">↗</span></button></div></div></article>`).join('')||'<p class="empty">Your recipe journal is waiting for its first story.</p>';shown.forEach(async r=>{if(r.photoId){const img=document.querySelector(`[data-photo-id="${r.photoId}"]`);if(img)img.src=await getPhoto(r.photoId)}})}
function showPersonalRecipe(r){
 if(!r)return;
 const lines=v=>Array.isArray(v)?v:(typeof v==='string'?v.split(/\r?\n/).map(x=>x.trim()).filter(Boolean):[]);
 const ingredients=lines(r.ingredients||r.ingredientList||r.ingredientsText);
 const steps=lines(r.steps||r.method||r.instructions||r.directions);
 const notes=String(r.notes||r.cookingNotes||'').trim();
 const host=$('personalRecipeDetailPage');
 const portal=$('personal-recipe-detail');
 if(!host||!portal){notify('The personal recipe detail page is missing. Please update the website files.');return;}
 const safeTitle=escapeHTML(r.title||'My recipe');
 host.innerHTML=`<div class="personal-recipe-toolbar"><button class="chip" id="detailEditRecipe" type="button">Edit this recipe</button><button class="chip danger-link" id="detailDeleteRecipe" type="button">Delete this recipe</button></div>
  <div class="eyebrow">YOUR PERSONAL COOKBOOK</div>
  <div class="personal-detail-layout ${r.photoId||r.photo?'has-photo':'text-only'}">
   ${r.photoId||r.photo?`<div class="personal-detail-photo" id="personalDetailPhoto"><span>Loading photo…</span></div>`:''}
   <div class="personal-detail-content">
    <div class="eyebrow">${escapeHTML(r.cuisine||'Personal recipe')} · ${escapeHTML(r.category||'Recipe')} · ${escapeHTML(r.diet||'Personal')}</div>
    <h1>${safeTitle}</h1>
    ${r.description?`<p class="personal-detail-description">${escapeHTML(r.description).replace(/\r?\n/g,'<br>')}</p>`:''}
    <div class="personal-detail-meta">${Number(r.prep)||0} min preparation · ${Number(r.cook)||0} min cooking · ${Number(r.servings)||1} servings</div>
   </div>
  </div>
  <div class="personal-detail-columns">
   <section><h2>Ingredients</h2>${ingredients.length?`<ul>${ingredients.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul>`:'<p>No ingredients were entered when this recipe was saved.</p>'}</section>
   <section><h2>Step-by-step method</h2>${steps.length?`<ol>${steps.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ol>`:'<p>No cooking steps were entered when this recipe was saved.</p>'}</section>
  </div>
  ${notes?`<section class="personal-detail-notes"><h2>Your cooking notes</h2><p>${escapeHTML(notes).replace(/\r?\n/g,'<br>')}</p></section>`:''}`;
 // Use the app's actual portal router, then enforce visibility so the detail page
 // cannot remain hidden behind the journal when opened from a dynamically rendered card.
 if(typeof window.showPortal==='function')window.showPortal('personal-recipe-detail');
 document.querySelectorAll('.portal-page').forEach(page=>{
   const active=page.id==='personal-recipe-detail';
   page.hidden=!active;
   page.style.display=active?'':'none';
 });
 portal.hidden=false;
 portal.style.display='';
 portal.classList.add('is-open');
 window.scrollTo({top:0,behavior:'smooth'});
 $('detailEditRecipe').onclick=()=>{if(typeof window.showPortal==='function')window.showPortal('my-cookbook');$('personalRecipeId').value=r.id;$('personalTitle').value=r.title||'';$('personalDescription').value=r.description||'';$('personalPrep').value=r.prep||0;$('personalCook').value=r.cook||0;$('personalServings').value=r.servings||1;$('personalCuisine').value=r.cuisine||'';$('personalCategory').value=r.category||'Dinner';$('personalDiet').value=r.diet||'Vegetarian';$('personalIngredients').value=lines(r.ingredients).join('\\n');$('personalSteps').value=lines(r.steps).join('\\n');$('personalNotes').value=r.notes||'';$('personalFormTitle').textContent='Edit your recipe';$('personalRecipeForm').scrollIntoView({behavior:'smooth'});};
 $('detailDeleteRecipe').onclick=()=>{if(!confirm('Delete this personal recipe? This cannot be undone.'))return;const saved=read('personal_recipes',[]);write('personal_recipes',saved.filter(item=>String(item.id)!==String(r.id)));if(r.photoId)deletePhoto(r.photoId);if(typeof window.showPortal==='function')window.showPortal('my-cookbook');renderJournal();notify('Recipe deleted from your cookbook.');};
 if(r.photoId)getPhoto(r.photoId).then(url=>{const box=$('personalDetailPhoto');if(!box)return;if(url)box.innerHTML=`<img src="${url}" alt="${safeTitle}">`;else box.innerHTML='<span>Photo unavailable</span>';});
 else if(r.photo&&!String(r.photo).startsWith('idb:')){const box=$('personalDetailPhoto');if(box)box.innerHTML=`<img src="${escapeHTML(r.photo)}" alt="${safeTitle}">`;}
}

window.openPersonalRecipePortal=function(recipeId){
 try{
  const saved=read('personal_recipes',[]);
  const recipe=saved.find(item=>String(item.id)===String(recipeId));
  if(!recipe){notify('This saved recipe could not be found. Please refresh My Cookbook and try again.');return false;}
  showPersonalRecipe(recipe);
  return true;
 }catch(error){
  console.error('Unable to open saved personal recipe:',error);
  notify('Sorry, this recipe could not be opened. Please try again.');
  return false;
 }
};
window.showPersonalRecipe = showPersonalRecipe;
$('backToJournal').onclick=()=>showPortal('my-cookbook');
$('personalRecipeForm').addEventListener('submit',async e=>{
 e.preventDefault();
 const enteredIngredients=$('personalIngredients').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const enteredSteps=$('personalSteps').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(!$('personalTitle').value.trim()){notify('Please add a recipe name before saving.');$('personalTitle').focus();return;}
 if(!enteredIngredients.length){notify('Please add the ingredients for your recipe, one per line.');$('personalIngredients').focus();return;}
 if(!enteredSteps.length){notify('Please add the cooking steps in order, one step per line.');$('personalSteps').focus();return;}
 const id=$('personalRecipeId').value||'p'+Date.now(),list=read('personal_recipes',[]),old=list.find(r=>r.id===id),file=$('personalPhoto').files[0];let photoId=old?.photoId||'';if(file){photoId=id;await putPhoto(photoId,file)}const item={id,title:$('personalTitle').value.trim(),description:$('personalDescription').value.trim(),prep:+$('personalPrep').value||0,cook:+$('personalCook').value||0,servings:+$('personalServings').value||1,cuisine:$('personalCuisine').value.trim(),category:$('personalCategory').value,diet:$('personalDiet').value,ingredients:enteredIngredients,steps:enteredSteps,notes:$('personalNotes').value,photo:photoId?'idb:'+photoId:'',photoId};const idx=list.findIndex(r=>r.id===id);if(idx>=0)list[idx]=item;else list.unshift(item);write('personal_recipes',list);e.target.reset();$('personalRecipeId').value='';$('personalFormTitle').textContent='Add your own recipe';renderJournal();notify('Recipe saved to your journal.')});
$('cancelPersonalEdit').onclick=()=>{$('personalRecipeForm').reset();$('personalRecipeId').value='';$('personalFormTitle').textContent='Add your own recipe'};
$('personalSearch').addEventListener('input',renderJournal);
$('personalRecipeGrid').addEventListener('click',e=>{
 const view=e.target.closest('[data-view-personal]');
 const edit=e.target.closest('[data-edit-personal]');
 const del=e.target.closest('[data-delete-personal]');
 const list=read('personal_recipes',[]);
 if(view){
  const recipe=list.find(x=>String(x.id)===String(view.dataset.viewPersonal));
  if(recipe){window.openPersonalRecipePortal(recipe.id);}
  else notify('This saved recipe could not be found. Please refresh your cookbook and try again.');
  return;
 }
 if(edit){const r=list.find(x=>x.id===edit.dataset.editPersonal);if(!r)return;$('personalRecipeId').value=r.id;$('personalTitle').value=r.title;$('personalDescription').value=r.description;$('personalPrep').value=r.prep;$('personalCook').value=r.cook;$('personalServings').value=r.servings;$('personalCuisine').value=r.cuisine;$('personalCategory').value=r.category;$('personalDiet').value=r.diet||'Vegetarian';$('personalIngredients').value=r.ingredients.join('\n');$('personalSteps').value=r.steps.join('\n');$('personalNotes').value=r.notes;$('personalFormTitle').textContent='Edit your recipe';$('personalRecipeForm').scrollIntoView({behavior:'smooth'})}if(del&&confirm('Delete this personal recipe?')){const r=list.find(x=>x.id===del.dataset.deletePersonal);write('personal_recipes',list.filter(x=>x.id!==del.dataset.deletePersonal));if(r?.photoId)deletePhoto(r.photoId);renderJournal();notify('Recipe deleted.')}});

// Pantry matcher with normalized ingredient matching and an actual local recipe builder.
let pantry=read('pantry_ingredients',[]);
const norm=s=>String(s).toLowerCase().replace(/\([^)]*\)/g,' ').replace(/[^a-z0-9 ]/g,' ').replace(/\b\d+(?:\.\d+)?\b/g,' ').replace(/\b(cup|cups|tbsp|tsp|tablespoon|teaspoon|g|kg|ml|l|oz|pinch|of|fresh|chopped|diced|minced|large|small|medium)\b/g,' ').replace(/\s+/g,' ').trim();
function ingredientMatches(a,b){
 const x=norm(a),y=norm(b);if(!x||!y)return false;
 const synonyms={'tomatoes':'tomato','potatoes':'potato','onions':'onion','eggs':'egg','chillies':'chilli','chilies':'chilli','capsicums':'capsicum','bell pepper':'capsicum','bell peppers':'capsicum','scallions':'spring onion','green onion':'spring onion','yoghurt':'yogurt'};
 const canon=s=>synonyms[s]||s;
 return canon(x)===canon(y)||canon(x).split(' ').some(t=>t.length>2&&canon(y).split(' ').includes(t));
}
function recipeIngredients(r){return (r.ingredients||[]).map(x=>String(x).trim()).filter(Boolean);}
function renderPantry(){
 const suggestions=[...new Set(allRecipes().flatMap(r=>recipeIngredients(r).map(x=>x.replace(/^\s*[\d./]+\s*/,'').trim())).filter(Boolean))].slice(0,300);
 $('ingredientSuggestions').innerHTML=suggestions.map(s=>`<option value="${escapeHTML(s)}">`).join('');
 $('ingredientChips').innerHTML=pantry.map(x=>`<button class="ingredient-chip" data-remove-pantry="${escapeHTML(x)}" type="button">${escapeHTML(x)} ×</button>`).join('');
 const diet=$('ingredientDiet').value,time=+$('ingredientTime').value;
 const candidates=allRecipes().filter(r=>(diet==='All'||r.diet===diet)&&((Number(r.time)||Number(r.prep||0)+Number(r.cook||0)||999)<=time));
 const matches=candidates.map(r=>{
  const ingredients=recipeIngredients(r),have=ingredients.filter(w=>pantry.some(p=>ingredientMatches(w,p))),missing=ingredients.filter(w=>!pantry.some(p=>ingredientMatches(w,p)));
  return {r,have,missing,score:have.length/Math.max(ingredients.length,1)};
 }).filter(x=>x.have.length).sort((a,b)=>a.missing.length-b.missing.length||b.score-a.score);
 const groups=[
  ['Can cook now',matches.filter(x=>x.missing.length===0)],
  ['Missing a few ingredients',matches.filter(x=>x.missing.length>0&&x.missing.length<=3)],
  ['Alternative recipe suggestions',matches.filter(x=>x.missing.length>3).slice(0,12)]
 ];
 $('ingredientMatches').innerHTML=groups.map(([title,items])=>`<section class="match-group"><h3>${title}</h3>${items.slice(0,8).map(x=>`<article class="match-card"><strong>${escapeHTML(x.r.title)}</strong><small>Have: ${x.have.map(escapeHTML).join(', ')}</small><small>Missing: ${x.missing.length?x.missing.map(escapeHTML).join(', '):"Nothing — you're ready!"}</small><button class="chip" data-open-match="${escapeHTML(x.r.id)}" type="button">View recipe</button></article>`).join('')||`<p class="sub">${pantry.length?'No matches yet. Add more ingredients or loosen the filters.':'Add ingredients from your kitchen to see matching recipes.'}</p>`}</section>`).join('');
}
$('ingredientForm').onsubmit=e=>{e.preventDefault();const v=$('ingredientInput').value.trim();if(v&&!pantry.some(x=>ingredientMatches(x,v)))pantry.push(v);$('ingredientInput').value='';write('pantry_ingredients',pantry);renderPantry()};
$('ingredientChips').onclick=e=>{const b=e.target.closest('[data-remove-pantry]');if(b){pantry=pantry.filter(x=>x!==b.dataset.removePantry);write('pantry_ingredients',pantry);renderPantry()}};
$('ingredientDiet').onchange=renderPantry;$('ingredientTime').onchange=renderPantry;
$('resetPantryIngredients').onclick=()=>{
 if(!pantry.length&&!$('generatedPantryRecipe').innerHTML)return;
 pantry=[];write('pantry_ingredients',[]);
 $('ingredientInput').value='';
 $('generatedPantryRecipe').innerHTML='';
 renderPantry();
 notify('Your ingredient list has been reset.');
};

$('ingredientMatches').onclick=e=>{const b=e.target.closest('[data-open-match]');if(!b)return;const r=allRecipes().find(x=>String(x.id)===b.dataset.openMatch);if(!r)return;if(String(r.id).startsWith('p')){showPersonalRecipe(r);return}openRecipe(Number(r.id));};
$('generatePantryRecipe').onclick=()=>{
 const diet=$('ingredientDiet').value,time=+$('ingredientTime').value;
 const available=allRecipes().filter(r=>(diet==='All'||r.diet===diet)&&((Number(r.time)||Number(r.prep||0)+Number(r.cook||0)||999)<=time));
 const scored=available.map(r=>{const ing=recipeIngredients(r),have=ing.filter(x=>pantry.some(p=>ingredientMatches(x,p)));return {r,have,missing:ing.filter(x=>!pantry.some(p=>ingredientMatches(x,p)))};}).filter(x=>x.have.length).sort((a,b)=>a.missing.length-b.missing.length);
 const best=scored[0];$('generatedPantryRecipe').innerHTML=best?`<article class="generated-recipe"><div class="eyebrow">Best match from your pantry</div><h3>${escapeHTML(best.r.title)}</h3><p>${best.missing.length?`You have ${best.have.length} ingredients. You'll need: ${best.missing.map(escapeHTML).join(', ')}.`:'You already have everything needed.'}</p><button class="primary-btn" type="button" data-generated-open="${escapeHTML(best.r.id)}">Open recipe</button></article>`:'<p class="sub">Add at least one ingredient to generate a recipe suggestion.</p>';
};
$('generatedPantryRecipe').onclick=e=>{const b=e.target.closest('[data-generated-open]');if(!b)return;const r=allRecipes().find(x=>String(x.id)===b.dataset.generatedOpen);if(r){if(String(r.id).startsWith('p'))showPersonalRecipe(r);else openRecipe(Number(r.id));}};
// World cuisines
const cuisineDirectory=[["Indian", "🇮🇳", "Regional classics, spice-rich curries", ["Hyderabadi biryani", "Masala dosa", "Idli sambar", "Chole bhature", "Palak paneer", "Butter chicken", "Rogan josh", "Pav bhaji", "Dal makhani", "Aloo paratha", "Pani puri", "Vada pav", "Poha", "Dhokla", "Appam with stew", "Kadai paneer", "Fish curry", "Litti chokha", "Mysore pak", "Gulab jamun"]], ["Italian", "🇮🇹", "Pasta, risotto and rustic favourites", ["Margherita pizza", "Spaghetti carbonara", "Lasagna", "Risotto alla Milanese", "Pesto pasta", "Gnocchi", "Ravioli", "Fettuccine Alfredo", "Bruschetta", "Caprese salad", "Eggplant parmigiana", "Minestrone", "Arancini", "Osso buco", "Polenta", " focaccia", "Tiramisu", "Panna cotta", "Cannoli", "Gelato"]], ["Mexican", "🇲🇽", "Tacos, salsas and comforting staples", ["Beef tacos", "Chicken enchiladas", "Chiles rellenos", "Pozole", "Tamales", "Quesadillas", "Guacamole", "Elote", "Chilaquiles", "Mole poblano", "Carnitas", "Tostadas", "Sopes", "Birria", "Fajitas", "Huevos rancheros", "Menudo", "Mexican rice", "Tres leches cake", "Flan"]], ["Chinese", "🇨🇳", "Regional noodles, dumplings and wok dishes", ["Mapo tofu", "Kung pao chicken", "Peking duck", "Xiao long bao", "Chow mein", "Dan dan noodles", "Hot and sour soup", "Spring rolls", "Char siu", "Sweet and sour pork", "Congee", "Scallion pancakes", "Wonton soup", "Twice-cooked pork", "Beef chow fun", "Egg fried rice", "Sichuan dry-fried green beans", "Zhajiangmian", "Red-braised pork", "Mooncakes"]], ["Japanese", "🇯🇵", "Balanced bowls, noodles and delicate sweets", ["Sushi rolls", "Ramen", "Tempura", "Chicken katsu curry", "Okonomiyaki", "Onigiri", "Soba noodles", "Udon", "Miso soup", "Yakitori", "Tonkatsu", "Takoyaki", "Gyoza", "Donburi", "Oyakodon", "Chawanmushi", "Japanese curry", "Teriyaki salmon", "Dorayaki", "Mochi"]], ["Korean", "🇰🇷", "Fermented flavours, barbecue and street food", ["Bibimbap", "Kimchi jjigae", "Bulgogi", "Japchae", "Tteokbokki", "Korean fried chicken", "Samgyeopsal", "Kimchi fried rice", "Sundubu jjigae", "Kimbap", "Galbi", "Jajangmyeon", "Haemul pajeon", "Bossam", "Naengmyeon", "Dakgalbi", "Mandu", "Gamjatang", "Hotteok", "Bingsu"]], ["Thai", "🇹🇭", "Fragrant curries, herbs and noodle dishes", ["Pad Thai", "Green curry", "Tom yum soup", "Tom kha gai", "Massaman curry", "Pad kra pao", "Som tam", "Thai fried rice", "Panang curry", "Khao soi", "Larb gai", "Mango sticky rice", "Satay", "Thai fish cakes", "Drunken noodles", "Yum woon sen", "Boat noodles", "Thai basil tofu", "Pandan chicken", "Tub tim grob"]], ["French", "🇫🇷", "Bistro classics, pastry and regional cooking", ["Coq au vin", "Beef bourguignon", "Ratatouille", "Quiche Lorraine", "French onion soup", "Croque monsieur", "Bouillabaisse", "Duck confit", "Steak frites", "Nicoise salad", "Cassoulet", "Tarte tatin", "Crêpes", "Soufflé", "Ratatouille tart", "Gratin dauphinois", "Madeleines", "Éclairs", "Crème brûlée", "Macarons"]], ["Mediterranean", "🌿", "Bright salads, grilled dishes and grains", ["Greek salad", "Shakshuka", "Falafel", "Hummus", "Tabbouleh", "Moussaka", "Spanakopita", "Chicken souvlaki", "Baba ganoush", "Fattoush", "Dolma", "Lentil soup", "Grilled halloumi", "Lemon potatoes", "Couscous salad", "Stuffed peppers", "Pita and tzatziki", "Harissa prawns", "Baklava", "Orange semolina cake"]], ["American", "🇺🇸", "Comfort food, barbecue and classic bakes", ["Classic cheeseburger", "BBQ ribs", "Mac and cheese", "Buttermilk pancakes", "Fried chicken", "Clam chowder", "Buffalo wings", "Cornbread", "Pulled pork sandwich", "New England lobster roll", "Jambalaya", "Gumbo", "Meatloaf", "Chicken pot pie", "Cobb salad", "Biscuits and gravy", "Apple pie", "Pecan pie", "Brownies", "New York cheesecake"]], ["Middle Eastern", "🧆", "Mezze, fragrant rice and grilled favourites", ["Chicken shawarma", "Lamb kebab", "Mujadara", "Kibbeh", "Fattoush", "Hummus", "Baba ganoush", "Tabbouleh", "Mansaf", "Maqluba", "Kabsa", "Falafel", "Manakish", "Shish tawook", "Ful medames", "Kofta", "Warak enab", "Freekeh pilaf", "Kunafa", "Basbousa"]]];
const cuisineImageOverrides={  "Mexican|Beef tacos":"assets/images/mexican-beef-tacos.webp",
  "Mexican|Chicken enchiladas":"assets/images/mexican-chicken-enchiladas.webp",
  "Mexican|Chiles rellenos":"assets/images/mexican-chiles-rellenos.webp",
  "Mexican|Pozole":"assets/images/mexican-pozole.webp",
  "Mexican|Tamales":"assets/images/mexican-tamales.webp",
  "Mexican|Quesadillas":"assets/images/mexican-quesadillas.webp",
  "Mexican|Guacamole":"assets/images/mexican-guacamole.webp",
  "Mexican|Elote":"assets/images/mexican-elote.webp",
  "Mexican|Chilaquiles":"assets/images/mexican-chilaquiles.webp",
  "Mexican|Mole poblano":"assets/images/mexican-mole-poblano.webp",
  "Mexican|Carnitas":"assets/images/mexican-carnitas.webp",
  "Mexican|Tostadas":"assets/images/mexican-tostadas.webp",
  "Mexican|Sopes":"assets/images/mexican-sopes.webp",
  "Mexican|Birria":"assets/images/mexican-birria.webp",
  "Mexican|Fajitas":"assets/images/mexican-fajitas.webp",
  "Mexican|Huevos rancheros":"assets/images/mexican-huevos-rancheros.webp",
  "Mexican|Menudo":"assets/images/mexican-menudo.webp",
  "Mexican|Mexican rice":"assets/images/mexican-mexican-rice.webp",
  "Mexican|Tres leches cake":"assets/images/mexican-tres-leches-cake.webp",
  "Mexican|Flan":"assets/images/mexican-flan.webp",
  "Korean|Bibimbap":"assets/images/korean-bibimbap.webp",
  "Korean|Kimchi jjigae":"assets/images/korean-kimchi-jjigae.webp",
  "Korean|Bulgogi":"assets/images/korean-bulgogi.webp",
  "Korean|Japchae":"assets/images/korean-japchae.webp",
  "Korean|Tteokbokki":"assets/images/korean-tteokbokki.webp",
  "Korean|Korean fried chicken":"assets/images/korean-korean-fried-chicken.webp",
  "Korean|Samgyeopsal":"assets/images/korean-samgyeopsal.webp",
  "Korean|Kimchi fried rice":"assets/images/korean-kimchi-fried-rice.webp",
  "Korean|Sundubu jjigae":"assets/images/korean-sundubu-jjigae.webp",
  "Korean|Kimbap":"assets/images/korean-kimbap.webp",
  "Korean|Galbi":"assets/images/korean-galbi.webp",
  "Korean|Jajangmyeon":"assets/images/korean-jajangmyeon.webp",
  "Korean|Haemul pajeon":"assets/images/korean-haemul-pajeon.webp",
  "Korean|Bossam":"assets/images/korean-bossam.webp",
  "Korean|Naengmyeon":"assets/images/korean-naengmyeon.webp",
  "Korean|Dakgalbi":"assets/images/korean-dakgalbi.webp",
  "Korean|Mandu":"assets/images/korean-mandu.webp",
  "Korean|Gamjatang":"assets/images/korean-gamjatang.webp",
  "Korean|Hotteok":"assets/images/korean-hotteok.webp",
  "Korean|Bingsu":"assets/images/korean-bingsu.webp",
  "Thai|Pad Thai":"assets/images/thai-pad-thai.webp",
  "Thai|Green curry":"assets/images/thai-green-curry.webp",
  "Thai|Tom yum soup":"assets/images/thai-tom-yum-soup.webp",
  "Thai|Tom kha gai":"assets/images/thai-tom-kha-gai.webp",
  "Thai|Massaman curry":"assets/images/thai-massaman-curry.webp",
  "Thai|Pad kra pao":"assets/images/thai-pad-kra-pao.webp",
  "Thai|Som tam":"assets/images/thai-som-tam.webp",
  "Thai|Thai fried rice":"assets/images/thai-thai-fried-rice.webp",
  "Thai|Panang curry":"assets/images/thai-panang-curry.webp",
  "Thai|Khao soi":"assets/images/thai-khao-soi.webp",
  "Thai|Larb gai":"assets/images/thai-larb-gai.webp",
  "Thai|Mango sticky rice":"assets/images/thai-mango-sticky-rice.webp",
  "Thai|Satay":"assets/images/thai-satay.webp",
  "Thai|Thai fish cakes":"assets/images/thai-thai-fish-cakes.webp",
  "Thai|Drunken noodles":"assets/images/thai-drunken-noodles.webp",
  "Thai|Yum woon sen":"assets/images/thai-yum-woon-sen.webp",
  "Thai|Boat noodles":"assets/images/thai-boat-noodles.webp",
  "Thai|Thai basil tofu":"assets/images/thai-thai-basil-tofu.webp",
  "Thai|Pandan chicken":"assets/images/thai-pandan-chicken.webp",
  "Thai|Tub tim grob":"assets/images/thai-tub-tim-grob.webp",
  "French|Coq au vin":"assets/images/french-coq-au-vin.webp",
  "French|Beef bourguignon":"assets/images/french-beef-bourguignon.webp",
  "French|Ratatouille":"assets/images/french-ratatouille.webp",
  "French|Quiche Lorraine":"assets/images/french-quiche-lorraine.webp",
  "French|French onion soup":"assets/images/french-french-onion-soup.webp",
  "French|Croque monsieur":"assets/images/french-croque-monsieur.webp",
  "French|Bouillabaisse":"assets/images/french-bouillabaisse.webp",
  "French|Duck confit":"assets/images/french-duck-confit.webp",
  "French|Steak frites":"assets/images/french-steak-frites.webp",
  "French|Nicoise salad":"assets/images/french-nicoise-salad.webp",
  "French|Cassoulet":"assets/images/french-cassoulet.webp",
  "French|Tarte tatin":"assets/images/french-tarte-tatin.webp",
  "French|Crêpes":"assets/images/french-cr-pes.webp",
  "French|Soufflé":"assets/images/french-souffl.webp",
  "French|Ratatouille tart":"assets/images/french-ratatouille-tart.webp",
  "French|Gratin dauphinois":"assets/images/french-gratin-dauphinois.webp",
  "French|Madeleines":"assets/images/french-madeleines.webp",
  "French|Éclairs":"assets/images/french-clairs.webp",
  "French|Crème brûlée":"assets/images/french-cr-me-br-l-e.webp",
  "French|Macarons":"assets/images/french-macarons.webp",
  "Mediterranean|Greek salad":"assets/images/mediterranean-greek-salad.webp",
  "Mediterranean|Shakshuka":"assets/images/mediterranean-shakshuka.webp",
  "Mediterranean|Falafel":"assets/images/mediterranean-falafel.webp",
  "Mediterranean|Hummus":"assets/images/mediterranean-hummus.webp",
  "Mediterranean|Tabbouleh":"assets/images/mediterranean-tabbouleh.webp",
  "Mediterranean|Moussaka":"assets/images/mediterranean-moussaka.webp",
  "Mediterranean|Spanakopita":"assets/images/mediterranean-spanakopita.webp",
  "Mediterranean|Chicken souvlaki":"assets/images/mediterranean-chicken-souvlaki.webp",
  "Mediterranean|Baba ganoush":"assets/images/mediterranean-baba-ganoush.webp",
  "Mediterranean|Fattoush":"assets/images/mediterranean-fattoush.webp",
  "Mediterranean|Dolma":"assets/images/mediterranean-dolma.webp",
  "Mediterranean|Lentil soup":"assets/images/mediterranean-lentil-soup.webp",
  "Mediterranean|Grilled halloumi":"assets/images/mediterranean-grilled-halloumi.webp",
  "Mediterranean|Lemon potatoes":"assets/images/mediterranean-lemon-potatoes.webp",
  "Mediterranean|Couscous salad":"assets/images/mediterranean-couscous-salad.webp",
  "Mediterranean|Stuffed peppers":"assets/images/mediterranean-stuffed-peppers.webp",
  "Mediterranean|Pita and tzatziki":"assets/images/mediterranean-pita-and-tzatziki.webp",
  "Mediterranean|Harissa prawns":"assets/images/mediterranean-harissa-prawns.webp",
  "Mediterranean|Baklava":"assets/images/mediterranean-baklava.webp",
  "Mediterranean|Orange semolina cake":"assets/images/mediterranean-orange-semolina-cake.webp",
  "American|Classic cheeseburger":"assets/images/american-classic-cheeseburger.webp",
  "American|BBQ ribs":"assets/images/american-bbq-ribs.webp",
  "American|Mac and cheese":"assets/images/american-mac-and-cheese.webp",
  "American|Buttermilk pancakes":"assets/images/american-buttermilk-pancakes.webp",
  "American|Fried chicken":"assets/images/american-fried-chicken.webp",
  "American|Clam chowder":"assets/images/american-clam-chowder.webp",
  "American|Buffalo wings":"assets/images/american-buffalo-wings.webp",
  "American|Cornbread":"assets/images/american-cornbread.webp",
  "American|Pulled pork sandwich":"assets/images/american-pulled-pork-sandwich.webp",
  "American|New England lobster roll":"assets/images/american-new-england-lobster-roll.webp",
  "American|Jambalaya":"assets/images/american-jambalaya.webp",
  "American|Gumbo":"assets/images/american-gumbo.webp",
  "American|Meatloaf":"assets/images/american-meatloaf.webp",
  "American|Chicken pot pie":"assets/images/american-chicken-pot-pie.webp",
  "American|Cobb salad":"assets/images/american-cobb-salad.webp",
  "American|Biscuits and gravy":"assets/images/american-biscuits-and-gravy.webp",
  "American|Apple pie":"assets/images/american-apple-pie.webp",
  "American|Pecan pie":"assets/images/american-pecan-pie.webp",
  "American|Brownies":"assets/images/american-brownies.webp",
  "American|New York cheesecake":"assets/images/american-new-york-cheesecake.webp",
  "Middle Eastern|Chicken shawarma":"assets/images/middle-eastern-chicken-shawarma.webp",
  "Middle Eastern|Lamb kebab":"assets/images/middle-eastern-lamb-kebab.webp",
  "Middle Eastern|Mujadara":"assets/images/middle-eastern-mujadara.webp",
  "Middle Eastern|Kibbeh":"assets/images/middle-eastern-kibbeh.webp",
  "Middle Eastern|Fattoush":"assets/images/middle-eastern-fattoush.webp",
  "Middle Eastern|Hummus":"assets/images/middle-eastern-hummus.webp",
  "Middle Eastern|Baba ganoush":"assets/images/middle-eastern-baba-ganoush.webp",
  "Middle Eastern|Tabbouleh":"assets/images/middle-eastern-tabbouleh.webp",
  "Middle Eastern|Mansaf":"assets/images/middle-eastern-mansaf.webp",
  "Middle Eastern|Maqluba":"assets/images/middle-eastern-maqluba.webp",
  "Middle Eastern|Kabsa":"assets/images/middle-eastern-kabsa.webp",
  "Middle Eastern|Falafel":"assets/images/middle-eastern-falafel.webp",
  "Middle Eastern|Manakish":"assets/images/middle-eastern-manakish.webp",
  "Middle Eastern|Shish tawook":"assets/images/middle-eastern-shish-tawook.webp",
  "Middle Eastern|Ful medames":"assets/images/middle-eastern-ful-medames.webp",
  "Middle Eastern|Kofta":"assets/images/middle-eastern-kofta.webp",
  "Middle Eastern|Warak enab":"assets/images/middle-eastern-warak-enab.webp",
  "Middle Eastern|Freekeh pilaf":"assets/images/middle-eastern-freekeh-pilaf.webp",
  "Middle Eastern|Kunafa":"assets/images/middle-eastern-kunafa.webp",
  "Middle Eastern|Basbousa":"assets/images/middle-eastern-basbousa.webp",
  "Hyderabadi biryani":"assets/images/indian-hyderabadi-biryani.webp",
  "Masala dosa":"assets/images/indian-masala-dosa.webp",
  "Idli sambar":"assets/images/indian-idli-sambar.webp",
  "Chole bhature":"assets/images/indian-chole-bhature.webp",
  "Palak paneer":"assets/images/indian-palak-paneer.webp",
  "Butter chicken":"assets/images/indian-butter-chicken.webp",
  "Rogan josh":"assets/images/indian-rogan-josh.webp",
  "Pav bhaji":"assets/images/indian-pav-bhaji.webp",
  "Dal makhani":"assets/images/indian-dal-makhani.webp",
  "Aloo paratha":"assets/images/indian-aloo-paratha.webp",
  "Pani puri":"assets/images/indian-pani-puri.webp",
  "Vada pav":"assets/images/indian-vada-pav.webp",
  "Poha":"assets/images/indian-poha.webp",
  "Dhokla":"assets/images/indian-dhokla.webp",
  "Appam with stew":"assets/images/indian-appam-stew.webp",
  "Kadai paneer":"assets/images/indian-kadai-paneer.webp",
  "Fish curry":"assets/images/indian-fish-curry.webp",
  "Litti chokha":"assets/images/indian-litti-chokha.webp",
  "Mysore pak":"assets/images/indian-mysore-pak.webp",
  "Gulab jamun":"assets/images/indian-gulab-jamun.webp",
  "Sushi rolls":"assets/images/japanese-sushi-rolls.webp",
  "Ramen":"assets/images/japanese-ramen.webp",
  "Tempura":"assets/images/japanese-tempura.webp",
  "Chicken katsu curry":"assets/images/japanese-chicken-katsu-curry.webp",
  "Okonomiyaki":"assets/images/japanese-okonomiyaki.webp",
  "Onigiri":"assets/images/japanese-onigiri.webp",
  "Soba noodles":"assets/images/japanese-soba-noodles.webp",
  "Udon":"assets/images/japanese-udon.webp",
  "Miso soup":"assets/images/japanese-miso-soup.webp",
  "Yakitori":"assets/images/japanese-yakitori.webp",
  "Tonkatsu":"assets/images/japanese-tonkatsu.webp",
  "Takoyaki":"assets/images/japanese-takoyaki.webp",
  "Gyoza":"assets/images/japanese-gyoza.webp",
  "Donburi":"assets/images/japanese-donburi.webp",
  "Oyakodon":"assets/images/japanese-oyakodon.webp",
  "Chawanmushi":"assets/images/japanese-chawanmushi.webp",
  "Japanese curry":"assets/images/japanese-japanese-curry.webp",
  "Teriyaki salmon":"assets/images/japanese-teriyaki-salmon.webp",
  "Dorayaki":"assets/images/japanese-dorayaki.webp",
  "Mochi":"assets/images/japanese-mochi.webp",
  "Margherita pizza":"assets/images/italian-margherita-pizza.webp",
  "Spaghetti carbonara":"assets/images/italian-spaghetti-carbonara.webp",
  "Lasagna":"assets/images/italian-lasagna.webp",
  "Risotto alla Milanese":"assets/images/italian-risotto-alla-milanese.webp",
  "Pesto pasta":"assets/images/italian-pesto-pasta.webp",
  "Gnocchi":"assets/images/italian-gnocchi.webp",
  "Ravioli":"assets/images/italian-ravioli.webp",
  "Fettuccine Alfredo":"assets/images/italian-fettuccine-alfredo.webp",
  "Bruschetta":"assets/images/italian-bruschetta.webp",
  "Caprese salad":"assets/images/italian-caprese-salad.webp",
  "Eggplant parmigiana":"assets/images/italian-eggplant-parmigiana.webp",
  "Minestrone":"assets/images/italian-minestrone.webp",
  "Arancini":"assets/images/italian-arancini.webp",
  "Osso buco":"assets/images/italian-osso-buco.webp",
  "Polenta":"assets/images/italian-polenta.webp",
  "Focaccia":"assets/images/italian-focaccia.webp",
  " focaccia":"assets/images/italian-focaccia.webp",
  "Beef tacos":"assets/images/mexican-beef-tacos.webp",
  "Chicken enchiladas":"assets/images/mexican-chicken-enchiladas.webp",
  "Chiles rellenos":"assets/images/mexican-chiles-rellenos.webp",
  "Pozole":"assets/images/mexican-pozole.webp",
  "Tamales":"assets/images/mexican-tamales.webp",
  "Quesadillas":"assets/images/mexican-quesadillas.webp",
  "Guacamole":"assets/images/mexican-guacamole.webp",
  "Elote":"assets/images/mexican-elote.webp",
  "Chilaquiles":"assets/images/mexican-chilaquiles.webp",
  "Mole poblano":"assets/images/mexican-mole-poblano.webp",
  "Carnitas":"assets/images/mexican-carnitas.webp",
  "Tostadas":"assets/images/mexican-tostadas.webp",
  "Sopes":"assets/images/mexican-sopes.webp",
  "Birria":"assets/images/mexican-birria.webp",
  "Fajitas":"assets/images/mexican-fajitas.webp",
  "Huevos rancheros":"assets/images/mexican-huevos-rancheros.webp",
  "Menudo":"assets/images/mexican-menudo.webp",
  "Mexican rice":"assets/images/mexican-mexican-rice.webp",
  "Tres leches cake":"assets/images/mexican-tres-leches-cake.webp",
  "Flan":"assets/images/mexican-flan.webp",
  "Bibimbap":"assets/images/korean-bibimbap.webp",
  "Kimchi jjigae":"assets/images/korean-kimchi-jjigae.webp",
  "Bulgogi":"assets/images/korean-bulgogi.webp",
  "Japchae":"assets/images/korean-japchae.webp",
  "Tteokbokki":"assets/images/korean-tteokbokki.webp",
  "Korean fried chicken":"assets/images/korean-korean-fried-chicken.webp",
  "Samgyeopsal":"assets/images/korean-samgyeopsal.webp",
  "Kimchi fried rice":"assets/images/korean-kimchi-fried-rice.webp",
  "Sundubu jjigae":"assets/images/korean-sundubu-jjigae.webp",
  "Kimbap":"assets/images/korean-kimbap.webp",
  "Galbi":"assets/images/korean-galbi.webp",
  "Jajangmyeon":"assets/images/korean-jajangmyeon.webp",
  "Haemul pajeon":"assets/images/korean-haemul-pajeon.webp",
  "Bossam":"assets/images/korean-bossam.webp",
  "Naengmyeon":"assets/images/korean-naengmyeon.webp",
  "Dakgalbi":"assets/images/korean-dakgalbi.webp",
  "Mandu":"assets/images/korean-mandu.webp",
  "Gamjatang":"assets/images/korean-gamjatang.webp",
  "Hotteok":"assets/images/korean-hotteok.webp",
  "Bingsu":"assets/images/korean-bingsu.webp",
  "Pad Thai":"assets/images/thai-pad-thai.webp",
  "Green curry":"assets/images/thai-green-curry.webp",
  "Tom yum soup":"assets/images/thai-tom-yum-soup.webp",
  "Tom kha gai":"assets/images/thai-tom-kha-gai.webp",
  "Massaman curry":"assets/images/thai-massaman-curry.webp",
  "Pad kra pao":"assets/images/thai-pad-kra-pao.webp",
  "Som tam":"assets/images/thai-som-tam.webp",
  "Thai fried rice":"assets/images/thai-thai-fried-rice.webp",
  "Panang curry":"assets/images/thai-panang-curry.webp",
  "Khao soi":"assets/images/thai-khao-soi.webp",
  "Larb gai":"assets/images/thai-larb-gai.webp",
  "Mango sticky rice":"assets/images/thai-mango-sticky-rice.webp",
  "Satay":"assets/images/thai-satay.webp",
  "Thai fish cakes":"assets/images/thai-thai-fish-cakes.webp",
  "Drunken noodles":"assets/images/thai-drunken-noodles.webp",
  "Yum woon sen":"assets/images/thai-yum-woon-sen.webp",
  "Boat noodles":"assets/images/thai-boat-noodles.webp",
  "Thai basil tofu":"assets/images/thai-thai-basil-tofu.webp",
  "Pandan chicken":"assets/images/thai-pandan-chicken.webp",
  "Tub tim grob":"assets/images/thai-tub-tim-grob.webp",
  "Coq au vin":"assets/images/french-coq-au-vin.webp",
  "Beef bourguignon":"assets/images/french-beef-bourguignon.webp",
  "Ratatouille":"assets/images/french-ratatouille.webp",
  "Quiche Lorraine":"assets/images/french-quiche-lorraine.webp",
  "French onion soup":"assets/images/french-french-onion-soup.webp",
  "Croque monsieur":"assets/images/french-croque-monsieur.webp",
  "Bouillabaisse":"assets/images/french-bouillabaisse.webp",
  "Duck confit":"assets/images/french-duck-confit.webp",
  "Steak frites":"assets/images/french-steak-frites.webp",
  "Nicoise salad":"assets/images/french-nicoise-salad.webp",
  "Cassoulet":"assets/images/french-cassoulet.webp",
  "Tarte tatin":"assets/images/french-tarte-tatin.webp",
  "Crêpes":"assets/images/french-cr-pes.webp",
  "Soufflé":"assets/images/french-souffl.webp",
  "Ratatouille tart":"assets/images/french-ratatouille-tart.webp",
  "Gratin dauphinois":"assets/images/french-gratin-dauphinois.webp",
  "Madeleines":"assets/images/french-madeleines.webp",
  "Éclairs":"assets/images/french-clairs.webp",
  "Crème brûlée":"assets/images/french-cr-me-br-l-e.webp",
  "Macarons":"assets/images/french-macarons.webp",
  "Greek salad":"assets/images/mediterranean-greek-salad.webp",
  "Shakshuka":"assets/images/mediterranean-shakshuka.webp",
  "Falafel":"assets/images/mediterranean-falafel.webp",
  "Hummus":"assets/images/mediterranean-hummus.webp",
  "Tabbouleh":"assets/images/mediterranean-tabbouleh.webp",
  "Moussaka":"assets/images/mediterranean-moussaka.webp",
  "Spanakopita":"assets/images/mediterranean-spanakopita.webp",
  "Chicken souvlaki":"assets/images/mediterranean-chicken-souvlaki.webp",
  "Baba ganoush":"assets/images/mediterranean-baba-ganoush.webp",
  "Fattoush":"assets/images/mediterranean-fattoush.webp",
  "Dolma":"assets/images/mediterranean-dolma.webp",
  "Lentil soup":"assets/images/mediterranean-lentil-soup.webp",
  "Grilled halloumi":"assets/images/mediterranean-grilled-halloumi.webp",
  "Lemon potatoes":"assets/images/mediterranean-lemon-potatoes.webp",
  "Couscous salad":"assets/images/mediterranean-couscous-salad.webp",
  "Stuffed peppers":"assets/images/mediterranean-stuffed-peppers.webp",
  "Pita and tzatziki":"assets/images/mediterranean-pita-and-tzatziki.webp",
  "Harissa prawns":"assets/images/mediterranean-harissa-prawns.webp",
  "Baklava":"assets/images/mediterranean-baklava.webp",
  "Orange semolina cake":"assets/images/mediterranean-orange-semolina-cake.webp",
  "Classic cheeseburger":"assets/images/american-classic-cheeseburger.webp",
  "BBQ ribs":"assets/images/american-bbq-ribs.webp",
  "Mac and cheese":"assets/images/american-mac-and-cheese.webp",
  "Buttermilk pancakes":"assets/images/american-buttermilk-pancakes.webp",
  "Fried chicken":"assets/images/american-fried-chicken.webp",
  "Clam chowder":"assets/images/american-clam-chowder.webp",
  "Buffalo wings":"assets/images/american-buffalo-wings.webp",
  "Cornbread":"assets/images/american-cornbread.webp",
  "Pulled pork sandwich":"assets/images/american-pulled-pork-sandwich.webp",
  "New England lobster roll":"assets/images/american-new-england-lobster-roll.webp",
  "Jambalaya":"assets/images/american-jambalaya.webp",
  "Gumbo":"assets/images/american-gumbo.webp",
  "Meatloaf":"assets/images/american-meatloaf.webp",
  "Chicken pot pie":"assets/images/american-chicken-pot-pie.webp",
  "Cobb salad":"assets/images/american-cobb-salad.webp",
  "Biscuits and gravy":"assets/images/american-biscuits-and-gravy.webp",
  "Apple pie":"assets/images/american-apple-pie.webp",
  "Pecan pie":"assets/images/american-pecan-pie.webp",
  "Brownies":"assets/images/american-brownies.webp",
  "New York cheesecake":"assets/images/american-new-york-cheesecake.webp",
  "Chicken shawarma":"assets/images/middle-eastern-chicken-shawarma.webp",
  "Lamb kebab":"assets/images/middle-eastern-lamb-kebab.webp",
  "Mujadara":"assets/images/middle-eastern-mujadara.webp",
  "Kibbeh":"assets/images/middle-eastern-kibbeh.webp",
  "Fattoush":"assets/images/middle-eastern-fattoush.webp",
  "Hummus":"assets/images/middle-eastern-hummus.webp",
  "Baba ganoush":"assets/images/middle-eastern-baba-ganoush.webp",
  "Tabbouleh":"assets/images/middle-eastern-tabbouleh.webp",
  "Mansaf":"assets/images/middle-eastern-mansaf.webp",
  "Maqluba":"assets/images/middle-eastern-maqluba.webp",
  "Kabsa":"assets/images/middle-eastern-kabsa.webp",
  "Falafel":"assets/images/middle-eastern-falafel.webp",
  "Manakish":"assets/images/middle-eastern-manakish.webp",
  "Shish tawook":"assets/images/middle-eastern-shish-tawook.webp",
  "Ful medames":"assets/images/middle-eastern-ful-medames.webp",
  "Kofta":"assets/images/middle-eastern-kofta.webp",
  "Warak enab":"assets/images/middle-eastern-warak-enab.webp",
  "Freekeh pilaf":"assets/images/middle-eastern-freekeh-pilaf.webp",
  "Kunafa":"assets/images/middle-eastern-kunafa.webp",
  "Basbousa":"assets/images/middle-eastern-basbousa.webp",
  "Beef tacos":"assets/images/mexican-beef-tacos.webp",
  "Chicken enchiladas":"assets/images/mexican-chicken-enchiladas.webp",
  "Chiles rellenos":"assets/images/mexican-chiles-rellenos.webp",
  "Pozole":"assets/images/mexican-pozole.webp",
  "Tamales":"assets/images/mexican-tamales.webp",
  "Quesadillas":"assets/images/mexican-quesadillas.webp",
  "Guacamole":"assets/images/mexican-guacamole.webp",
  "Elote":"assets/images/mexican-elote.webp",
  "Chilaquiles":"assets/images/mexican-chilaquiles.webp",
  "Mole poblano":"assets/images/mexican-mole-poblano.webp",
  "Carnitas":"assets/images/mexican-carnitas.webp",
  "Tostadas":"assets/images/mexican-tostadas.webp",
  "Sopes":"assets/images/mexican-sopes.webp",
  "Birria":"assets/images/mexican-birria.webp",
  "Fajitas":"assets/images/mexican-fajitas.webp",
  "Huevos rancheros":"assets/images/mexican-huevos-rancheros.webp",
  "Menudo":"assets/images/mexican-menudo.webp",
  "Mexican rice":"assets/images/mexican-mexican-rice.webp",
  "Tres leches cake":"assets/images/mexican-tres-leches-cake.webp",
  "Flan":"assets/images/mexican-flan.webp",
  "Mapo tofu":"assets/images/chinese-mapo-tofu.webp",
  "Kung pao chicken":"assets/images/chinese-kung-pao-chicken.webp",
  "Peking duck":"assets/images/chinese-peking-duck.webp",
  "Xiao long bao":"assets/images/chinese-xiao-long-bao.webp",
  "Chow mein":"assets/images/chinese-chow-mein.webp",
  "Dan dan noodles":"assets/images/chinese-dan-dan-noodles.webp",
  "Hot and sour soup":"assets/images/chinese-hot-and-sour-soup.webp",
  "Spring rolls":"assets/images/chinese-spring-rolls.webp",
  "Char siu":"assets/images/chinese-char-siu.webp",
  "Sweet and sour pork":"assets/images/chinese-sweet-and-sour-pork.webp",
  "Congee":"assets/images/chinese-congee.webp",
  "Scallion pancakes":"assets/images/chinese-scallion-pancakes.webp",
  "Wonton soup":"assets/images/chinese-wonton-soup.webp",
  "Twice-cooked pork":"assets/images/chinese-twice-cooked-pork.webp",
  "Beef chow fun":"assets/images/chinese-beef-chow-fun.webp",
  "Egg fried rice":"assets/images/chinese-egg-fried-rice.webp",
  "Sichuan dry-fried green beans":"assets/images/chinese-sichuan-dry-fried-green-beans.webp",
  "Zhajiangmian":"assets/images/chinese-zhajiangmian.webp",
  "Red-braised pork":"assets/images/chinese-red-braised-pork.webp",
  "Mooncakes":"assets/images/chinese-mooncakes.webp",

  "Hyderabadi biryani":"assets/images/indian-hyderabadi-biryani.webp",
  "Masala dosa":"assets/images/indian-masala-dosa.webp",
  "Idli sambar":"assets/images/indian-idli-sambar.webp",
  "Chole bhature":"assets/images/indian-chole-bhature.webp",
  "Palak paneer":"assets/images/indian-palak-paneer.webp",
  "Butter chicken":"assets/images/indian-butter-chicken.webp",
  "Rogan josh":"assets/images/indian-rogan-josh.webp",
  "Pav bhaji":"assets/images/indian-pav-bhaji.webp",
  "Dal makhani":"assets/images/indian-dal-makhani.webp",
  "Aloo paratha":"assets/images/indian-aloo-paratha.webp",
  "Pani puri":"assets/images/indian-pani-puri.webp",
  "Vada pav":"assets/images/indian-vada-pav.webp",
  "Poha":"assets/images/indian-poha.webp",
  "Dhokla":"assets/images/indian-dhokla.webp",
  "Appam with stew":"assets/images/indian-appam-stew.webp",
  "Kadai paneer":"assets/images/indian-kadai-paneer.webp",
  "Fish curry":"assets/images/indian-fish-curry.webp",
  "Litti chokha":"assets/images/indian-litti-chokha.webp",
  "Mysore pak":"assets/images/indian-mysore-pak.webp",
  "Gulab jamun":"assets/images/indian-gulab-jamun.webp",

  "Sushi rolls":"assets/images/japanese-sushi-rolls.webp",
  "Ramen":"assets/images/japanese-ramen.webp",
  "Tempura":"assets/images/japanese-tempura.webp",
  "Chicken katsu curry":"assets/images/japanese-chicken-katsu-curry.webp",
  "Okonomiyaki":"assets/images/japanese-okonomiyaki.webp",
  "Onigiri":"assets/images/japanese-onigiri.webp",
  "Soba noodles":"assets/images/japanese-soba-noodles.webp",
  "Udon":"assets/images/japanese-udon.webp",
  "Miso soup":"assets/images/japanese-miso-soup.webp",
  "Yakitori":"assets/images/japanese-yakitori.webp",
  "Tonkatsu":"assets/images/japanese-tonkatsu.webp",
  "Takoyaki":"assets/images/japanese-takoyaki.webp",
  "Gyoza":"assets/images/japanese-gyoza.webp",
  "Donburi":"assets/images/japanese-donburi.webp",
  "Oyakodon":"assets/images/japanese-oyakodon.webp",
  "Chawanmushi":"assets/images/japanese-chawanmushi.webp",
  "Japanese curry":"assets/images/japanese-japanese-curry.webp",
  "Teriyaki salmon":"assets/images/japanese-teriyaki-salmon.webp",
  "Dorayaki":"assets/images/japanese-dorayaki.webp",
  "Mochi":"assets/images/japanese-mochi.webp",

  "Margherita pizza":"assets/images/italian-margherita-pizza.webp",
  "Spaghetti carbonara":"assets/images/italian-spaghetti-carbonara.webp",
  "Lasagna":"assets/images/italian-lasagna.webp",
  "Risotto alla Milanese":"assets/images/italian-risotto-alla-milanese.webp",
  "Pesto pasta":"assets/images/italian-pesto-pasta.webp",
  "Gnocchi":"assets/images/italian-gnocchi.webp",
  "Ravioli":"assets/images/italian-ravioli.webp",
  "Fettuccine Alfredo":"assets/images/italian-fettuccine-alfredo.webp",
  "Bruschetta":"assets/images/italian-bruschetta.webp",
  "Caprese salad":"assets/images/italian-caprese-salad.webp",
  "Eggplant parmigiana":"assets/images/italian-eggplant-parmigiana.webp",
  "Minestrone":"assets/images/italian-minestrone.webp",
  "Arancini":"assets/images/italian-arancini.webp",
  "Osso buco":"assets/images/italian-osso-buco.webp",
  "Polenta":"assets/images/italian-polenta.webp",
  "Focaccia":"assets/images/italian-focaccia.webp",
  " focaccia":"assets/images/italian-focaccia.webp"
};
// Only images explicitly approved for the exact cuisine + dish may be displayed.
// Legacy collage-derived overrides are retained for migration reference but are
// deliberately not used as production photos.
const approvedCuisineImages = {};
function dishImage(title,cuisine){
 title=String(title||'').trim();
 return approvedCuisineImages[`${cuisine}|${title}`] || null;
}
function cuisineHero(name){return `assets/images/cuisine-${({'Indian':'indian','Italian':'italian','Mexican':'mexican','Chinese':'chinese','Japanese':'japanese','Korean':'korean','Thai':'thai','French':'french','Mediterranean':'mediterranean','American':'american','Middle Eastern':'middle-eastern'})[name]}.webp`;}
function renderCuisines(){
 $('cuisineGrid').innerHTML=cuisineDirectory.map(([name,flag,desc,dishes])=>`<button class="cuisine-card" data-cuisine="${name}"><img class="cuisine-card-photo" src="${cuisineHero(name)}" alt="${name} cuisine food photograph"><span>${flag}</span><strong>${name}</strong><small>${dishes.length} dishes · ${desc}</small></button>`).join('');
}

// Recipe of the day: deterministic for the calendar day, with a once-per-day welcome modal.
function getDailyRecipe(){
 const list=allRecipes().filter(r=>r && r.title);
 const now=new Date(), key=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
 const seed=Number(key.replaceAll('-',''));
 const storedKey='rasavelle_daily_recipe_id_'+key;
 let storedId=localStorage.getItem(storedKey);
 let recipe=storedId?list.find(r=>String(r.id)===String(storedId)):null;
 if(!recipe&&list.length){recipe=list[(seed*2654435761>>>0)%list.length];localStorage.setItem(storedKey,String(recipe.id));}
 return {recipe,key};
}
const dailyState=getDailyRecipe(), featured=dailyState.recipe;
function dailyRecipeImage(r){return r?(r.img||'') : '';}
function saveDailyFavourite(r){
 if(!r)return;
 const saved=read('saved',[]), id=String(r.id);
 if(!saved.some(x=>String(x)===id)){saved.push(id);write('saved',saved);notify('Recipe saved to your favourites.');}
 else notify('This recipe is already in your favourites.');
}
if(featured){
 const total=Number(featured.time)||30, prep=Math.max(5,Math.round(total*.35)), cook=Math.max(5,total-prep);
 const meta=`${prep} min prep · ${cook} min cook · ${featured.cuisine||'Everyday'} · ${featured.diet||'All diets'}`;
 $('dailyFeature').innerHTML=`<img src="${escapeHTML(dailyRecipeImage(featured))}" alt="${escapeHTML(featured.title)}"><div><div class="eyebrow">Today's inspiration</div><h3>${escapeHTML(featured.title)}</h3><p>${escapeHTML(featured.desc||'A lovely recipe to try today.')}</p><p class="sub">${escapeHTML(meta)}</p><button class="chip" id="dailyFeatureSave" type="button">♡ Save to favourites</button></div>`;
 $('dailyFeatureSave').onclick=()=>saveDailyFavourite(featured);
 $('rodView').onclick=()=>openFeaturedRecipe(featured);
 const seenKey=localStorage.getItem('rasavelle_daily_recipe_seen_date');
 if(seenKey!==dailyState.key){
   $('dailyModalPhoto').innerHTML=`<img src="${escapeHTML(dailyRecipeImage(featured))}" alt="${escapeHTML(featured.title)}">`;
   $('dailyModalTitle').textContent=featured.title;
   $('dailyModalDescription').textContent=featured.desc||'A lovely recipe to try today.';
   $('dailyModalMeta').textContent=meta;
   $('dailyModalView').onclick=()=>{localStorage.setItem('rasavelle_daily_recipe_seen_date',dailyState.key);closeDailyModal();openFeaturedRecipe(featured);};
   $('dailyModalSave').onclick=()=>saveDailyFavourite(featured);
   document.querySelectorAll('[data-daily-close]').forEach(b=>b.addEventListener('click',()=>{localStorage.setItem('rasavelle_daily_recipe_seen_date',dailyState.key);closeDailyModal();}));
   setTimeout(()=>{if(localStorage.getItem('rasavelle_daily_recipe_seen_date')!==dailyState.key){$('dailyRecipeModal').classList.add('is-open');$('dailyRecipeModal').setAttribute('aria-hidden','false');document.body.classList.add('daily-modal-open');localStorage.setItem('rasavelle_daily_recipe_seen_date',dailyState.key);}},500);
 }
}
function openFeaturedRecipe(r){if(String(r.id).startsWith('p'))showPortal('my-cookbook');else openRecipe(Number(r.id));}
function closeDailyModal(){if(dailyState?.key)localStorage.setItem('rasavelle_daily_recipe_seen_date',dailyState.key);$('dailyRecipeModal').classList.remove('is-open');$('dailyRecipeModal').setAttribute('aria-hidden','true');document.body.classList.remove('daily-modal-open');}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDailyModal();});
// Profile & recent activity
function renderProfile(){const recent=read('recent_recipes',[]),savedIds=read('saved',[]);$('profileStats').innerHTML=[['Saved recipes',savedIds.length],['Personal recipes',read('personal_recipes',[]).length],['Recipes viewed',recent.length],['Meal plans',Object.keys(read('meal_plans',{})).length]].map(([l,v])=>`<article class="stat-card"><small>${l}</small><strong>${v}</strong></article>`).join('');$('recentRecipes').innerHTML=recent.slice(0,8).map(id=>{const r=allRecipes().find(x=>String(x.id)===String(id));return r?`<article class="recent-item">${escapeHTML(r.title)}</article>`:''}).join('')||'<p class="sub">Recipes you open will appear here.</p>'}
if(document.getElementById('profile')?.style.display!=='none')renderProfile();
document.addEventListener('click',e=>{const card=e.target.closest('[data-view]');if(card){const id=card.dataset.view,recent=read('recent_recipes',[]).filter(x=>String(x)!==String(id));recent.unshift(id);write('recent_recipes',recent.slice(0,30))}});
// Measurement converter: exact for volume/temperature/mass units listed; no false generic density assumption.
$('convertButton').onclick=()=>{const v=+$('convertValue').value,from=$('convertFrom').value,to=$('convertTo').value,result=window.rasavelleCookingTools.convert(v,from,to);$('convertResult').textContent=result==null?'Choose a compatible conversion (cups↔mL, tbsp↔tsp, kg↔g, °C↔°F).':`${v} ${from} = ${Number(result.toFixed(2))} ${to}`};

// Local-first assistant helpers. These are deterministic demo responses, not a live AI service.
if(typeof window.cookingAnswer==='function'){
 const originalAnswer=window.cookingAnswer;
 window.cookingAnswer=function(question,recipe,history=[]){
  const q=norm(question);
  if(/too salty|much salt/.test(q))return window.rasavelleCookingTools.emergency('too salty');
  if(/too spicy|spicy/.test(q)&&/fix|much|less|help|emergency/.test(q))return window.rasavelleCookingTools.emergency('too spicy');
  if(/watery|thin gravy|thin sauce/.test(q))return window.rasavelleCookingTools.emergency('watery gravy');
  if(/burnt|burning/.test(q))return window.rasavelleCookingTools.emergency('burnt food');
  if(/overcooked rice|mushy rice|undercooked rice/.test(q))return window.rasavelleCookingTools.emergency('rice');
  if(/substitut|instead of|don't have|do not have/.test(q)){
   const ingredient=q.match(/(?:instead of|substitute for|replace) ([a-z ]+)/)?.[1]?.trim();
   return ingredient?`${ingredient}: ${window.rasavelleCookingTools.substitute(ingredient)}`:'Tell me the ingredient you are missing and the recipe, and I will suggest a practical swap.';
  }
  if(/suggest.*recipe|what can i make|fridge|ingredients i have/.test(q)){
   const tokens=q.split(/[, ]+/).filter(x=>x.length>3),found=allRecipes().map(r=>({r,score:(r.ingredients||[]).filter(i=>tokens.some(t=>norm(i).includes(t))).length})).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,4);
   return found.length?'Based on those ingredients, try: '+found.map(x=>`${x.r.title} (${x.score} matching ingredients)`).join('; ')+'. This is a local catalogue match.':'Add a few ingredients separated by commas, and I will look for matches in the local Rasavelle catalogue.';
  }
  if(/spicy and crispy|comforting|midnight snack|healthy breakfast|something sweet/.test(q))return 'For a quick local suggestion, try searching the matching mood in Find Recipes. This demo assistant can guide you using the recipes already in Rasavelle; it does not call a live AI model.';
  return originalAnswer(question,recipe,history);
 };
}

// Recipe ratings & reviews. Stored locally and editable/deletable by the same browser profile.
function getReviews(){return read('reviews',{});}
function saveReviews(all){write('reviews',all);}
function reviewSummary(id){
 const list=getReviews()[String(id)]||[];
 return {count:list.length,average:list.length?list.reduce((s,r)=>s+Number(r.rating||0),0)/list.length:0};
}
function renderReviews(id){
 const panel=$('recipeReviewsPanel'), list=getReviews()[String(id)]||[], summary=reviewSummary(id);
 panel.hidden=false; panel.dataset.recipeId=String(id);
 panel.innerHTML=`<div class="review-panel-head"><div><div class="eyebrow">Community notes on this device</div><h3>Ratings & reviews</h3><p>${summary.count?`${summary.average.toFixed(1)} out of 5 · ${summary.count} ${summary.count===1?'review':'reviews'}`:'Be the first to review this recipe'}</p></div><button class="chip" id="closeReviewPanel" type="button">Close</button></div><button class="primary-btn" id="writeReview" type="button">＋ Write a review</button><div class="review-list">${list.map(r=>`<article class="review-item"><div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div><p>${escapeHTML(r.text||'No written note added.')}</p><small>${r.tried?'I tried this recipe':'Not tried yet'} · ${r.wouldCookAgain?'Would cook again':'Would not cook again'}</small><div class="review-actions"><button class="text-link" data-edit-review="${r.id}" type="button">Edit</button><button class="text-link danger-link" data-delete-review="${r.id}" type="button">Delete</button></div></article>`).join('')||'<p class="sub">Your cooking feedback will appear here.</p>'}</div>`;
 $('closeReviewPanel').onclick=()=>{panel.hidden=true;};
 $('writeReview').onclick=()=>editReview(id,null);
 panel.querySelectorAll('[data-edit-review]').forEach(b=>b.onclick=()=>editReview(id,b.dataset.editReview));
 panel.querySelectorAll('[data-delete-review]').forEach(b=>b.onclick=()=>{if(!confirm('Delete this review?'))return;const all=getReviews();all[String(id)]=(all[String(id)]||[]).filter(r=>r.id!==b.dataset.deleteReview);saveReviews(all);renderReviews(id);notify('Review deleted.');});
}
function editReview(recipeId,reviewId){
 const list=getReviews()[String(recipeId)]||[], old=list.find(r=>r.id===reviewId)||{};
 const rating=Number(prompt('Choose a star rating from 1 to 5:',String(old.rating||5)));
 if(!Number.isInteger(rating)||rating<1||rating>5)return;
 const text=prompt('Share your cooking feedback:',old.text||'');if(text===null)return;
 const tried=confirm('Have you tried cooking this recipe?');
 const wouldCookAgain=confirm('Would you cook this recipe again?');
 const all=getReviews();all[String(recipeId)]??=[];
 const record={id:reviewId||'rv'+Date.now(),rating,text,tried,wouldCookAgain,date:new Date().toISOString()};
 const idx=all[String(recipeId)].findIndex(r=>r.id===reviewId);
 if(idx>=0)all[String(recipeId)][idx]=record;else all[String(recipeId)].push(record);
 saveReviews(all);renderReviews(recipeId);notify('Your review has been saved.');
}
window.rasavelleReviews={get:id=>getReviews()[String(id)]||[],summary:reviewSummary,add:(id,r)=>{const all=getReviews();all[String(id)]??=[];all[String(id)].push({...r,id:'rv'+Date.now()});saveReviews(all);},render:renderReviews};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-review]');if(!b)return;
 e.preventDefault();renderReviews(b.dataset.review);
});
// Local demo assistant tools: no real AI backend is claimed.
window.rasavelleCookingTools={
 substitute:(ingredient)=>{const map={'buttermilk':'milk + lemon juice','sour cream':'plain Greek yogurt','coriander':'parsley (different flavour)','butter':'olive oil for sautéing','egg':'flax egg for many bakes','cream':'evaporated milk or cashew cream'};return map[norm(ingredient)]||'There is no universal swap; tell me the recipe and I can suggest a closer alternative.'},
 emergency:(issue)=>{const q=norm(issue);if(q.includes('salt'))return 'Add an unsalted component (more vegetables, grains or liquid) and rebalance acidity. Avoid adding sugar as a blanket fix.';if(q.includes('spicy'))return 'Add dairy or coconut milk if suitable, plus more unsalted bulk. A little acid can balance heat.';if(q.includes('watery'))return 'Simmer uncovered to reduce, or thicken with a small slurry. Add gradually.';if(q.includes('rice'))return 'If slightly firm, sprinkle water and steam covered on low. If mushy, spread it out and use it for a different dish.';if(q.includes('burnt'))return 'Move unburnt food to a clean pan without scraping the scorched bottom. If the whole dish tastes burnt, it may not be salvageable.';return 'Describe the texture and dish and I can suggest a safe adjustment.'},
 convert:(value,from,to)=>{const v=Number(value);const factors={'cup_ml':236.588,'tbsp_tsp':3,'kg_g':1000,'c_f':v=>v*9/5+32};if(from==='cup'&&to==='ml')return v*factors.cup_ml;if(from==='ml'&&to==='cup')return v/factors.cup_ml;if(from==='tbsp'&&to==='tsp')return v*3;if(from==='tsp'&&to==='tbsp')return v/3;if(from==='kg'&&to==='g')return v*1000;if(from==='g'&&to==='kg')return v/1000;if(from==='c'&&to==='f')return v*9/5+32;if(from==='f'&&to==='c')return (v-32)*5/9;return null}
};

})();


// Accessible grouped navigation: menus close predictably instead of remaining open together.
(function(){
 const menus=[...document.querySelectorAll('.nav-menu')];
 menus.forEach(menu=>{
   menu.addEventListener('toggle',()=>{if(menu.open)menus.filter(other=>other!==menu).forEach(other=>other.open=false);});
   menu.querySelectorAll('a[data-route]').forEach(link=>link.addEventListener('click',()=>{menus.forEach(m=>m.open=false);}));
 });
 document.addEventListener('click',e=>{if(!e.target.closest('.nav-menu'))menus.forEach(m=>m.open=false);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menus.forEach(m=>m.open=false);});
})();

// Mood-based prompts reuse the existing assistant input; no fake backend is introduced.
document.addEventListener('click',e=>{
 const chip=e.target.closest('[data-mood-prompt]');if(!chip)return;
 const input=document.querySelector('#chatInput, #assistantInput, textarea[name="message"]');
 if(input){input.value=chip.dataset.moodPrompt;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();}
});

// Rasavelle uses a single light theme. Clear any previous dark-mode preference.
try { localStorage.removeItem('rasavelle_theme'); } catch(e) {}
document.documentElement.removeAttribute('data-theme');
document.documentElement.style.colorScheme='light';

// Personal recipe cards call window.openPersonalRecipePortal directly from their View recipe button.
