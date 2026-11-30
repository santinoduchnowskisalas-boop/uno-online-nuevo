const socket = io();
const $ = id => document.getElementById(id);
let roomCode='', state=null, wildIndex=null, soundOn=false, toastTimer;
const COLOR_NAMES={red:'ROJO',yellow:'AMARILLO',green:'VERDE',blue:'AZUL'};
function playerName(){return $('name').value.trim()||'Jugador';}
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2800);}
function setLobbyMsg(msg){$('lobbyMsg').textContent=msg;toast(msg);}
function showGame(){ $('lobby').classList.add('hidden');$('game').classList.remove('hidden'); }
function label(c){return ({draw2:'+2',draw4:'+4',skip:'⊘',reverse:'↻',wild:'✦'})[c.value]||c.value;}
function cardClass(c){return c.color==='wild'?'wild':c.color;}
function canPlay(c){if(!state||!state.top)return false;if(state.pendingDraw)return c.value==='draw2'||c.value==='draw4';return c.color==='wild'||c.color===state.activeColor||c.value===state.top.value;}
$('create').onclick=()=>socket.emit('createRoom',{name:playerName()});
$('join').onclick=()=>socket.emit('joinRoom',{code:$('roomCode').value,name:playerName()});
$('roomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''));
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(roomCode);$('copy').textContent='¡Copiado!';toast('Código copiado. Mandáselo a tus amigos.');}catch{$('copy').textContent=roomCode;}};
$('start').onclick=()=>{const first=$('firstPlayer').value;$('shuffleOverlay').classList.remove('hidden');socket.emit('startGame',{firstPlayerId:first});setTimeout(()=>$('shuffleOverlay').classList.add('hidden'),1700);};
$('draw').onclick=()=>socket.emit('drawCard');
$('soundToggle').onclick=()=>{soundOn=!soundOn;$('soundToggle').textContent=soundOn?'♫':'♪';toast(soundOn?'Sonido activado (efectos visuales disponibles).':'Sonido desactivado.');};
function safe(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function render(){if(!state)return;showGame();$('codeText').textContent=state.code;$('playerTotal').textContent=`${state.players.length} jugador${state.players.length===1?'':'es'}`;$('turnText').textContent=state.turnName||'—';$('directionText').textContent=state.direction===1?'SENTIDO ↻':'SENTIDO ↺';$('pending').classList.toggle('hidden',!state.pendingDraw);$('pending').textContent=state.pendingDraw?`⚡ ¡ACUMULADO DE +${state.pendingDraw}! El siguiente puede sumar +2 o +4, o aceptar y robar.`:'';
 const mine=state.turnId===socket.id;const me=state.players.find(p=>p.isYou);$('turnBanner').textContent=state.winner?`🏆 ${state.winner} ganó la partida`:mine?(state.pendingDraw?`¡TE TOCA! Podés acumular o robar ${state.pendingDraw} cartas.`:'¡ES TU TURNO! Elegí una carta resaltada o robá.'):`Turno de ${state.turnName||'…'}`;$('turnHelp').textContent=state.winner?'Partida terminada.':mine?(state.pendingDraw?`Tenés que responder al acumulado de ${state.pendingDraw}.`:'Jugá una carta posible o robá una del mazo.'):'Esperá tu turno. Las cartas se habilitan automáticamente.';$('status').textContent=state.message||'';
 $('players').innerHTML=state.players.map(p=>`<div class="player-chip ${p.id===state.turnId?'active':''}"><strong>${safe(p.name)} ${p.isYou?'<span class="you">(VOS)</span>':''}</strong><small>🃏 ${p.count} cartas</small></div>`).join('');
 if(state.top){const top=$('topCard');top.className=`uno-card card-large ${cardClass(state.top)}`;top.innerHTML=`<span>${safe(label(state.top))}</span>`;$('activeColor').textContent=`COLOR ACTIVO: ${COLOR_NAMES[state.activeColor]||'—'}`;}
 $('start').disabled=!state.hostCanStart||state.started||state.winner;$('start').classList.toggle('hidden',state.started||!state.hostCanStart);$('hostControls').classList.toggle('hidden',state.started||!state.hostCanStart);$('draw').disabled=!state.started||state.winner||!mine;$('draw').textContent=state.pendingDraw?`Aceptar +${state.pendingDraw} y robar`:'Robar una carta';
 const select=$('firstPlayer');const old=select.value;select.innerHTML=state.players.map(p=>`<option value="${p.id}">${safe(p.name)}${p.isYou?' (vos)':''}</option>`).join('');if(state.players.some(p=>p.id===old))select.value=old;else if(state.players[0])select.value=state.players[0].id;
 $('handCount').textContent=state.hand.length;$('handHint').textContent=mine?'Tu turno: las cartas posibles están iluminadas.':'Esperá tu turno: pronto vas a poder jugar.';$('hand').innerHTML='';state.hand.forEach((c,i)=>{const b=document.createElement('button');b.className=`handcard ${cardClass(c)} ${mine&&canPlay(c)?'playable':''}`;b.innerHTML=`<span class="card-corner">${safe(label(c))}</span>${safe(label(c))}`;b.title=`${c.color} ${c.value}`;b.disabled=!state.started||!!state.winner||!mine||!canPlay(c);b.onclick=()=>{if(c.color==='wild'){wildIndex=i;$('colorModal').classList.remove('hidden');}else socket.emit('playCard',{index:i});};$('hand').appendChild(b);});
}
socket.on('joined',d=>{roomCode=d.code;$('codeText').textContent=roomCode;showGame();toast(`¡Sala ${roomCode} creada! Compartí el código.`);});
socket.on('state',s=>{const wasStarted=state?.started;state=s;render();if(!wasStarted&&s.started){$('shuffleOverlay').classList.remove('hidden');setTimeout(()=>$('shuffleOverlay').classList.add('hidden'),1500);}});
socket.on('errorMessage',msg=>{setLobbyMsg(msg);$('shuffleOverlay').classList.add('hidden');});
socket.on('connect_error',()=>setLobbyMsg('No se pudo conectar. Revisá que el servidor esté publicado y activo.'));
document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{if(wildIndex!==null)socket.emit('playCard',{index:wildIndex,color:b.dataset.color});wildIndex=null;$('colorModal').classList.add('hidden');});
$('colorModal').onclick=e=>{if(e.target.id==='colorModal'){$('colorModal').classList.add('hidden');wildIndex=null;}};
