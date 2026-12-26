const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const missions = require('./missions.json');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3001;
const distPath = path.join(__dirname, 'dist');

const rooms = new Map();

function token() {
  return crypto.randomBytes(24).toString('hex');
}

function makeCode() {
  let code;
  do {
    code = crypto.randomBytes(4).toString('hex').slice(0, 6).toUpperCase();
  } while (rooms.has(code));
  return code;
}

function reply(callback, data) {
  if (typeof callback === 'function') callback(data);
}

function cleanName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').slice(0, 40);
}

function isHost(room, socket) {
  return room.hostSocketId === socket.id &&
         socket.data.role === 'host';
}

function getRoom(socket, code) {
  const room = rooms.get(String(code || '').toUpperCase());

  if (!room) return { error: 'Salle introuvable.' };
  if (socket.data.roomCode !== room.code) {
    return { error: 'Vous ne faites pas partie de cette salle.' };
  }

  return { room };
}

function getParticipant(room, socket) {
  const player = room.players.get(socket.data.playerId);
  if (!player || player.socketId !== socket.id) return null;
  return player;
}

function missionResult(player, index) {
  return player.results[index] || {
    initial: null,
    final: null,
    emotion: null,
    intensity: null,
    score: 0,
    completed: false
  };
}

function ranking(room) {
  return [...room.players.values()]
    .map(player => ({
      id: player.id,
      firstName: player.firstName,
      lastName: player.lastName,
      score: player.totalScore
    }))
    .sort((a, b) => b.score - a.score)
    .map((player, index) => ({ ...player, rank: index + 1 }));
}


function missionRanking(room) {
  return [...room.players.values()]
    .map(player => ({
      id: player.id,
      firstName: player.firstName,
      lastName: player.lastName,
      score: missionResult(player, room.missionIndex).score || 0
    }))
    .sort((a, b) => b.score - a.score)
    .map((player, index) => ({ ...player, rank: index + 1 }));
}

function publicRoom(room, hostView) {
  const players = [...room.players.values()].map(player => ({
    id: player.id,
    firstName: player.firstName,
    lastName: player.lastName,
    connected: Boolean(player.socketId),
    initialSubmitted: missionResult(player, room.missionIndex).initial !== null,
    finalSubmitted: missionResult(player, room.missionIndex).final !== null,
    score: hostView ? player.totalScore : null
  }));

  const data = {
    code: room.code,
    started: room.started,
    phase: room.phase,
    missionIndex: room.missionIndex,
    missionCount: missions.length,
    players,
    ranking: room.phase === 'leaderboard' || room.phase === 'finished'
      ? ranking(room)
      : [],
    missionRanking: room.phase === 'leaderboard'
      ? missionRanking(room)
      : [],
    mission: room.phase === 'finished'
      ? null
      : {
          id: missions[room.missionIndex].id,
          title: missions[room.missionIndex].title,
          context: missions[room.missionIndex].context,
          situation: missions[room.missionIndex].situation,
          objective: missions[room.missionIndex].objective,
          initialChoices: missions[room.missionIndex].initialChoices,
          twist: room.phase === 'twist' ||
                 room.phase === 'correction' ||
                 room.phase === 'leaderboard'
            ? missions[room.missionIndex].twist
            : null,
          finalChoices: room.phase === 'twist' ||
                        room.phase === 'correction' ||
                        room.phase === 'leaderboard'
            ? missions[room.missionIndex].finalChoices
            : null,
          explanation: room.phase === 'correction' ||
                       room.phase === 'leaderboard'
            ? missions[room.missionIndex].explanation
            : null,
          correctInitial: room.phase === 'correction' ||
                          room.phase === 'leaderboard'
            ? missions[room.missionIndex].correctInitial
            : null,
          correctFinal: room.phase === 'correction' ||
                         room.phase === 'leaderboard'
            ? missions[room.missionIndex].correctFinal
            : null
        }
  };

  if (hostView) {
    data.answers = players.map(person => {
      const player = room.players.get(person.id);
      return {
        id: player.id,
        firstName: player.firstName,
        lastName: player.lastName,
        result: missionResult(player, room.missionIndex),
        history: player.results
      };
    });
  }

  return data;
}

function sendRoom(room) {
  for (const socket of io.sockets.sockets.values()) {
    if (socket.data.roomCode !== room.code) continue;

    const hostView = socket.data.role === 'host';
    const payload = {
      room: publicRoom(room, hostView)
    };

    if (!hostView) {
      const player = room.players.get(socket.data.playerId);
      payload.self = player ? {
        id: player.id,
        result: missionResult(player, room.missionIndex),
        totalScore: player.totalScore,
        history: player.results
      } : null;
    }

    socket.emit('room:update', payload);
  }
}

function hostOnly(room, socket) {
  return isHost(room, socket);
}

function resetMission(room) {
  room.phase = 'initial';
  room.phaseStartedAt = Date.now();
}

