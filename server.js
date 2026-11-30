const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const path = require('path');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3000;
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_, res) => res.json({ ok: true, game: 'UNO ONLINE' }));
const rooms = new Map();
const COLORS = ['red','yellow','green','blue'];
const MAX_PLAYERS = 10;
const makeCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const shuffle = a => { for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
function makeDeck(){const d=[];for(const color of COLORS){d.push({color,value:'0'});for(let n=1;n<=9;n++)d.push({color,value:String(n)},{color,value:String(n)});for(const value of ['skip','reverse','draw2'])d.push({color,value},{color,value});}for(let i=0;i<4;i++)d.push({color:'wild',value:'wild'},{color:'wild',value:'draw4'});return shuffle(d);}
function draw(room,p,n){for(let i=0;i<n;i++){if(!room.deck.length&&room.discard.length>1){const top=room.discard.pop();room.deck=shuffle(room.discard);room.discard=[top];}if(room.deck.length)p.hand.push(room.deck.pop());}}
function current(r){return r.players[r.turnIndex];}
function next(r,steps=1){return (r.turnIndex+r.direction*steps+r.players.length*2)%r.players.length;}
function findRoom(id){return [...rooms.values()].find(r=>r.players.some(p=>p.id===id));}
function valid(r,c){if(r.pendingDraw)return c.value==='draw2'||c.value==='draw4';const top=r.discard.at(-1);return c.color==='wild'||c.color===r.activeColor||c.value===top.value;}
function state(r,id){return {code:r.code,hostId:r.hostId,players:r.players.map(p=>({id:p.id,name:p.name,count:p.hand.length,isYou:p.id===id})),hand:r.players.find(p=>p.id===id)?.hand||[],top:r.discard.at(-1)||null,activeColor:r.activeColor,turnId:current(r)?.id||null,turnName:current(r)?.name||'',direction:r.direction,pendingDraw:r.pendingDraw,message:r.message,started:r.started,winner:r.winner,hostCanStart:r.hostId===id&&r.players.length>=2,firstPlayerId:r.firstPlayerId};}
function emit(r){for(const p of r.players)io.to(p.id).emit('state',state(r,p.id));}
function remove(socket){const r=findRoom(socket.id);if(!r)return;const idx=r.players.findIndex(p=>p.id===socket.id);r.players.splice(idx,1);if(!r.players.length){rooms.delete(r.code);return;}if(idx<r.turnIndex)r.turnIndex--;if(r.turnIndex>=r.players.length)r.turnIndex=0;if(r.hostId===socket.id)r.hostId=r.players[0].id;if(r.players.length<2&&r.started){r.started=false;r.message='La partida se pausó: hacen falta al menos 2 jugadores.';}else r.message='Un jugador salió. El anfitrión se actualizó si hacía falta.';emit(r);}
io.on('connection',s=>{
 s.on('createRoom',({name})=>{name=String(name||'Jugador').trim().slice(0,16)||'Jugador';let c=makeCode();while(rooms.has(c))c=makeCode();const r={code:c,hostId:s.id,players:[{id:s.id,name,hand:[]}],deck:[],discard:[],turnIndex:0,direction:1,activeColor:null,pendingDraw:0,started:false,winner:null,message:'Compartí el código para que se unan tus amigos.',firstPlayerId:null};rooms.set(c,r);s.join(c);s.emit('joined',{code:c});emit(r);});
 s.on('joinRoom',({code,name})=>{code=String(code||'').trim().toUpperCase();name=String(name||'Jugador').trim().slice(0,16)||'Jugador';const r=rooms.get(code);if(!r)return s.emit('errorMessage','No existe esa sala. Revisá el código.');if(r.started)return s.emit('errorMessage','La partida ya empezó.');if(r.players.length>=MAX_PLAYERS)return s.emit('errorMessage','La sala está llena (máximo 10).');if(r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))name+=Math.floor(Math.random()*90+10);r.players.push({id:s.id,name,hand:[]});s.join(code);s.emit('joined',{code});r.message=`${name} se unió. Ya son ${r.players.length} jugadores.`;emit(r);});
 s.on('startGame',({firstPlayerId}={})=>{const r=findRoom(s.id);if(!r||r.hostId!==s.id||r.started)return;if(r.players.length<2)return s.emit('errorMessage','Necesitan al menos 2 jugadores.');r.deck=makeDeck();r.discard=[];r.players.forEach(p=>{p.hand=[];draw(r,p,7);});let first=r.deck.pop();while(['draw4','wild','draw2','skip','reverse'].includes(first.value)){r.deck.unshift(first);first=r.deck.pop();}r.discard.push(first);r.activeColor=first.color;r.direction=1;r.pendingDraw=0;r.turnIndex=Math.max(0,r.players.findIndex(p=>p.id===firstPlayerId));r.firstPlayerId=r.players[r.turnIndex].id;r.started=true;r.winner=null;r.message=`¡Mazo mezclado! Empieza ${r.players[r.turnIndex].name}.`;emit(r);});
 s.on('playCard',({index,color})=>{const r=findRoom(s.id);if(!r||!r.started||r.winner)return;const p=current(r);if(!p||p.id!==s.id)return s.emit('errorMessage','Todavía no es tu turno.');index=Number(index);const card=p.hand[index];if(!card||!valid(r,card))return s.emit('errorMessage','Esa carta no se puede jugar ahora.');if(card.color==='wild'&&!COLORS.includes(color))return s.emit('errorMessage','Elegí un color para el comodín.');p.hand.splice(index,1);r.discard.push(card);r.activeColor=card.color==='wild'?color:card.color;const label={draw2:'+2',draw4:'+4',skip:'Salta',reverse:'Reversa',wild:'Comodín'}[card.value]||card.value;r.message=`${p.name} jugó ${label}${card.color==='wild'?' y eligió '+color:''}.`;
 if(card.value==='draw2'||card.value==='draw4'){r.pendingDraw+=card.value==='draw2'?2:4;r.turnIndex=next(r);}else if(card.value==='skip'){r.turnIndex=next(r,2);}else if(card.value==='reverse'){r.direction*=-1;r.turnIndex=next(r);}else r.turnIndex=next(r);
 if(p.hand.length===0){r.winner=p.name;r.message=`🏆 ¡${p.name} ganó la partida!`;}emit(r);});
 s.on('drawCard',()=>{const r=findRoom(s.id);if(!r||!r.started||r.winner)return;const p=current(r);if(!p||p.id!==s.id)return s.emit('errorMessage','Todavía no es tu turno.');const amount=r.pendingDraw||1;draw(r,p,amount);r.message=r.pendingDraw?`${p.name} aceptó el acumulado y robó ${amount} cartas.`:`${p.name} robó una carta y terminó su turno.`;r.pendingDraw=0;r.turnIndex=next(r);emit(r);});
 s.on('disconnect',()=>remove(s));
});
server.listen(PORT,'0.0.0.0',()=>console.log(`UNO ONLINE escuchando en ${PORT}`));
