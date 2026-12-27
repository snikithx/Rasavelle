/* Rasavelle Kitchen Intelligence — local-first household tools.
   Recipe matches use the existing catalogue; AI is not simulated here. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const get = (key, fallback) => { try { const v=JSON.parse(localStorage.getItem('rasavelle_'+key)); return v==null?fallback:v; } catch { return fallback; } };
  const set = (key, value) => { try { localStorage.setItem('rasavelle_'+key, JSON.stringify(value)); } catch { alert('Browser storage is full. Remove unused site data and try again.'); } };
  const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = s => String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const synonyms = {'tomatoes':'tomato','potatoes':'potato','onions':'onion','eggs':'egg','chillies':'chilli','chilies':'chilli','coriander leaves':'coriander','bell pepper':'capsicum','bell peppers':'capsicum','yoghurt':'curd','yogurt':'curd','toor dal':'pigeon pea'};
  const canonical = s => synonyms[norm(s)] || norm(s);
  const match = (a,b) => { const x=canonical(a),y=canonical(b); return !!x&&!!y&&(x===y||x.split(' ').some(t=>t.length>2&&y.split(' ').includes(t))); };
  const getRecipes = () => {
    try { return [...((typeof recipes!=='undefined'&&Array.isArray(recipes))?recipes:[]), ...get('personal_recipes',[])]; }
    catch { return get('personal_recipes',[]); }
  };
  const ingredientList = r => (r.ingredients||[]).map(x=>String(x).replace(/^\s*[\d./]+\s*/,'').replace(/\([^)]*\)/g,'').trim()).filter(Boolean);
  const notify = msg => { if(typeof window.toast==='function') window.toast(msg); else console.info(msg); };
  const today = () => new Date().toISOString().slice(0,10);
  let pantry = get('kitchen_pantry',[]);
  let familyPlan = get('family_meal_plan',[]);
  const writePantry = () => set('kitchen_pantry',pantry);
  const expiryState = item => {
    if(!item.expiry) return '';
    const days=Math.ceil((new Date(item.expiry+'T23:59:59')-new Date())/86400000);
    return days<0?'Expired':days===0?'Use today':days<=3?`Use in ${days} day${days===1?'':'s'}`:'';
  };
  const renderPantry = () => {
    const q=norm($('kiPantrySearch').value),cat=$('kiPantryFilter').value;
    const list=pantry.filter(x=>(cat==='All'||x.category===cat)&&(!q||norm(x.name).includes(q))).sort((a,b)=>{
      const ad=a.expiry||'9999-12-31',bd=b.expiry||'9999-12-31'; return ad.localeCompare(bd);
    });
    $('kiPantryCount').textContent=`${pantry.length} ingredient${pantry.length===1?'':'s'}`;
    $('kiPantryList').innerHTML=list.length?list.map(x=>{
      const status=expiryState(x);
      return `<article class="ki-pantry-item"><div><strong>${esc(x.name)}</strong><small>${esc(x.category)} · ${esc(x.quantity)} ${esc(x.unit)}</small><small>${x.expiry?'Expiry: '+esc(x.expiry):'No expiry date'} ${status?'· '+esc(status):''}</small></div><div class="ki-item-actions"><button type="button" class="chip" data-ki-edit="${esc(x.id)}">Edit</button><button type="button" class="chip" data-ki-finish="${esc(x.id)}">Finished</button><button type="button" class="chip" data-ki-delete="${esc(x.id)}" aria-label="Remove ${esc(x.name)}">Remove</button></div></article>`;
    }).join(''):'<p class="sub ki-empty">Your pantry is empty here. Add a few ingredients to start.</p>';
    renderMatches();
  };
  const renderMatches = () => {
    const active=pantry.filter(x=>x.quantity.trim().length);
    const results=getRecipes().map(r=>{
      const ing=ingredientList(r); if(!ing.length)return null;
      const have=ing.filter(i=>active.some(p=>match(i,p.name)));
      const missing=ing.filter(i=>!active.some(p=>match(i,p.name)));
      const score=Math.round(have.length/ing.length*100);
      const expiring=have.filter(i=>active.some(p=>match(i,p.name)&&expiryState(p))).length;
      return {r,have,missing,score,expiring};
    }).filter(x=>x&&x.have.length).sort((a,b)=>b.expiring-a.expiring||a.missing.length-b.missing.length||b.score-a.score).slice(0,18);
    const groups=[['Cook it now',results.filter(x=>!x.missing.length)],['Missing a few ingredients',results.filter(x=>x.missing.length>0&&x.missing.length<=3)],['Alternative suggestions',results.filter(x=>x.missing.length>3)]];
    $('kiSmartMatches').innerHTML=groups.map(([title,items])=>`<section class="ki-match-group"><h4>${title}</h4>${items.length?items.slice(0,6).map(x=>`<article class="ki-match-card"><div><strong>${esc(x.r.title)}</strong><small>${x.score}% ingredient match · ${x.have.length} available / ${x.missing.length} missing</small><small>Have: ${x.have.map(esc).join(', ')}</small><small>Need: ${x.missing.length?x.missing.map(esc).join(', '):'Nothing else from the listed ingredients'}</small>${x.expiring?'<small class="ki-expiry-hint">Uses '+x.expiring+' ingredient(s) nearing expiry</small>':''}</div><button type="button" class="chip" data-ki-open-recipe="${esc(x.r.id)}">View recipe</button></article>`).join(''):'<p class="sub">No matches in this group yet.</p>'}</section>`).join('')||'<p class="sub">Add ingredients to see catalogue matches.</p>';
  };
  $('kiPantryForm').addEventListener('submit',e=>{
    e.preventDefault();
    const name=$('kiIngredient').value.trim(),quantity=$('kiQuantity').value.trim();
    if(!name||!quantity)return;
    const existing=pantry.find(x=>match(x.name,name));
    const item={id:existing?.id||'ki'+Date.now(),name,category:$('kiCategory').value,quantity,unit:$('kiUnit').value,purchased:$('kiPurchased').value||'',expiry:$('kiExpiry').value||''};
    if(existing) Object.assign(existing,item); else pantry.push(item);
    writePantry(); e.target.reset(); renderPantry(); notify(`${name} saved in your pantry.`);
  });
  $('kiPantryList').addEventListener('click',e=>{
    const b=e.target.closest('button'); if(!b)return;
    const id=b.dataset.kiEdit||b.dataset.kiFinish||b.dataset.kiDelete;
    const item=pantry.find(x=>x.id===id); if(!item)return;
    if(b.dataset.kiDelete){pantry=pantry.filter(x=>x.id!==id);}
    else if(b.dataset.kiFinish){pantry=pantry.filter(x=>x.id!==id);notify(`${item.name} marked as finished.`);}
    else {
      $('kiIngredient').value=item.name;$('kiCategory').value=item.category;$('kiQuantity').value=item.quantity;$('kiUnit').value=item.unit;$('kiPurchased').value=item.purchased;$('kiExpiry').value=item.expiry;
      pantry=pantry.filter(x=>x.id!==id);
      $('kiIngredient').focus();
    }
    writePantry();renderPantry();
  });
  $('kiPantrySearch').addEventListener('input',renderPantry);
  $('kiPantryFilter').addEventListener('change',renderPantry);
  $('kiSmartMatches').addEventListener('click',e=>{
    const b=e.target.closest('[data-ki-open-recipe]');if(!b)return;
    const r=getRecipes().find(x=>String(x.id)===b.dataset.kiOpenRecipe);if(!r)return;
    if(String(r.id).startsWith('p')&&window.openPersonalRecipePortal)window.openPersonalRecipePortal(r.id);
    else if(typeof window.openRecipe==='function')window.openRecipe(Number(r.id));
  });
  document.querySelectorAll('[data-ki-tab]').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('[data-ki-tab]').forEach(x=>{const on=x===btn;x.classList.toggle('is-active',on);x.setAttribute('aria-selected',String(on));});
    document.querySelectorAll('[data-ki-panel]').forEach(panel=>panel.hidden=panel.dataset.kiPanel!==btn.dataset.kiTab);
  }));
  // Conservative safety gate: unknown storage history or time/temperature abuse blocks reuse.
  $('kiLeftoverForm').addEventListener('submit',e=>{
    e.preventDefault();
    const cooked=$('kiCookedFood').value.trim(),raw=$('kiRawFood').value.trim(),age=$('kiStorageAge').value,storage=$('kiStorage').value;
    if(!cooked&&!raw){$('kiLeftoverResults').innerHTML='<p class="sub">Enter at least one leftover or raw ingredient.</p>';return;}
    const unsafe=!!cooked&&(!age||!storage||age==='unknown'||storage==='unknown'||age==='over4'||age==='fridgeold'||(storage==='room'&&['2to4','over4'].includes(age))||(storage==='hot'&&['over4','fridgeold'].includes(age)));
    if(unsafe){
      $('kiLeftoverResults').innerHTML='<div class="ki-safety-block"><strong>Safety check: do not use the cooked leftover yet.</strong><p>The storage history is missing, uncertain or outside the conservative time limits used here. Discard cooked food if it may have been left too long or handled unsafely. Do not taste it to check, and do not rely on reheating to make it safe.</p><p>You can still explore ideas using the unused raw ingredients below.</p></div>';
      if(!raw)return;
    }
    const tokens=[...cooked.split(',').map(x=>x.trim()).filter(Boolean),...raw.split(',').map(x=>x.trim()).filter(Boolean)];
    const available=getRecipes().map(r=>({r,have:ingredientList(r).filter(i=>tokens.some(t=>match(i,t))),missing:ingredientList(r).filter(i=>!tokens.some(t=>match(i,t)))})).filter(x=>x.have.length).sort((a,b)=>a.missing.length-b.missing.length||b.have.length-a.have.length).slice(0,6);
    const safeCooked=unsafe?'':cooked;
    const safeTokens=[...safeCooked.split(',').filter(Boolean),...raw.split(',').filter(Boolean)];
    const safeResults=getRecipes().map(r=>({r,have:ingredientList(r).filter(i=>safeTokens.some(t=>match(i,t))),missing:ingredientList(r).filter(i=>!safeTokens.some(t=>match(i,t)))})).filter(x=>x.have.length).sort((a,b)=>a.missing.length-b.missing.length||b.have.length-a.have.length).slice(0,6);
    $('kiLeftoverResults').innerHTML=(unsafe?'<div class="ki-safety-block"><strong>Suggestions below use only the raw ingredients you entered.</strong></div>':'<p class="sub">Catalogue matches are ideas, not guarantees. Check each recipe and ingredient condition.</p>')+(safeResults.length?safeResults.map(x=>`<article class="ki-match-card"><div><strong>${esc(x.r.title)}</strong><small>Uses: ${x.have.map(esc).join(', ')}</small><small>Also needed: ${x.missing.length?x.missing.map(esc).join(', '):'No other listed ingredients'}</small></div></article>`).join(''):'<p class="sub">No catalogue matches found. Try adding individual ingredients separated by commas.</p>');
  });
  const loadFamily=()=>{
    const f=get('family_preferences',null);if(!f)return;
    const ids={FamilySize:'kiFamilySize',Diet:'kiFamilyDiet',Spice:'kiSpice',Budget:'kiBudget',CookTime:'kiCookTime',Cuisines:'kiCuisines',Dislikes:'kiDislikes',Allergies:'kiAllergies',MealTypes:'kiMealTypes',Personalise:'kiPersonalise'};
    Object.entries(f).forEach(([k,v])=>{const el=$(ids[k]);if(el){if(el.type==='checkbox')el.checked=!!v;else el.value=v;}});
  };
  $('kiFamilyForm').addEventListener('submit',e=>{
    e.preventDefault();
    if(!$('kiPersonalise').checked){notify('Tick the permission box to save preferences on this device.');return;}
    const f={FamilySize:$('kiFamilySize').value,Diet:$('kiFamilyDiet').value,Spice:$('kiSpice').value,Budget:$('kiBudget').value,CookTime:$('kiCookTime').value,Cuisines:$('kiCuisines').value,Dislikes:$('kiDislikes').value,Allergies:$('kiAllergies').value,MealTypes:$('kiMealTypes').value,Personalise:true};
    set('family_preferences',f);notify('Family preferences saved on this device.');
  });
  $('kiClearFamily').addEventListener('click',()=>{
    localStorage.removeItem('rasavelle_family_preferences');$('kiFamilyForm').reset();$('kiFamilySize').value=4;$('kiSpice').value='Medium';$('kiCookTime').value='40';$('kiMealTypes').value='Breakfast, Lunch, Snacks, Dinner';$('kiFamilyPlan').innerHTML='';familyPlan=[];set('family_meal_plan',[]);notify('Family preferences and saved plan cleared.');
  });
  const dietAllowed=(r,d)=>d==='Mixed'||d==='Non-vegetarian'||(d==='Vegetarian'&&['vegetarian','vegan','eggetarian'].includes(String(r.diet||'').toLowerCase()))||(d==='Vegan'&&String(r.diet||'').toLowerCase()==='vegan');
  $('kiGenerateFamilyPlan').addEventListener('click',()=>{
    const f=get('family_preferences',null);
    if(!f){notify('Save your family preferences first.');return;}
    const meals=(f.MealTypes||'Breakfast, Lunch, Snacks, Dinner').split(',').map(x=>x.trim()).filter(Boolean);
    const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    const catalogue=recipes().filter(r=>dietAllowed(r,f.Diet)&&((Number(r.time)||Number(r.prep||0)+Number(r.cook||0)||999)<=Number(f.CookTime||120)));
    const used=new Set(); familyPlan=days.map((day,i)=>{
      const picks={}; meals.forEach((meal,j)=>{
        const slot=meal.toLowerCase();
        let pool=catalogue.filter(r=>String(r.category||'').toLowerCase()===slot&&!used.has(r.id));
        if(!pool.length)pool=catalogue.filter(r=>!used.has(r.id));
        if(pool.length){const idx=(i*5+j*7)%pool.length;const chosen=pool[idx];picks[meal]=chosen;used.add(chosen.id);}
      });return {day,picks};
    });
    set('family_meal_plan',familyPlan);renderFamilyPlan();
  });
  function renderFamilyPlan(){
    $('kiFamilyPlan').innerHTML=familyPlan.length?familyPlan.map(d=>`<article class="ki-day-plan"><h4>${d.day}</h4>${Object.entries(d.picks).map(([meal,r])=>`<div><small>${esc(meal)}</small><strong>${esc(r.title)}</strong><span>For ${esc(get('family_preferences',{}).FamilySize||4)} · ${esc(r.time||((r.prep||0)+(r.cook||0))+' min')}</span></div>`).join('')||'<p class="sub">No catalogue dish available for this day.</p>'}</article>`).join(''):'<p class="sub">Your seven-day plan will appear here.</p>';
  }
  $('kiAddPlanToPlanner').addEventListener('click',()=>{
    if(!familyPlan.length){notify('Generate a family plan first.');return;}
    notify('Your family plan is saved here. Use the existing weekly planner to customise individual meals.');
    if(typeof window.showPortal==='function')window.showPortal('weekly-planner');
  });
  // Integrate route into existing portal router without replacing its other behaviour.
  const original=window.showPortal;
  if(typeof original==='function')window.showPortal=function(id,...args){original(id,...args);if(id==='kitchen-intelligence'){renderPantry();loadFamily();renderFamilyPlan();}};
  renderPantry();loadFamily();renderFamilyPlan();
})();