function createRoom(socket, callback) {
  const code = makeCode();
  const hostToken = token();

  const room = {
    code,
    hostToken,
    hostSocketId: socket.id,
    started: false,
    phase: 'waiting',
    missionIndex: 0,
    phaseStartedAt: Date.now(),
    players: new Map()
  };

  rooms.set(code, room);
  socket.data.roomCode = code;
  socket.data.role = 'host';
  socket.join(code);

  reply(callback, {
    ok: true,
    code,
    hostToken,
    room: publicRoom(room, true)
  });

  sendRoom(room);
}

io.on('connection', socket => {
  socket.on('room:create', (_, callback) => {
    createRoom(socket, callback);
  });

  socket.on('host:reconnect', (data = {}, callback) => {
    const room = rooms.get(String(data.code || '').toUpperCase());

    if (!room || !data.token || data.token !== room.hostToken) {
      return reply(callback, { ok: false, error: 'Reconnexion impossible.' });
    }

    if (room.hostSocketId) {
      const oldSocket = io.sockets.sockets.get(room.hostSocketId);
      if (oldSocket && oldSocket.id !== socket.id) {
        oldSocket.data.role = 'disconnected';
        oldSocket.leave(room.code);
      }
    }

    room.hostSocketId = socket.id;
    socket.data.roomCode = room.code;
    socket.data.role = 'host';
    socket.join(room.code);

    reply(callback, {
      ok: true,
      room: publicRoom(room, true)
    });

    sendRoom(room);
  });

  socket.on('room:join', (data = {}, callback) => {
    const code = String(data.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    const firstName = cleanName(data.firstName);
    const lastName = cleanName(data.lastName);

    if (!room) return reply(callback, { ok: false, error: 'Code invalide.' });
    if (!firstName || !lastName) {
      return reply(callback, { ok: false, error: 'Prénom et nom obligatoires.' });
    }
    if (room.phase === 'finished') {
      return reply(callback, { ok: false, error: 'Cette partie est terminée.' });
    }

    let player;

    if (data.token) {
      player = [...room.players.values()].find(p => p.token === data.token);
    }

    if (player) {
      if (
        player.firstName.toLowerCase() !== firstName.toLowerCase() ||
        player.lastName.toLowerCase() !== lastName.toLowerCase()
      ) {
        return reply(callback, { ok: false, error: 'Identité incorrecte.' });
      }

      if (player.socketId) {
        const previous = io.sockets.sockets.get(player.socketId);
        if (previous && previous.id !== socket.id) {
          previous.data.role = 'disconnected';
          previous.leave(room.code);
        }
      }
    } else {
      player = {
        id: crypto.randomUUID(),
        token: token(),
        firstName,
        lastName,
        socketId: null,
        results: {},
        totalScore: 0
      };
      room.players.set(player.id, player);
    }

    player.socketId = socket.id;
    socket.data.roomCode = room.code;
    socket.data.role = 'participant';
    socket.data.playerId = player.id;
    socket.join(room.code);

    reply(callback, {
      ok: true,
      token: player.token,
      playerId: player.id,
      room: publicRoom(room, false),
      self: {
        id: player.id,
        result: missionResult(player, room.missionIndex),
        totalScore: player.totalScore,
        history: player.results
      }
    });

    sendRoom(room);
  });

  socket.on('game:start', (data = {}, callback) => {
    const found = getRoom(socket, data.code);
    if (found.error) return reply(callback, { ok: false, error: found.error });

    const room = found.room;
    if (!hostOnly(room, socket)) {
      return reply(callback, { ok: false, error: 'Action réservée à l’hôte.' });
    }
    if (room.started) return reply(callback, { ok: false, error: 'Partie déjà lancée.' });
    if (![...room.players.values()].some(player => player.socketId)) {
      return reply(callback, { ok: false, error: 'Aucun participant connecté.' });
    }

    room.started = true;
    resetMission(room);
    sendRoom(room);
    reply(callback, { ok: true });
  });

  socket.on('decision:submit', (data = {}, callback) => {
    const found = getRoom(socket, data.code);
    if (found.error) return reply(callback, { ok: false, error: found.error });

    const room = found.room;
    const player = getParticipant(room, socket);

    if (!player) return reply(callback, { ok: false, error: 'Participant introuvable.' });

    const mission = missions[room.missionIndex];
    const result = missionResult(player, room.missionIndex);

    if (room.phase === 'initial' && data.stage === 'initial') {
      if (result.initial !== null) {
        return reply(callback, { ok: false, error: 'Réponse initiale déjà enregistrée.' });
      }
      if (!Number.isInteger(data.choiceIndex) ||
          data.choiceIndex < 0 || data.choiceIndex > 3) {
        return reply(callback, { ok: false, error: 'Choix invalide.' });
      }

      result.initial = data.choiceIndex;
      result.emotion = String(data.emotion || '').slice(0, 30);
      result.intensity = String(data.intensity || '').slice(0, 20);
      result.initialCorrect = data.choiceIndex === mission.correctInitial;
      result.initialScore = mission.initialScores[data.choiceIndex];
      result.score = result.initialScore;
      player.results[room.missionIndex] = result;
      player.totalScore = Object.values(player.results)
        .reduce((sum, item) => sum + (item.score || 0), 0);
    } else if (room.phase === 'twist' && data.stage === 'final') {
      if (result.final !== null) {
        return reply(callback, { ok: false, error: 'Réponse finale déjà enregistrée.' });
      }
      if (!Number.isInteger(data.choiceIndex) ||
          data.choiceIndex < 0 || data.choiceIndex > 3) {
        return reply(callback, { ok: false, error: 'Choix invalide.' });
      }

      result.final = data.choiceIndex;
      result.finalCorrect = data.choiceIndex === mission.correctFinal;

      const elapsed = Math.max(0, Date.now() - room.phaseStartedAt) / 1000;
      const speedBonus = Math.max(0, Math.min(10, Math.round(10 * (1 - elapsed / 120))));

      result.speedBonus = speedBonus;
      result.finalScore = mission.finalScores[data.choiceIndex];
      result.score = result.initialScore + result.finalScore + speedBonus;
      result.completed = true;
      player.results[room.missionIndex] = result;
      player.totalScore = Object.values(player.results)
        .reduce((sum, item) => sum + (item.score || 0), 0);
    } else {
      return reply(callback, { ok: false, error: 'Les réponses ne sont pas ouvertes.' });
    }

    sendRoom(room);
    reply(callback, { ok: true, result });
  });

  socket.on('host:reveal-twist', (data = {}, callback) => {
    const found = getRoom(socket, data.code);
    if (found.error) return reply(callback, { ok: false, error: found.error });

    const room = found.room;
    if (!hostOnly(room, socket)) {
      return reply(callback, { ok: false, error: 'Action réservée à l’hôte.' });
    }
    if (room.phase !== 'initial') {
      return reply(callback, { ok: false, error: 'Phase incorrecte.' });
    }

    room.phase = 'twist';
    room.phaseStartedAt = Date.now();
    sendRoom(room);
    reply(callback, { ok: true });
  });

  socket.on('host:reveal-correction', (data = {}, callback) => {
    const found = getRoom(socket, data.code);
    if (found.error) return reply(callback, { ok: false, error: found.error });

    const room = found.room;
    if (!hostOnly(room, socket)) {
      return reply(callback, { ok: false, error: 'Action réservée à l’hôte.' });
    }
    if (room.phase !== 'twist') {
      return reply(callback, { ok: false, error: 'Phase incorrecte.' });
    }

    room.phase = 'correction';
    sendRoom(room);
    reply(callback, { ok: true });
  });

  socket.on('host:show-top3', (data = {}, callback) => {
    const found = getRoom(socket, data.code);
    if (found.error) return reply(callback, { ok: false, error: found.error });

    const room = found.room;
    if (!hostOnly(room, socket)) {
      return reply(callback, { ok: false, error: 'Action réservée à l’hôte.' });
    }
    if (room.phase !== 'correction') {
      return reply(callback, { ok: false, error: 'Phase incorrecte.' });
    }

    room.phase = 'leaderboard';
    sendRoom(room);
    reply(callback, { ok: true });
  });

  socket.on('host:next-mission', (data = {}, callback) => {
    const found = getRoom(socket, data.code);
    if (found.error) return reply(callback, { ok: false, error: found.error });

    const room = found.room;
    if (!hostOnly(room, socket)) {
      return reply(callback, { ok: false, error: 'Action réservée à l’hôte.' });
    }
    if (room.phase === 'waiting' || room.phase === 'finished') {
      return reply(callback, { ok: false, error: 'Aucune mission active à quitter.' });
    }

    if (room.missionIndex === missions.length - 1) {
      room.phase = 'finished';
    } else {
      room.missionIndex += 1;
      resetMission(room);
    }

    sendRoom(room);
    reply(callback, { ok: true });
  });

  socket.on('disconnect', () => {
    const code = socket.data.roomCode;
    if (!code) return;

    const room = rooms.get(code);
    if (!room) return;

    if (socket.data.role === 'host') {
      if (room.hostSocketId === socket.id) room.hostSocketId = null;
    } else if (socket.data.role === 'participant') {
      const player = room.players.get(socket.data.playerId);
      if (player && player.socketId === socket.id) player.socketId = null;
    }

    sendRoom(room);
  });
});

app.use(express.static(distPath));

app.get('/api/network-info', (req, res) => {
  const interfaces = os.networkInterfaces();
  let address = null;

  for (const name of ['en0', 'en1']) {
    const entry = (interfaces[name] || []).find(item =>
      (item.family === 'IPv4' || item.family === 4) && !item.internal
    );
    if (entry) {
      address = entry.address;
      break;
    }
  }

  if (!address) {
    for (const entries of Object.values(interfaces)) {
      const entry = (entries || []).find(item =>
        (item.family === 'IPv4' || item.family === 4) && !item.internal
      );
      if (entry) {
        address = entry.address;
        break;
      }
    }
  }

  res.json({ ip: address });
});

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'EmotionCompassLive',
    rooms: rooms.size,
    missions: missions.length
  });
});

app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`EmotionCompassLive individuel : http://localhost:${PORT}`);
});
