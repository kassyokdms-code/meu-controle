import { createClient } from "https://esm.sh/@supabase/supabase-js@2.105.0";
const SUPABASE_URL = "https://wqtzjhwwxjpmyusygmml.supabase.co";
const SUPABASE_KEY = "sb_publishable_6tyDIvZe9YYa0Z0WrODFjw_TdzRNi7M";
const db = createClient(SUPABASE_URL, SUPABASE_KEY);
const main = document.querySelector("#main");
const panel = document.querySelector("#sidePanel");
const scrim = document.querySelector("#scrim");
const toastEl = document.querySelector("#toast");
let user = null;
let currentView = "home";
let financeRows = [];
let shoppingSpace = null;
let shoppingRows = [];
let toastTimer;
const money = n => Number(n || 0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const today = () => new Date().toISOString().slice(0,10);
function toast(msg){toastEl.textContent=msg;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2600)}
function escapeHtml(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function openPanel(){panel.classList.add("open");panel.setAttribute("aria-hidden","false");scrim.classList.add("show")}
function closePanel(){panel.classList.remove("open");panel.setAttribute("aria-hidden","true");scrim.classList.remove("show")}
async function start(){
  try{
    const {data:{session},error:sessionError}=await db.auth.getSession();
    if(sessionError) throw sessionError;
    if(session) user=session.user;
    else {const {data,error}=await db.auth.signInAnonymously();if(error) throw error;user=data.user}
    await go("home");
  }catch(err){
    main.innerHTML='<section class="card"><span class="eyebrow">Acesso inicial</span><h1 class="page-title">Não foi possível abrir seu espaço</h1><p class="subtle">'+escapeHtml(err.message||"Verifique a configuração de acesso anônimo do Meu Controle no Supabase.")+'</p><p class="subtle">O acesso não pede e-mail nem senha. É necessário habilitar “Anonymous Sign-ins” no Supabase para criar sua sessão temporária.</p><button class="primary" id="retry">Tentar novamente</button></section>';
    document.querySelector("#retry")?.addEventListener("click",start);
  }
}
async function go(view){
  currentView=view;closePanel();
  document.querySelectorAll(".nav-button").forEach(b=>b.classList.toggle("active",b.dataset.view===(view==="home"?"home":"more")));
  if(view==="home") return renderHome();
  if(view==="more") return renderMore();
  if(view==="financeiro") return renderFinance();
  if(view==="mercado") return renderMarket();
}
function renderHome(){
  main.innerHTML='<div class="welcome"><span class="eyebrow">Bem-vindo ao seu espaço</span><h1>Organize sua vida<br>com mais tranquilidade.</h1><p>Suas finanças no seu ritmo e as compras em um só lugar.</p></div><div class="section-head"><h2>O que você deseja acessar?</h2></div><div class="area-grid"><button class="area-card" data-view="financeiro"><div class="area-icon">▤</div><strong>Financeiro</strong><small>Contas, entradas e despesas</small></button><button class="area-card" data-view="mercado"><div class="area-icon">🛒</div><strong>Mercado</strong><small>Lista de compras compartilhada</small></button></div><div class="card" style="margin-top:18px"><span class="eyebrow">Privacidade</span><p class="subtle" style="margin-bottom:0">Seu Financeiro é particular por padrão. O Mercado terá um espaço comum que você poderá compartilhar com seu parceiro usando um código.</p></div>';
}
function renderMore(){
  main.innerHTML='<span class="eyebrow">Menu</span><h1 class="page-title">Mais</h1><p class="subtle">Acesse suas áreas do Meu Controle.</p><div class="area-grid"><button class="area-card" data-view="financeiro"><div class="area-icon">▤</div><strong>Financeiro</strong><small>Gerencie suas movimentações</small></button><button class="area-card" data-view="mercado"><div class="area-icon">🛒</div><strong>Mercado</strong><small>Organize as compras do casal</small></button></div>';
}
async function loadFinance(){
  const {data,error}=await db.from("finance_transactions").select("*").order("created_at",{ascending:false}).limit(100);
  if(error) throw error;financeRows=data||[];
}
async function renderFinance(){
  main.innerHTML='<section class="loading"><div class="loader"></div><p>Carregando seu Financeiro...</p></section>';
  try{await loadFinance();drawFinance()}catch(err){main.innerHTML='<div class="card"><h2>Financeiro</h2><p class="subtle">'+escapeHtml(err.message)+'</p><p class="subtle">A estrutura do banco precisa ser aplicada no Supabase para liberar esta área.</p></div>'}
}
function drawFinance(){
  const income=financeRows.filter(x=>x.kind==="income").reduce((s,x)=>s+Number(x.amount),0);
  const expense=financeRows.filter(x=>x.kind==="expense").reduce((s,x)=>s+Number(x.amount),0);
  main.innerHTML='<span class="eyebrow">Seu espaço particular</span><h1 class="page-title">Financeiro</h1><p class="subtle">Suas movimentações ficam privadas. Você decide se deseja compartilhar apenas para consulta.</p><div class="metric-grid"><div class="metric"><small>Entradas</small><strong class="positive">'+money(income)+'</strong></div><div class="metric"><small>Despesas</small><strong class="negative">'+money(expense)+'</strong></div><div class="metric"><small>Saldo</small><strong>'+money(income-expense)+'</strong></div></div><div class="section-head"><h2>Movimentações</h2><button class="primary" id="addTransaction">+ Adicionar</button></div><div class="card" id="transactionList">'+(financeRows.length?financeRows.map(x=>'<div class="list-row"><div class="list-main"><strong>'+escapeHtml(x.description)+'</strong><small>'+escapeHtml(x.category||"Sem categoria")+' · '+(x.due_date||"Sem data")+'</small></div><span class="amount '+(x.kind==="income"?"positive":"negative")+'">'+(x.kind==="income"?"+":"−")+money(x.amount)+'</span></div>').join(""):'<div class="empty">Nenhuma movimentação cadastrada.<br>Use “Adicionar” para registrar a primeira.</div>')+'</div><div class="card"><span class="eyebrow">Compartilhamento</span><h3 style="margin:8px 0">Seu Financeiro é só seu</h3><p class="subtle">O compartilhamento será opcional e permitirá somente consulta pelo parceiro, sem juntar as contas.</p><span class="pill">Privado por padrão</span></div>';
  document.querySelector("#addTransaction").addEventListener("click",showTransactionForm);
}
function showTransactionForm(){
  const box=document.createElement("div");box.className="card";box.id="transactionForm";
  box.innerHTML='<div class="section-head"><h2>Nova movimentação</h2><button class="icon-button" id="cancelTransaction">×</button></div><form id="txForm"><div class="field"><label>Descrição</label><input name="description" required maxlength="100" placeholder="Ex.: Supermercado"></div><div class="form-grid"><div class="field"><label>Tipo</label><select name="kind"><option value="expense">Despesa</option><option value="income">Entrada</option></select></div><div class="field"><label>Valor (R$)</label><input name="amount" type="number" min="0.01" step="0.01" required placeholder="0,00"></div></div><div class="form-grid"><div class="field"><label>Categoria</label><select name="category"><option>Moradia</option><option>Alimentação</option><option>Transporte</option><option>Saúde</option><option>Compras</option><option>Lazer</option><option>Salário</option><option>Outros</option></select></div><div class="field"><label>Data</label><input name="due_date" type="date" value="'+today()+'"></div></div><button class="primary" type="submit">Salvar movimentação</button></form>';
  main.insertBefore(box,main.children[3]||null);box.scrollIntoView({behavior:"smooth",block:"start"});
  document.querySelector("#cancelTransaction").onclick=()=>box.remove();
  document.querySelector("#txForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const payload={owner_id:user.id,description:f.get("description"),kind:f.get("kind"),amount:Number(f.get("amount")),category:f.get("category"),due_date:f.get("due_date")||null};const {error}=await db.from("finance_transactions").insert(payload);if(error){toast(error.message);return}toast("Movimentação salva");await renderFinance()};
}
async function loadMarket(){
  const {data:members,error:memberError}=await db.from("shopping_members").select("space_id,shopping_spaces(id,name,invite_code,created_by)").eq("user_id",user.id).limit(1);
  if(memberError) throw memberError;
  shoppingSpace=members?.[0]?.shopping_spaces||null;
  if(shoppingSpace){const {data,error}=await db.from("shopping_items").select("*").eq("space_id",shoppingSpace.id).order("created_at",{ascending:false});if(error)throw error;shoppingRows=data||[]}else shoppingRows=[];
}
async function renderMarket(){
  main.innerHTML='<section class="loading"><div class="loader"></div><p>Carregando o Mercado...</p></section>';
  try{await loadMarket();drawMarket()}catch(err){main.innerHTML='<div class="card"><h2>Mercado</h2><p class="subtle">'+escapeHtml(err.message)+'</p><p class="subtle">A estrutura do banco precisa ser aplicada no Supabase para liberar esta área.</p></div>'}
}
function drawMarket(){
  if(!shoppingSpace){
    main.innerHTML='<span class="eyebrow">Espaço do casal</span><h1 class="page-title">Mercado</h1><p class="subtle">Crie a lista compartilhada ou entre em uma lista usando o código do parceiro.</p><div class="card"><h3>Começar uma lista compartilhada</h3><p class="subtle">Você poderá enviar o código para a outra pessoa entrar na mesma lista.</p><button class="primary" id="createSpace">Criar lista do casal</button></div><div class="card"><h3>Já tem um código?</h3><form id="joinSpace"><div class="field"><label>Código de convite</label><input name="code" required maxlength="8" placeholder="Ex.: A7K2P9"></div><button class="secondary" type="submit">Entrar na lista</button></form></div>';
    document.querySelector("#createSpace").onclick=createSpace;
    document.querySelector("#joinSpace").onsubmit=joinSpace;return;
  }
  const pending=shoppingRows.filter(x=>!x.checked),done=shoppingRows.filter(x=>x.checked);
  main.innerHTML='<span class="eyebrow">Espaço compartilhado</span><h1 class="page-title">Mercado</h1><p class="subtle">Lista do casal · '+escapeHtml(shoppingSpace.name)+'</p><div class="card"><span class="eyebrow">Código para compartilhar</span><div class="code-box">'+escapeHtml(shoppingSpace.invite_code)+'</div><p class="subtle">A outra pessoa pode usar este código para entrar na mesma lista.</p><button class="secondary" id="copyCode">Copiar código</button></div><div class="section-head"><h2>Lista de compras</h2><span class="pill">'+pending.length+' pendentes</span></div><div class="card"><form id="itemForm"><div class="field"><label>O que precisa comprar?</label><input name="name" required maxlength="100" placeholder="Ex.: Arroz, leite, café..."></div><div class="form-grid"><div class="field"><label>Quantidade</label><input name="quantity" value="1" maxlength="20"></div><div class="field"><label>Categoria</label><select name="category"><option>Mercearia</option><option>Hortifruti</option><option>Limpeza</option><option>Higiene</option><option>Bebidas</option><option>Outros</option></select></div></div><button class="primary" type="submit">+ Adicionar item</button></form></div><div class="card"><h3 style="margin-top:0">A comprar</h3>'+(pending.length?pending.map(itemRow).join(""):'<div class="empty">Nenhum item pendente.</div>')+'</div><div class="card"><h3 style="margin-top:0">Concluídos</h3>'+(done.length?done.map(itemRow).join(""):'<div class="empty">Os itens marcados como comprados aparecerão aqui.</div>')+'</div>';
  document.querySelector("#copyCode").onclick=()=>navigator.clipboard?.writeText(shoppingSpace.invite_code).then(()=>toast("Código copiado"));
  document.querySelector("#itemForm").onsubmit=addItem;
  document.querySelectorAll("[data-item-toggle]").forEach(el=>el.onchange=()=>toggleItem(el.dataset.itemToggle,el.checked));
  document.querySelectorAll("[data-item-delete]").forEach(el=>el.onclick=()=>deleteItem(el.dataset.itemDelete));
}
function itemRow(x){return '<div class="list-row"><input class="check" type="checkbox" data-item-toggle="'+x.id+'" '+(x.checked?"checked":"")+'><div class="list-main"><strong style="'+(x.checked?'text-decoration:line-through;color:var(--muted)':'')+'">'+escapeHtml(x.name)+'</strong><small>'+escapeHtml(x.quantity||"1")+' · '+escapeHtml(x.category||"Outros")+'</small></div><button class="icon-button" style="width:34px;height:34px;font-size:15px" data-item-delete="'+x.id+'" aria-label="Excluir item">×</button></div>'}
async function createSpace(){
  const code=Math.random().toString(36).slice(2,8).toUpperCase();
  const {data,error}=await db.from("shopping_spaces").insert({name:"Mercado do casal",invite_code:code,created_by:user.id}).select().single();
  if(error){toast(error.message);return}
  const {error:joinError}=await db.from("shopping_members").insert({space_id:data.id,user_id:user.id,role:"owner"});
  if(joinError){toast(joinError.message);return}toast("Lista compartilhada criada");await renderMarket();
}
async function joinSpace(e){
  e.preventDefault();const code=new FormData(e.currentTarget).get("code").trim().toUpperCase();
  const {data,error}=await db.rpc("join_shopping_space",{p_invite_code:code});
  if(error){toast(error.message);return}toast("Você entrou na lista");await renderMarket();
}
async function addItem(e){
  e.preventDefault();const f=new FormData(e.currentTarget);
  const {error}=await db.from("shopping_items").insert({space_id:shoppingSpace.id,created_by:user.id,name:f.get("name"),quantity:f.get("quantity"),category:f.get("category")});
  if(error){toast(error.message);return}toast("Item adicionado");await renderMarket();
}
async function toggleItem(id,checked){const {error}=await db.from("shopping_items").update({checked}).eq("id",id);if(error){toast(error.message);return}await renderMarket()}
async function deleteItem(id){const {error}=await db.from("shopping_items").delete().eq("id",id);if(error){toast(error.message);return}toast("Item removido");await renderMarket()}
document.querySelector("#menuButton").onclick=openPanel;
document.querySelector("#closeMenu").onclick=closePanel;
scrim.onclick=closePanel;
document.querySelectorAll("[data-view]").forEach(el=>el.addEventListener("click",()=>go(el.dataset.view)));
start();