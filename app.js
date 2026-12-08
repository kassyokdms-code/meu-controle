import { createClient } from "https://esm.sh/@supabase/supabase-js@2.105.0";
const SUPABASE_URL = "https://wqtzjhwwxjpmyusygmml.supabase.co";
const SUPABASE_KEY = "sb_publishable_6tyDIvZe9YYa0Z0WrODFjw_TdzRNi7M";
const db = createClient(SUPABASE_URL, SUPABASE_KEY);
const main = document.querySelector("#main");
const panel = document.querySelector("#sidePanel");
const scrim = document.querySelector("#scrim");
const toastEl = document.querySelector("#toast");
let user = null, currentView = "home", financeRows = [], workspaceId = null, marketList = null, shoppingRows = [], toastTimer;
const money = n => Number(n || 0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const localDate = (date=new Date()) => { const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0"); return `${y}-${m}-${d}`; };
const today = () => localDate();
const monthStart = () => { const d=new Date(); return localDate(new Date(d.getFullYear(),d.getMonth(),1)); };
function toast(msg){toastEl.textContent=msg;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2600)}
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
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
    main.innerHTML='<section class="card"><span class="eyebrow">Acesso inicial</span><h1 class="page-title">Não foi possível abrir seu espaço</h1><p class="subtle">'+esc(err.message||"Verifique se o acesso anônimo está habilitado no Supabase.")+'</p><p class="subtle">O Meu Controle não pede e-mail nem senha. Para abrir diretamente, habilite <b>Anonymous Sign-Ins</b> em Authentication → Sign In / Providers no projeto Meu Controle.</p><button class="primary" id="retry">Tentar novamente</button></section>';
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
  main.innerHTML='<div class="welcome"><span class="eyebrow">Bem-vindo ao seu espaço</span><h1>Organize sua vida<br>com mais tranquilidade.</h1><p>Suas finanças no seu ritmo e as compras em um só lugar.</p></div><div class="section-head"><h2>O que você deseja acessar?</h2></div><div class="area-grid"><button class="area-card" data-view="financeiro"><div class="area-icon">▤</div><strong>Financeiro</strong><small>Contas, entradas e despesas</small></button><button class="area-card" data-view="mercado"><div class="area-icon">🛒</div><strong>Mercado</strong><small>Lista compartilhada</small></button></div><div class="card" style="margin-top:18px"><span class="eyebrow">Privacidade</span><p class="subtle" style="margin-bottom:0">Seu Financeiro é particular por padrão. O Mercado tem um espaço próprio para compartilhar com seu parceiro.</p></div>';
}
function renderMore(){
  main.innerHTML='<span class="eyebrow">Menu</span><h1 class="page-title">Mais</h1><p class="subtle">Acesse suas áreas do Meu Controle.</p><div class="area-grid"><button class="area-card" data-view="financeiro"><div class="area-icon">▤</div><strong>Financeiro</strong><small>Movimentações, contas e metas</small></button><button class="area-card" data-view="mercado"><div class="area-icon">🛒</div><strong>Mercado</strong><small>Lista de compras do casal</small></button></div>';
}
async function loadFinance(){
  const {data,error}=await db.from("finance_transactions").select("*").eq("user_id",user.id).gte("occurred_on",monthStart()).order("occurred_on",{ascending:false}).limit(200);
  if(error) throw error;financeRows=data||[];
}
async function renderFinance(){
  main.innerHTML='<section class="loading"><div class="loader"></div><p>Carregando seu Financeiro...</p></section>';
  try{await loadFinance();drawFinance()}catch(err){main.innerHTML='<div class="card"><h2>Financeiro</h2><p class="subtle">'+esc(err.message)+'</p><p class="subtle">Não foi possível carregar as movimentações. Confira a configuração do banco e o acesso anônimo.</p></div>'}
}
function drawFinance(){
  const income=financeRows.filter(x=>x.kind==="income").reduce((s,x)=>s+Number(x.amount),0);
  const expense=financeRows.filter(x=>x.kind==="expense").reduce((s,x)=>s+Number(x.amount),0);
  main.innerHTML='<span class="eyebrow">Seu espaço particular · '+new Date().toLocaleDateString("pt-BR",{month:"long",year:"numeric"})+'</span><h1 class="page-title">Financeiro</h1><p class="subtle">Suas movimentações ficam privadas. Você decide se deseja compartilhar para consulta.</p><div class="metric-grid"><div class="metric"><small>Entradas</small><strong class="positive">'+money(income)+'</strong></div><div class="metric"><small>Despesas</small><strong class="negative">'+money(expense)+'</strong></div><div class="metric"><small>Saldo do mês</small><strong>'+money(income-expense)+'</strong></div></div><div class="section-head"><h2>Movimentações do mês</h2><button class="primary" id="addTransaction">+ Adicionar</button></div><div class="card">'+(financeRows.length?financeRows.map(x=>'<div class="list-row"><div class="list-main"><strong>'+esc(x.description||"Movimentação")+'</strong><small>'+esc(x.category_name||"Outros")+' · '+(x.occurred_on||"Sem data")+'</small></div><span class="amount '+(x.kind==="income"?"positive":"negative")+'">'+(x.kind==="income"?"+":"−")+money(x.amount)+'</span></div>').join(""):'<div class="empty">Nenhuma movimentação neste mês.<br>Use “Adicionar” para registrar a primeira.</div>')+'</div><div class="card"><span class="eyebrow">Compartilhamento</span><h3 style="margin:8px 0">Seu Financeiro é só seu</h3><p class="subtle">O compartilhamento é opcional. Quando ativado, o parceiro poderá consultar, sem editar suas informações.</p><label style="display:flex;align-items:center;gap:10px;font-size:13px"><input type="checkbox" id="shareFinance"> Compartilhar meu Financeiro para consulta</label><p class="subtle" id="shareNote">O compartilhamento depende do vínculo do Mercado e será configurado depois do cadastro dos dois usuários.</p></div>';
  document.querySelector("#addTransaction").onclick=showTransactionForm;
  loadFinanceSharing();
}
async function loadFinanceSharing(){
  const {data,error}=await db.from("finance_sharing_settings").select("enabled").eq("user_id",user.id).maybeSingle();
  if(error)return;
  const cb=document.querySelector("#shareFinance");if(cb)cb.checked=!!data?.enabled;
  if(cb)cb.onchange=async()=>{const {data:ok,error:err}=await db.rpc("set_finance_sharing",{p_enabled:cb.checked});if(err){cb.checked=!cb.checked;toast(err.message)}else toast(cb.checked?"Compartilhamento ativado":"Financeiro privado")};
}
function showTransactionForm(){
  const box=document.createElement("div");box.className="card";box.id="transactionForm";
  box.innerHTML='<div class="section-head"><h2>Nova movimentação</h2><button class="icon-button" id="cancelTransaction">×</button></div><form id="txForm"><div class="field"><label>Descrição</label><input name="description" required maxlength="120" placeholder="Ex.: Mercado, salário, aluguel"></div><div class="form-grid"><div class="field"><label>Tipo</label><select name="kind"><option value="expense">Despesa</option><option value="income">Entrada</option></select></div><div class="field"><label>Valor (R$)</label><input name="amount" type="number" min="0.01" step="0.01" required placeholder="0,00"></div></div><div class="form-grid"><div class="field"><label>Categoria</label><input name="category_name" maxlength="60" placeholder="Ex.: Moradia, alimentação" value="Outros"></div><div class="field"><label>Data</label><input name="occurred_on" type="date" value="'+today()+'"></div></div><div class="field"><label>Forma de pagamento (opcional)</label><select name="payment_method"><option value="">Não informado</option><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="card">Cartão (crédito ou débito)</option><option value="boleto">Boleto</option></select></div><button class="primary" type="submit">Salvar movimentação</button></form>';
  main.insertBefore(box,main.children[3]||null);box.scrollIntoView({behavior:"smooth",block:"start"});
  document.querySelector("#cancelTransaction").onclick=()=>box.remove();
  document.querySelector("#txForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const payload={user_id:user.id,description:f.get("description"),kind:f.get("kind"),amount:Number(f.get("amount")),category_name:f.get("category_name")||"Outros",occurred_on:f.get("occurred_on")||today(),payment_method:f.get("payment_method")||null};const {error}=await db.from("finance_transactions").insert(payload);if(error){toast(error.message);return}toast("Movimentação salva");await renderFinance()};
}
async function loadMarket(){
  const {data:wid,error:werr}=await db.rpc("get_or_create_market_workspace");
  if(werr)throw werr;
  workspaceId=wid;
  if(!workspaceId){marketList=null;shoppingRows=[];return}
  const {data:lists,error:lerr}=await db.from("market_lists").select("*").eq("workspace_id",workspaceId).order("created_at",{ascending:true}).limit(1);
  if(lerr)throw lerr;
  marketList=lists?.[0]||null;
  if(!marketList){const {data,error}=await db.from("market_lists").insert({user_id:user.id,workspace_id:workspaceId,title:"Lista de compras"}).select().single();if(error)throw error;marketList=data}
  const {data,error}=await db.from("market_list_items").select("*").eq("list_id",marketList.id).order("created_at",{ascending:false});
  if(error)throw error;shoppingRows=data||[];
}
async function renderMarket(){
  main.innerHTML='<section class="loading"><div class="loader"></div><p>Carregando o Mercado...</p></section>';
  try{await loadMarket();drawMarket()}catch(err){main.innerHTML='<div class="card"><h2>Mercado</h2><p class="subtle">'+esc(err.message)+'</p><p class="subtle">Não foi possível carregar o espaço compartilhado. O acesso inicial precisa estar habilitado no Supabase.</p></div>'}
}
function drawMarket(){
  if(!workspaceId){
    main.innerHTML='<span class="eyebrow">Espaço do casal</span><h1 class="page-title">Mercado</h1><p class="subtle">Sua conta temporária está aguardando o cadastro permanente para receber o convite de compartilhamento.</p><div class="card"><span class="pill">Lista compartilhada</span><h3>Mercado do casal</h3><p class="subtle">Assim que as duas contas estiverem cadastradas, vamos vincular os dois acessos com segurança.</p></div>';return;
  }
  const pending=shoppingRows.filter(x=>!x.checked),done=shoppingRows.filter(x=>x.checked);
  main.innerHTML='<span class="eyebrow">Espaço compartilhado</span><h1 class="page-title">Mercado</h1><p class="subtle">'+esc(marketList?.title||"Lista de compras")+'</p><div class="card"><span class="eyebrow">Compartilhamento</span><h3 style="margin:8px 0">Lista do casal</h3><p class="subtle">O espaço está pronto. O convite do parceiro será liberado quando o cadastro permanente estiver disponível.</p><span class="pill">Espaço separado do Financeiro</span></div><div class="section-head"><h2>Lista de compras</h2><span class="pill">'+pending.length+' pendentes</span></div><div class="card"><form id="itemForm"><div class="field"><label>O que precisa comprar?</label><input name="item_name" required maxlength="100" placeholder="Ex.: Arroz, leite, café..."></div><div class="form-grid"><div class="field"><label>Quantidade</label><input name="quantity" type="number" min="0.1" step="0.1" value="1"></div><div class="field"><label>Marca preferida (opcional)</label><input name="preferred_brand" maxlength="80" placeholder="Marca"></div></div><div class="field"><label>Observação (opcional)</label><input name="notes" maxlength="200" placeholder="Detalhes do item"></div><button class="primary" type="submit">+ Adicionar item</button></form></div><div class="card"><h3 style="margin-top:0">A comprar</h3>'+(pending.length?pending.map(itemRow).join(""):'<div class="empty">Nenhum item pendente.</div>')+'</div><div class="card"><h3 style="margin-top:0">Concluídos</h3>'+(done.length?done.map(itemRow).join(""):'<div class="empty">Os itens marcados como comprados aparecerão aqui.</div>')+'</div>';
  document.querySelector("#itemForm").onsubmit=addItem;
  document.querySelectorAll("[data-item-toggle]").forEach(el=>el.onchange=()=>toggleItem(el.dataset.itemToggle,el.checked));
  document.querySelectorAll("[data-item-delete]").forEach(el=>el.onclick=()=>deleteItem(el.dataset.itemDelete));
}
function itemRow(x){return '<div class="list-row"><input class="check" type="checkbox" data-item-toggle="'+x.id+'" '+(x.checked?"checked":"")+'><div class="list-main"><strong style="'+(x.checked?'text-decoration:line-through;color:var(--muted)':'')+'">'+esc(x.item_name)+'</strong><small>Qtd. '+esc(x.quantity??"1")+(x.preferred_brand?" · "+esc(x.preferred_brand):"")+(x.notes?" · "+esc(x.notes):"")+'</small></div><button class="icon-button" style="width:34px;height:34px;font-size:15px" data-item-delete="'+x.id+'" aria-label="Excluir item">×</button></div>'}
async function addItem(e){
  e.preventDefault();const f=new FormData(e.currentTarget);
  const {error}=await db.from("market_list_items").insert({user_id:user.id,list_id:marketList.id,workspace_id:workspaceId,item_name:f.get("item_name"),quantity:Number(f.get("quantity")||1),preferred_brand:f.get("preferred_brand")||null,notes:f.get("notes")||null});
  if(error){toast(error.message);return}toast("Item adicionado");await renderMarket();
}
async function toggleItem(id,checked){const {error}=await db.from("market_list_items").update({checked}).eq("id",id);if(error){toast(error.message);return}await renderMarket()}
async function deleteItem(id){const {error}=await db.from("market_list_items").delete().eq("id",id);if(error){toast(error.message);return}toast("Item removido");await renderMarket()}
document.querySelector("#menuButton").onclick=openPanel;
document.querySelector("#closeMenu").onclick=closePanel;
scrim.onclick=closePanel;
document.querySelectorAll("[data-view]").forEach(el=>el.addEventListener("click",()=>go(el.dataset.view)));
start();