
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { randomInt } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' }
});

const rooms = new Map();
const TEAMS = ['A', 'B', 'C', 'D'];

const INTRO_EMOTIONS = [
  'Joie',
  'Colère',
  'Peur',
  'Tristesse',
  'Surprise',
  'Confiance'
];

function makeCode() {
  let code;
  do {
    code = String(randomInt(100000, 1000000));
  } while (rooms.has(code));

  return code;
}

function activeTeams(room) {
  return TEAMS.filter(team =>
    [...room.players.values()].some(player => player.team === team)
  );
}

function publicRoom(room) {
  return {
    code: room.code,
    started: room.started,
    scenarioIndex: room.scenarioIndex,
    phase: room.phase,
    introStep: room.introStep || 0,
    players: [...room.players.values()],
    progress: room.progress,
    decisions: room.decisions,
    decisionHistory: room.decisionHistory,
    scores: room.scores,
    finalVotes: room.finalVotes,
    emotionVotes: room.emotionVotes,
    activeTeams: activeTeams(room)
  };
}

function updateRoom(room) {
  io.to(room.code).emit('room:update', publicRoom(room));
}

function isHost(room, socket) {
  return room && room.hostId === socket.id;
}

function reply(callback, ok, error) {
  callback?.(ok ? { ok: true } : { ok: false, error });
}

function emptyProgress() {
  return Object.fromEntries(
    TEAMS.map(team => [
      team,
      {
        status: 'En attente',
        emotion: '',
        intensity: '',
        activity: ''
      }
    ])
  );
}

function emptyDecisions() {
  return Object.fromEntries(
    TEAMS.map(team => [
      team,
      {
        initial: null,
        final: null
      }
    ])
  );
}

function emptyDecisionHistory() {
  return Object.fromEntries(TEAMS.map(team => [team, []]));
}

