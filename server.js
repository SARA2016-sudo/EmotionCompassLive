import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { randomInt } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });
const rooms = new Map();
const TEAMS = ['A', 'B', 'C', 'D'];
const PHASES = ['waiting', 'initial', 'twist', 'finished'];

function makeCode() {
  let code;
  do code = String(randomInt(100000, 1000000)); while (rooms.has(code));
  return code;
}
function activeTeams(room) {
  return TEAMS.filter(team => [...room.players.values()].some(p => p.team === team));
}
function publicRoom(room) {
  return {
    code: room.code, started: room.started, scenarioIndex: room.scenarioIndex,
    phase: room.phase, players: [...room.players.values()],
    progress: room.progress, decisions: room.decisions, scores: room.scores, finalVotes: room.finalVotes,
    activeTeams: activeTeams(room)
  };
}
function updateRoom(room) { io.to(room.code).emit('room:update', publicRoom(room)); }
function isHost(room, socket) { return room && room.hostId === socket.id; }
function reply(callback, ok, error) { callback?.(ok ? { ok: true } : { ok: false, error }); }

io.on('connection', socket => {
  socket.on('room:create', (_, callback) => {
    const code = makeCode();
    const room = {
      code, hostId: socket.id, started: false, scenarioIndex: 0,
      phase: 'waiting', players: new Map(),
      progress: Object.fromEntries(TEAMS.map(t => [t, { status: 'En attente', emotion: '', intensity: '', activity: '' }])),
      decisions: Object.fromEntries(TEAMS.map(t => [t, { initial: null, final: null }])),
      scores: Object.fromEntries(TEAMS.map(t => [t, 0])), finalVotes: {}
    };
    rooms.set(code, room); socket.join(code);
    callback?.({ ok: true, room: publicRoom(room) });
  });

  socket.on('room:join', ({ code, nickname }, callback) => {
    const room = rooms.get(String(code || '').trim());
    const name = String(nickname || '').trim().slice(0, 22);
    if (!room) return callback?.({ ok: false, error: 'Code de salle invalide.' });
    if (!name) return callback?.({ ok: false, error: 'Entre un pseudo.' });
    if (room.started) return callback?.({ ok: false, error: 'La partie a déjà commencé.' });
    const player = { id: socket.id, nickname: name, team: null };
    room.players.set(socket.id, player); socket.join(room.code);
    callback?.({ ok: true, player, room: publicRoom(room) }); updateRoom(room);
  });

  socket.on('team:choose', ({ code, team }, callback) => {
    const room = rooms.get(String(code || ''));
    const player = room?.players.get(socket.id);
    if (!player || !TEAMS.includes(team) || room.started) return reply(callback, false, 'Choix invalide.');
    player.team = team; reply(callback, true); updateRoom(room);
  });

  socket.on('game:start', ({ code }, callback) => {
    const room = rooms.get(String(code || ''));
    if (!isHost(room, socket)) return reply(callback, false, 'Action non autorisée.');
    if (!activeTeams(room).length) return reply(callback, false, 'Au moins un participant doit rejoindre une équipe.');
    room.started = true; room.phase = 'initial'; updateRoom(room); reply(callback, true);
  });

  socket.on('team:activity', ({ code, status, emotion, intensity, activity }, callback) => {
    const room = rooms.get(String(code || ''));
    const player = room?.players.get(socket.id);
    if (!room || !player?.team || !room.started || room.phase === 'finished') return reply(callback, false, 'Activité indisponible.');
    const p = room.progress[player.team];
    if (status !== undefined) p.status = String(status).slice(0, 40);
    if (emotion !== undefined) p.emotion = String(emotion).slice(0, 80);
    if (intensity !== undefined) p.intensity = String(intensity).slice(0, 30);
    if (activity !== undefined) p.activity = String(activity).slice(0, 80);
    p.updatedBy = player.nickname; p.updatedAt = Date.now();
    reply(callback, true); updateRoom(room);
  });

  socket.on('decision:submit', ({ code, strategy, action }, callback) => {
    const room = rooms.get(String(code || ''));
    const player = room?.players.get(socket.id);
    if (!room || !player?.team || !room.started || !['initial', 'twist'].includes(room.phase)) return reply(callback, false, 'Tu ne peux pas valider une décision maintenant.');
    const key = room.phase === 'initial' ? 'initial' : 'final';
    room.decisions[player.team][key] = { strategy: String(strategy || '').slice(0, 100), action: String(action || '').slice(0, 250), submittedBy: player.nickname, updatedAt: Date.now() };
    room.progress[player.team].status = key === 'initial' ? 'Décision initiale validée' : 'Décision finale validée';
    reply(callback, true); updateRoom(room);
  });


  socket.on('team:score', ({ code, team, points }, callback) => {
    const room = rooms.get(String(code || ''));
    if (!isHost(room, socket)) return reply(callback, false, 'Action non autorisée.');
    if (!TEAMS.includes(team) || ![1, 2, 3].includes(points)) return reply(callback, false, 'Attribution invalide.');
    room.scores[team] = (room.scores[team] || 0) + points;
    updateRoom(room); reply(callback, true);
  });

  socket.on('finale:vote', ({ code, choice }, callback) => {
    const room = rooms.get(String(code || ''));
    const player = room?.players.get(socket.id);
    const choices = ['Écouter et comprendre', 'Dialoguer et coopérer', 'Garder son calme et analyser', 'Agir ensemble avec un plan clair'];
    if (!room || !player?.team || room.phase !== 'finale') return reply(callback, false, 'Le défi final n’est pas ouvert.');
    if (!choices.includes(choice)) return reply(callback, false, 'Choix invalide.');
    room.finalVotes[player.team] = { choice, submittedBy: player.nickname, updatedAt: Date.now() };
    updateRoom(room); reply(callback, true);
  });

  socket.on('game:phase', ({ code, phase }, callback) => {
    const room = rooms.get(String(code || ''));
    if (!isHost(room, socket)) return reply(callback, false, 'Action non autorisée.');
    if (!['twist', 'finale', 'finished'].includes(phase)) return reply(callback, false, 'Phase invalide.');
    if (phase === 'finale' && (room.phase !== 'twist' || room.scenarioIndex !== 14)) return reply(callback, false, 'La finale est disponible après le scénario 15.');
    if (phase === 'finished' && room.phase !== 'finale') return reply(callback, false, 'Termine d’abord le défi final.');
    room.phase = phase; updateRoom(room); reply(callback, true);
  });

  socket.on('game:scenario', ({ code, index }, callback) => {
    const room = rooms.get(String(code || ''));
    if (!isHost(room, socket)) return reply(callback, false, 'Action non autorisée.');
    if (!Number.isInteger(index) || index < 0 || index > 14) return reply(callback, false, 'Scénario invalide.');
    if (room.phase !== 'twist') return reply(callback, false, 'Le rebondissement doit être affiché avant de continuer.');
    if (index !== room.scenarioIndex + 1) return reply(callback, false, 'Les scénarios doivent être joués dans l’ordre.');
    room.scenarioIndex = index; room.phase = 'initial';
    room.decisions = Object.fromEntries(TEAMS.map(t => [t, { initial: null, final: null }]));
    room.progress = Object.fromEntries(TEAMS.map(t => [t, { status: 'En attente', emotion: '', intensity: '', activity: '' }]));
    updateRoom(room); reply(callback, true);
  });

  socket.on('disconnect', () => {
    for (const room of rooms.values()) {
      if (room.hostId === socket.id) { io.to(room.code).emit('room:closed'); rooms.delete(room.code); }
      else if (room.players.delete(socket.id)) updateRoom(room);
    }
  });
});
app.get('/api/health', (_, res) => res.json({ status: 'ok', rooms: rooms.size }));

// In production, Express serves the Vite build and Socket.IO from the same origin.
const distDir = resolve(process.cwd(), 'dist');
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/.*/, (_, res) => res.sendFile(resolve(distDir, 'index.html')));
}

const PORT = Number(process.env.PORT) || 3001;
httpServer.listen(PORT, '0.0.0.0', () => console.log(`EmotionCompass server listening on port ${PORT}`));