io.on('connection', socket => {

  // CRÉATION DE SALLE
  socket.on('room:create', (_, callback) => {
    const code = makeCode();

    const room = {
      code,
      hostId: socket.id,
      started: false,
      scenarioIndex: 0,
      phase: 'waiting',
      introStep: 0,
      players: new Map(),
      progress: emptyProgress(),
      decisions: emptyDecisions(),
      decisionHistory: emptyDecisionHistory(),
      scores: Object.fromEntries(TEAMS.map(team => [team, 0])),
      finalVotes: {},
      emotionVotes: {}
    };

    rooms.set(code, room);
    socket.join(code);

    callback?.({
      ok: true,
      room: publicRoom(room)
    });
  });

  // REJOINDRE UNE SALLE
  socket.on('room:join', ({ code, nickname }, callback) => {
    const room = rooms.get(String(code || '').trim());
    const name = String(nickname || '').trim().slice(0, 22);

    if (!room) {
      return callback?.({
        ok: false,
        error: 'Code de salle invalide.'
      });
    }

    if (!name) {
      return callback?.({
        ok: false,
        error: 'Entre un pseudo.'
      });
    }

    if (room.started) {
      return callback?.({
        ok: false,
        error: 'La partie a déjà commencé.'
      });
    }

    const player = {
      id: socket.id,
      nickname: name,
      team: null
    };

    room.players.set(socket.id, player);
    socket.join(room.code);

    callback?.({
      ok: true,
      player,
      room: publicRoom(room)
    });

    updateRoom(room);
  });

  // CHOISIR UNE ÉQUIPE
  socket.on('team:choose', ({ code, team }, callback) => {
    const room = rooms.get(String(code || ''));
    const player = room?.players.get(socket.id);

    if (!player || !TEAMS.includes(team) || room.started) {
      return reply(callback, false, 'Choix invalide.');
    }

    const alreadyTaken = [...room.players.values()].some(
      other => other.id !== socket.id && other.team === team
    );

    if (alreadyTaken) {
      return reply(callback, false, 'Cette équipe est déjà réservée.');
    }

    player.team = team;

    reply(callback, true);
    updateRoom(room);
  });

  // LANCER L'INTRODUCTION ET LE MANDALA
  socket.on('game:start', ({ code }, callback) => {
    const room = rooms.get(String(code || ''));

    if (!isHost(room, socket)) {
      return reply(callback, false, 'Action non autorisée.');
    }

    if (!activeTeams(room).length) {
      return reply(
        callback,
        false,
        'Au moins un participant doit rejoindre une équipe.'
      );
    }

    room.started = true;
    room.phase = 'initial';
    room.introStep = 0;
    room.emotionVotes = {};

    updateRoom(room);
    reply(callback, true);
  });


  // PILOTAGE DES 4 SEQUENCES CINEMATIQUES
  socket.on('intro:next', ({ code }, callback) => {
    const room = rooms.get(String(code || ''));

    if (!isHost(room, socket)) {
      return reply(callback, false, 'Action non autorisée.');
    }

    if (!room.started || room.phase !== 'intro') {
      return reply(callback, false, 'L’introduction n’est pas active.');
    }

    if (room.introStep >= 4) {
      return reply(callback, false, 'L’introduction est déjà terminée.');
    }

    room.introStep += 1;
    updateRoom(room);
    reply(callback, true);
  });

  // VOTE ÉMOTIONNEL POUR LE MANDALA
  socket.on('emotion:vote', ({ code, emotion }, callback) => {
    const room = rooms.get(String(code || ''));
    const player = room?.players.get(socket.id);

    if (!room || !player?.team) {
      return reply(callback, false, 'Tu dois rejoindre une équipe.');
    }

    if (!room.started || room.phase !== 'intro') {
      return reply(callback, false, 'Le vote émotionnel est fermé.');
    }

    if (!INTRO_EMOTIONS.includes(emotion)) {
      return reply(callback, false, 'Émotion invalide.');
    }

    // Un seul vote par participant.
    // Un nouveau choix remplace automatiquement le précédent.
    room.emotionVotes[player.id] = emotion;

    reply(callback, true);
    updateRoom(room);
  });

  // ACTIVITÉ D'UNE ÉQUIPE
  socket.on('team:activity', (
    { code, status, emotion, intensity, activity },
    callback
  ) => {
    const room = rooms.get(String(code || ''));
    const player = room?.players.get(socket.id);

    if (
      !room ||
      !player?.team ||
      !room.started ||
      room.phase === 'finished'
    ) {
      return reply(callback, false, 'Activité indisponible.');
    }

    const progress = room.progress[player.team];

    if (status !== undefined) {
      progress.status = String(status).slice(0, 40);
    }

    if (emotion !== undefined) {
      progress.emotion = String(emotion).slice(0, 80);
    }

    if (intensity !== undefined) {
      progress.intensity = String(intensity).slice(0, 30);
    }

    if (activity !== undefined) {
      progress.activity = String(activity).slice(0, 80);
    }

    progress.updatedBy = player.nickname;
    progress.updatedAt = Date.now();

    for (const record of room.decisionHistory[player.team]) {
      if (record.scenarioIndex === room.scenarioIndex) {
        record.emotion = progress.emotion;
        record.intensity = progress.intensity;
      }
    }

    reply(callback, true);
    updateRoom(room);
  });

  // VALIDER UNE DÉCISION
  socket.on('decision:submit', (
    { code, strategy, action },
    callback
  ) => {
    const room = rooms.get(String(code || ''));
    const player = room?.players.get(socket.id);

    if (
      !room ||
      !player?.team ||
      !room.started ||
      !['initial', 'twist'].includes(room.phase)
    ) {
      return reply(
        callback,
        false,
        'Tu ne peux pas valider une décision maintenant.'
      );
    }

    const key = room.phase === 'initial' ? 'initial' : 'final';

    room.decisions[player.team][key] = {
      strategy: String(strategy || '').slice(0, 100),
      action: String(action || '').slice(0, 250),
      submittedBy: player.nickname,
      updatedAt: Date.now()
    };

    let record = room.decisionHistory[player.team].find(
      item => item.scenarioIndex === room.scenarioIndex
    );

    if (!record) {
      record = {
        scenarioIndex: room.scenarioIndex,
        initial: null,
        final: null,
        emotion: room.progress[player.team].emotion || '',
        intensity: room.progress[player.team].intensity || ''
      };
      room.decisionHistory[player.team].push(record);
    }

    record[key] = { ...room.decisions[player.team][key] };

    room.progress[player.team].status =
      key === 'initial'
        ? 'Décision initiale validée'
        : 'Décision finale validée';

    reply(callback, true);
    updateRoom(room);
  });

  // ATTRIBUER DES POINTS
  socket.on('team:score', ({ code, team, points }, callback) => {
    const room = rooms.get(String(code || ''));

    if (!isHost(room, socket)) {
      return reply(callback, false, 'Action non autorisée.');
    }

    if (!TEAMS.includes(team) || ![1, 2, 3].includes(points)) {
      return reply(callback, false, 'Attribution invalide.');
    }

    room.scores[team] = (room.scores[team] || 0) + points;

    updateRoom(room);
    reply(callback, true);
  });

  // VOTE DU DÉFI FINAL
  socket.on('finale:vote', ({ code, choice }, callback) => {
    const room = rooms.get(String(code || ''));
    const player = room?.players.get(socket.id);

    const choices = [
      'Écouter et comprendre',
      'Dialoguer et coopérer',
      'Garder son calme et analyser',
      'Agir ensemble avec un plan clair'
    ];

    if (!room || !player?.team || room.phase !== 'finale') {
      return reply(
        callback,
        false,
        'Le défi final n’est pas ouvert.'
      );
    }

    if (!choices.includes(choice)) {
      return reply(callback, false, 'Choix invalide.');
    }

    room.finalVotes[player.team] = {
      choice,
      submittedBy: player.nickname,
      updatedAt: Date.now()
    };

    updateRoom(room);
    reply(callback, true);
  });

  // CHANGER DE PHASE
  socket.on('game:phase', ({ code, phase }, callback) => {
    const room = rooms.get(String(code || ''));

    if (!isHost(room, socket)) {
      return reply(callback, false, 'Action non autorisée.');
    }

    // Le présentateur ouvre le scénario 1 après le mandala.
    if (phase === 'initial') {
      if (room.phase !== 'intro') {
        return reply(
          callback,
          false,
          'Le scénario 1 ne peut pas encore commencer.'
        );
      }

      room.phase = 'initial';

      updateRoom(room);
      return reply(callback, true);
    }

    if (!['twist', 'finale', 'finished'].includes(phase)) {
      return reply(callback, false, 'Phase invalide.');
    }

    if (
      phase === 'finale' &&
      (room.phase !== 'twist' || room.scenarioIndex !== 14)
    ) {
      return reply(
        callback,
        false,
        'La finale est disponible après le scénario 15.'
      );
    }

    if (phase === 'finished' && room.phase !== 'finale') {
      return reply(
        callback,
        false,
        'Termine d’abord le défi final.'
      );
    }

    room.phase = phase;

    updateRoom(room);
    reply(callback, true);
  });

  // PASSER AU SCÉNARIO SUIVANT
  socket.on('game:scenario', ({ code, index }, callback) => {
    const room = rooms.get(String(code || ''));

    if (!isHost(room, socket)) {
      return reply(callback, false, 'Action non autorisée.');
    }

    if (!Number.isInteger(index) || index < 0 || index > 14) {
      return reply(callback, false, 'Scénario invalide.');
    }

    if (room.phase !== 'twist') {
      return reply(
        callback,
        false,
        'Le rebondissement doit être affiché avant de continuer.'
      );
    }

    if (index !== room.scenarioIndex + 1) {
      return reply(
        callback,
        false,
        'Les scénarios doivent être joués dans l’ordre.'
      );
    }

    room.scenarioIndex = index;
    room.phase = 'initial';
    room.decisions = emptyDecisions();
    room.progress = emptyProgress();

    updateRoom(room);
    reply(callback, true);
  });

  // DÉCONNEXION
  socket.on('disconnect', () => {
    for (const room of rooms.values()) {
      if (room.hostId === socket.id) {
        io.to(room.code).emit('room:closed');
        rooms.delete(room.code);
      } else if (room.players.delete(socket.id)) {
        // Retirer aussi son vote si le participant se déconnecte.
        delete room.emotionVotes[socket.id];
        updateRoom(room);
      }
    }
  });
});

app.use(express.static(resolve(__dirname, 'dist')));
app.use('/videos', express.static(resolve(__dirname, 'public/videos')));

// VÉRIFICATION DU SERVEUR
app.get('/api/health', (_, res) => {
  res.json({
    status: 'ok',
    rooms: rooms.size
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`EmotionCompass server running on port ${PORT}`);
});

