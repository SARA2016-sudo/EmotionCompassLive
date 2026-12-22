import { io } from 'socket.io-client';
import QRCode from 'qrcode';
import './style.css';

const socket = io();
const app = document.querySelector('#app');
const teams = ['A', 'B', 'C', 'D'];
const strategies = ['Écouter et comprendre', 'Agir immédiatement', 'Dialoguer et coopérer', 'Prendre du recul'];
const scenarios = [
 ['Le client en colère','GESTION DES ÉMOTIONS','Un client important est furieux. Le logiciel livré ne fonctionne pas correctement et il menace de mettre fin au contrat.','Comment votre équipe doit-elle réagir ?','Le client vous informe qu’un nouveau dysfonctionnement vient d’apparaître. Il perd patience.','Empathie, écoute active et maîtrise de soi.'],
 ['La panne critique','GESTION DU STRESS','Une panne bloque le système quelques minutes avant une démonstration importante devant un client.','Comment votre équipe organise-t-elle sa réaction ?','Deux développeurs deviennent indisponibles et le client est déjà arrivé.','Coopération, répartition des tâches et communication claire.'],
 ['Le conflit avec le manager','COMMUNICATION','Votre manager critique votre travail devant toute l’équipe. Vous estimez que ses remarques sont injustes.','Comment réagissez-vous face à cette situation ?','Votre manager vous demande de vous expliquer immédiatement devant vos collègues.','Communication assertive, respect et régulation émotionnelle.'],
 ['La course contre la montre','GESTION DU TEMPS','Votre équipe doit terminer un projet urgent. Plusieurs tâches importantes restent à réaliser et le délai est très court.','Comment allez-vous vous organiser ?','Une nouvelle tâche urgente vient d’être ajoutée par le client.','Priorisation, négociation des délais et coordination.'],
 ['L’idée rejetée','CONFIANCE ET ÉCOUTE','Vous proposez une idée innovante pendant une réunion, mais vos collègues la rejettent sans vraiment l’écouter.','Comment défendez-vous votre proposition ?','Un collègue présente une idée presque identique et reçoit des félicitations.','Confiance, argumentation et écoute active.'],
 ['L’échec devant tout le monde','RÉSILIENCE','Pendant une présentation, votre démonstration échoue devant le professeur, vos collègues et les invités.','Comment gérez-vous cet échec ?','On vous demande de refaire la démonstration immédiatement.','Résilience, responsabilité et gestion du stress.'],
 ['Le collègue qui ne participe pas','COHÉSION D’ÉQUIPE','Un membre de votre équipe ne réalise pas les tâches qui lui sont confiées et les autres commencent à s’énerver.','Comment rétablissez-vous une collaboration efficace ?','Vous découvrez que ce collègue traverse une difficulté personnelle dont il n’a pas parlé.','Empathie, écoute et responsabilisation.'],
 ['Une mauvaise nouvelle à annoncer','COMMUNICATION','Vous devez annoncer à un client que la livraison promise ne pourra pas être respectée.','Comment annoncez-vous cette nouvelle ?','Le client affirme que ce retard met son activité en danger.','Transparence, empathie et recherche de solutions.'],
 ['Le désaccord dans l’équipe','GESTION DES CONFLITS','Deux membres de votre équipe défendent des solutions opposées et la réunion n’avance plus.','Comment aidez-vous l’équipe à décider ?','Le désaccord devient personnel et chacun refuse de céder.','Médiation, écoute et décision collective.'],
 ['Le client qui refuse la solution','NÉGOCIATION','Vous proposez une solution à un client mécontent, mais il la refuse catégoriquement.','Comment poursuivez-vous la discussion ?','Le client exige une solution immédiate que votre équipe ne peut pas garantir.','Négociation, limites réalistes et empathie.'],
 ['Une erreur professionnelle','RESPONSABILITÉ','Vous découvrez qu’une erreur de votre part a provoqué un problème dans le projet.','Comment réagissez-vous et que faites-vous ?','Votre erreur a déjà eu des conséquences pour un autre membre de l’équipe.','Responsabilité, honnêteté et réparation.'],
 ['La pression du responsable','MAÎTRISE DE SOI','Votre responsable vous demande un résultat irréaliste et insiste malgré vos explications.','Comment exprimez-vous votre position ?','Il vous accuse de manquer d’engagement devant l’équipe.','Assertivité, maîtrise de soi et argumentation.'],
 ['Une décision injuste','ÉTHIQUE ET ASSERTIVITÉ','Une décision prise par votre supérieur pénalise injustement un membre de votre équipe.','Comment intervenez-vous ?','Votre supérieur vous demande de ne pas contester publiquement sa décision.','Éthique, courage et communication respectueuse.'],
 ['Une équipe démotivée','LEADERSHIP','Après plusieurs difficultés, votre équipe perd confiance et n’a plus envie de s’investir.','Comment remobilisez-vous le groupe ?','Un membre annonce qu’il souhaite abandonner le projet.','Leadership, reconnaissance et motivation.'],
 ['La crise finale','INTELLIGENCE ÉMOTIONNELLE','Une crise réunit plusieurs difficultés : client mécontent, délai dépassé et tensions entre collègues. Votre équipe doit agir ensemble.','Quelle réponse collective proposez-vous ?','Une nouvelle information remet en cause votre première décision.','Mobiliser toutes les compétences émotionnelles et relationnelles.']
].map(([title,category,description,question,twist,explanation])=>({title,category,description,question,twist,explanation}));

let roomCode = null, currentPlayer = null, selectedTeam = null, currentRoom = null, lastPlayerView = '';
let roomQr = ''; 
let currentStrategy = strategies[0], playerMode = false, showAnswers = false;
const emotionOptions = ['Frustration','Stress','Colère','Inquiétude','Déception','Peur','Tristesse','Motivation','Confiance','Empathie'];
const actionOptions = ['Écouter sans interrompre et reformuler le problème','Garder son calme et analyser la situation avant d’agir','Dialoguer avec respect et chercher une solution commune','Proposer un plan d’action clair et répartir les responsabilités'];

const introEmotions = [
  { name: 'Joie', icon: '☀', color: '#F5C75E' },
  { name: 'Colère', icon: '🔥', color: '#E87968' },
  { name: 'Peur', icon: '◉', color: '#78A9C8' },
  { name: 'Tristesse', icon: '☂', color: '#7399BD' },
  { name: 'Surprise', icon: '✦', color: '#E6A0D1' },
  { name: 'Confiance', icon: '✧', color: '#82C9A9' }
];

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function notify(message) { const n=document.querySelector('#notice'); if(n)n.textContent=message; }
function shell(content) { app.innerHTML=`<header class="topbar"><a class="brand" href="/"><span class="brand-mark">E</span><span>EMOTION<span class="muted">COMPASS</span><small>LIVE EXPERIENCE</small></span></a><span class="live-indicator"><i></i> LIVE EXPERIENCE</span></header><main>${content}</main><footer>EMOTIONCOMPASS LIVE <span>·</span> LEAD WITH EMOTIONAL INTELLIGENCE</footer>`; }

function renderOpening() {
  playerMode = false;

  shell(`
    <section class="film-opening film-real">
      <div class="film-video-stage">
        <video
          id="emotion-film"
          class="emotion-film-video"
          autoplay
          muted
          playsinline
          preload="auto"
        >
          <source src="/videos/emotioncompass-film-new-sound.mp4" type="video/mp4">
        </video>

        <div class="film-video-vignette"></div>

        <div class="film-video-caption">
          <p>EMOTIONCOMPASS ORIGINAL EXPERIENCE</p>
          <h1>Tout commence<br><em>à l'intérieur.</em></h1>
          <span>Un voyage au cœur des émotions humaines.</span>
        </div>
      </div>

      <div class="film-video-controls">
        <span id="film-status">PRÉPAREZ-VOUS À VOYAGER À L'INTÉRIEUR DE VOUS.</span>
        <div class="film-video-actions">
          <button class="secondary-btn" id="film-sound">Activer le son</button>
          <button class="primary-btn" id="film-enter">Passer le film →</button>
        </div>
      </div>
    </section>
  `);

  const video = document.querySelector('#emotion-film');
  const soundButton = document.querySelector('#film-sound');
  const status = document.querySelector('#film-status');
  let finished = false;

  function enterMirror() {
    if (finished) return;
    finished = true;
    video.pause();
    renderMirrorOpening();
  }

  document.querySelector('#film-enter').onclick = enterMirror;

  soundButton.onclick = () => {
    video.muted = !video.muted;
    soundButton.textContent = video.muted ? 'Activer le son' : 'Couper le son';
  };

  video.addEventListener('ended', enterMirror);

  video.addEventListener('error', () => {
    status.textContent =
      'VIDÉO NON DISPONIBLE — ajoutez emotioncompass-film.mp4 dans public/videos/.';
  });

  video.addEventListener('playing', () => {
    status.textContent = 'UN VOYAGE AU CŒUR DES ÉMOTIONS HUMAINES';
  });

  video.play().catch(() => {
    status.textContent = 'Appuyez sur lecture pour commencer le film.';
  });
}

function renderMirrorOpening() {
  let phase = 0;
  let rupture = false;
  let audioEnabled = false;
  let audioContext = null;

  const petals = introEmotions.map((e, i) => `
    <ellipse class="mirror-petal petal-${i}"
      cx="150" cy="150" rx="27" ry="88"
      transform="rotate(${i * 60} 150 150)"
      fill="${e.color}" fill-opacity=".66"
      stroke="${e.color}" stroke-width="2"/>
  `).join('');


  const particles = Array.from({ length: 42 }, (_, i) => {
    const angle = i * 2.39996;
    const radius = 112 + (i % 6) * 5;
    const x = 150 + Math.cos(angle) * radius;
    const y = 150 + Math.sin(angle) * radius;
    const emotion = introEmotions[i % introEmotions.length];
    return `<circle class="mirror-particle particle-${i % 6}"
      cx="${x.toFixed(2)}" cy="${y.toFixed(2)}"
      r="${(1.2 + (i % 3) * 0.55).toFixed(2)}"
      fill="${emotion.color}" />`;
  }).join('');

  let masterGain = null;
  let ambienceNodes = [];

  function startAmbience() {
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();

      if (audioContext.state === 'suspended') audioContext.resume();

      if (masterGain) {
        masterGain.gain.cancelScheduledValues(audioContext.currentTime);
        masterGain.gain.setTargetAtTime(0.28, audioContext.currentTime, 0.8);
        return;
      }

      masterGain = audioContext.createGain();
      masterGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
      masterGain.gain.setTargetAtTime(0.28, audioContext.currentTime, 2.5);
      masterGain.connect(audioContext.destination);

      const filter = audioContext.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      filter.Q.value = 0.7;
      filter.connect(masterGain);

      const layers = [
        { frequency: 55, type: 'sine', volume: 0.18 },
        { frequency: 82.41, type: 'sine', volume: 0.12 },
        { frequency: 110, type: 'triangle', volume: 0.045 },
        { frequency: 164.81, type: 'sine', volume: 0.025 },
        { frequency: 220, type: 'sine', volume: 0.008 }
      ];

      layers.forEach(layer => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = layer.type;
        oscillator.frequency.value = layer.frequency;
        gain.gain.value = layer.volume;

        oscillator.connect(gain);
        gain.connect(filter);
        oscillator.start();

        ambienceNodes.push(oscillator);
      });

    } catch (error) {
      console.warn('Ambiance sonore indisponible', error);
    }
  }

  function stopAmbience() {
    if (!audioContext || !masterGain) return;

    masterGain.gain.cancelScheduledValues(audioContext.currentTime);
    masterGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.2);

    setTimeout(() => {
      if (!audioEnabled && audioContext?.state === 'running') {
        audioContext.suspend();
      }
    }, 1100);
  }

  function sound(frequency = 220) {
    if (!audioEnabled || !audioContext) return;

    try {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.type = frequency < 150 ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

      gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.055, audioContext.currentTime + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 1.5);

      oscillator.connect(gain);
      gain.connect(audioContext.destination);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + 1.6);
    } catch (error) {
      console.warn('Effet sonore indisponible', error);
    }
  }

  function draw() {
    const scene = phase === 0 ? `
      <div class="mirror-universe">
        <p class="eyebrow">EMOTIONCOMPASS LIVE · EXPÉRIENCE IMMERSIVE</p>
        <p class="mirror-overline">UNE QUESTION AVANT TOUTES LES AUTRES</p>
        <h1>Qui contrôle<br><em>qui vous êtes ?</em></h1>
        <p class="cinematic-copy">Vous pensez maîtriser vos réactions.<br>Mais connaissez-vous vraiment ce qui les déclenche ?</p>
        <div class="mirror-mandala ${rupture ? 'is-broken' : ''}">
          <div class="mirror-aura"></div>
          <svg viewBox="0 0 300 300" role="img" aria-label="Mandala des six émotions">
            <circle class="mirror-orbit" cx="150" cy="150" r="137"/>
            <circle class="mirror-orbit orbit-inner" cx="150" cy="150" r="105"/>
            ${petals}
            <g class="mirror-particles">${particles}</g>
            <circle class="mirror-core-halo" cx="150" cy="150" r="43"/>
            <circle class="mirror-core-ring" cx="150" cy="150" r="35"/>
            <circle cx="150" cy="150" r="29" fill="#101d20" stroke="#edf1eb" stroke-width="1.2"/>
            <text x="150" y="147" text-anchor="middle" fill="#edf1eb" font-size="10">EMOTION</text>
            <text x="150" y="162" text-anchor="middle" fill="#9bc9bd" font-size="10">COMPASS</text>
          </svg>
        </div>
        <div class="mirror-legend">
          ${introEmotions.map(e => `<span><i style="--emotion-color:${e.color}"></i>${e.name}</span>`).join('')}
        </div>
        <p class="mirror-instruction">${rupture ? 'Une émotion peut tout bouleverser.' : 'Observez. Ne cherchez pas encore de réponse.'}</p>
      </div>
    ` : phase === 1 ? `
      <div class="mirror-universe mirror-disruption">
        <p class="eyebrow">02 · LA RUPTURE</p>
        <h1>Une émotion.<br><em>Et tout bascule.</em></h1>
        <div class="mirror-mandala is-broken">
          <div class="mirror-aura"></div>
          <div class="mirror-flash"></div>
          <div class="mirror-shockwave"></div>
          <svg viewBox="0 0 300 300" role="img" aria-label="Mandala émotionnel transformé">
            <circle class="mirror-orbit" cx="150" cy="150" r="137"/>
            ${petals}
            <g class="mirror-particles">${particles}</g>
            <circle class="mirror-core-halo" cx="150" cy="150" r="43"/>
            <circle class="mirror-core-ring" cx="150" cy="150" r="35"/>
            <circle cx="150" cy="150" r="29" fill="#101d20" stroke="#edf1eb" stroke-width="1.2"/>
            <text x="150" y="154" text-anchor="middle" fill="#edf1eb" font-size="11">RESSENTIR</text>
          </svg>
        </div>
        <p class="cinematic-copy">La colère peut masquer la peur.<br>Le silence peut cacher une blessure.<br>Une réaction n'est jamais toute l'histoire.</p>
        <p class="mirror-instruction">Regardez le mandala. Puis regardez-vous.</p>
      </div>
    ` : `
      <div class="mirror-universe mirror-challenge">
        <p class="eyebrow">03 · LE MIROIR INVISIBLE</p>
        <p class="mirror-overline">IMAGINEZ. RESSENTEZ. OBSERVEZ.</p>
        <h1>Face à la colère,<br><em>qui prenez-vous le risque de devenir ?</em></h1>
        <div class="mirror-question">
          <span>LA SITUATION</span>
          <p>Un client vous humilie devant vos collègues. Vous sentez la colère monter. Tout le monde attend votre réaction.</p>
          <strong>Votre première réaction vous protégera-t-elle… ou aggravera-t-elle la situation ?</strong>
        </div>
        <p class="cinematic-copy">Ne répondez pas à voix haute.<br>Gardez votre réponse en vous.</p>
        <p class="mirror-instruction">La maîtrise de soi commence par la conscience de soi.</p>
      </div>
    `;

    shell(`
      <section class="cinematic-intro opening-screen mirror-opening" data-phase="${phase}">
        <div class="cinematic-topline">
          <span>EMOTIONCOMPASS · LE MIROIR INVISIBLE</span>
          <span>0${phase + 1} / 03</span>
        </div>
        <div class="cinematic-scene opening-scene">${scene}</div>
        <div class="mirror-controls">
          <div class="mirror-progress">
            <span class="${phase >= 0 ? 'active' : ''}"></span>
            <span class="${phase >= 1 ? 'active' : ''}"></span>
            <span class="${phase >= 2 ? 'active' : ''}"></span>
          </div>
          <button class="secondary-btn" id="mirror-sound">${audioEnabled ? '♫ Couper l’expérience sonore' : '♫ Activer l’expérience sonore'}</button>
          <button class="primary-btn" id="mirror-next">
            ${phase === 0 ? 'Déclencher la rupture →' : phase === 1 ? 'Entrer dans le miroir →' : 'Préparer la salle →'}
          </button>
          <p class="cinematic-hint">
            ${phase === 0 ? 'Le professeur contrôle le déroulement de l’expérience.' : phase === 1 ? 'Prenez quelques secondes pour observer.' : 'Aucune réponse ne sera demandée à voix haute.'}
          </p>
        </div>
      </section>
    `);

    document.querySelector('#mirror-sound').onclick = () => {
      audioEnabled = !audioEnabled;

      if (audioEnabled) {
        startAmbience();
        sound(330);
      } else {
        stopAmbience();
      }

      draw();
    };

    document.querySelector('#mirror-next').onclick = () => {
      if (phase === 0) {
        rupture = true;
        phase = 1;
        sound(110);
        draw();
      } else if (phase === 1) {
        phase = 2;
        sound(440);
        draw();
      } else {
        if (audioContext) audioContext.close().catch(() => {});
        createRoom();
      }
    };
  }

  playerMode = false;
  draw();
}
function renderHome(){ playerMode=false; shell(`<section class="hero"><p class="eyebrow">AN INTERACTIVE TEAM EXPERIENCE</p><h1>Comprendre les émotions.<br><em>Agir ensemble.</em></h1><p class="intro">Une expérience immersive où chaque décision compte. Faites face à 15 situations professionnelles, échangez et choisissez votre stratégie en équipe.</p><div class="home-actions"><button class="primary-btn" id="create-room">Créer une expérience <span>↗</span></button><button class="secondary-btn" id="join-link">Rejoindre une salle</button></div><p class="micro">15 SCÉNARIOS OBLIGATOIRES · 4 ÉQUIPES · TEMPS RÉEL</p></section><section class="join-panel hidden" id="join-panel"><p class="eyebrow">PARTICIPANT</p><h2>Rejoindre une expérience</h2><input id="join-code" placeholder="CODE DE LA SALLE" maxlength="6"><input id="nickname" placeholder="Votre prénom ou pseudo" maxlength="22"><button class="primary-btn full" id="join-room">Rejoindre la salle →</button></section><p class="notice" id="notice"></p>`);
 document.querySelector('#create-room').onclick=createRoom; document.querySelector('#join-link').onclick=()=>document.querySelector('#join-panel').classList.toggle('hidden'); document.querySelector('#join-room').onclick=joinRoom;
 const code=new URLSearchParams(location.search).get('join'); if(code){document.querySelector('#join-panel').classList.remove('hidden');document.querySelector('#join-code').value=code;}}
async function createRoom(){notify('Création de la salle...');socket.emit('room:create',{},async r=>{if(!r?.ok)return notify('Impossible de créer la salle.');roomCode=r.room.code;currentRoom=r.room;await renderHost();});}
async function renderHost(){playerMode=false;const url=`http://192.168.11.114:3001/?join=${roomCode}`;let qr='';try{qr=await QRCode.toDataURL(url,{width:220,margin:1,color:{dark:'#122426',light:'#ffffff'}});}catch{}roomQr=qr;shell(`<section class="dashboard"><div class="section-heading"><div><p class="eyebrow">ESPACE ANIMATEUR</p><h1>Votre expérience est prête.</h1></div><span class="status-pill"><i></i> Salle active</span></div><div class="host-grid"><article class="panel room-panel"><p class="eyebrow">CODE DE LA SALLE</p><div class="room-code">${roomCode}</div><p class="muted-text">Partagez ce code avec les participants.</p><div class="qr-area">${qr?`<img src="${qr}" alt="QR code">`:''}</div><p class="micro">SCANNER POUR REJOINDRE</p><p class="share-url">${url}</p></article><article class="panel participants-panel"><div class="panel-title"><div><p class="eyebrow">PARTICIPATION EN DIRECT</p><h2><span id="player-count">0</span> participant(s)</h2></div><span class="pulse-dot"></span></div><div class="team-list">${teams.map(t=>`<div class="team-row"><span class="team-letter">${t}</span><span>Équipe ${t}</span><strong id="team-${t}">0</strong></div>`).join('')}</div><div id="player-list" class="player-list"></div><button class="primary-btn full" id="start-game">Lancer les 15 scénarios →</button><p class="notice" id="notice">La partie peut commencer dès qu'un participant a rejoint une équipe.</p></article></div></section>`);document.querySelector('#start-game').onclick=()=>socket.emit('game:start',{code:roomCode},r=>{if(!r?.ok)notify(r.error);});updateHost(currentRoom);}
function teamCard(room,t){const members=room.players.filter(p=>p.team===t);const p=room.progress?.[t]||{};const d=room.decisions?.[t]||{};const decision=room.phase==='twist'?d.final:d.initial;const submitted=room.phase==='twist'?!!d.final:!!d.initial;return `<article class="panel" style="padding:16px"><div class="panel-title"><h3>Équipe ${t}</h3><span class="status-pill">${members.length} membre(s)</span></div><p><strong>${esc(p.status||'En attente')}</strong></p><p class="muted-text">${esc(p.activity||'Aucune activité signalée')}</p>${p.emotion?`<p>Émotion : ${esc(p.emotion)} ${p.intensity?`· Intensité : ${esc(p.intensity)}`:''}</p>`:''}${showAnswers?(decision?`<div class="question-box"><b>Stratégie :</b> ${esc(decision.strategy)}<p><b>Action choisie :</b> ${esc(decision.action)}</p></div>`:`<p class="muted-text">${submitted?'Réponse reçue':'Réponse en préparation'}</p>`):'<p class="muted-text">Réponse masquée par le présentateur.</p>'}<div class="player-list">${members.map(m=>`<div class="player-row"><span>${esc(m.nickname)}</span><span>Connecté</span></div>`).join('')}</div><div class="score-control"><b>Score : ${room.scores?.[t]||0} pts</b><div><button data-score-team="${t}" data-points="1">+1</button><button data-score-team="${t}" data-points="2">+2</button><button data-score-team="${t}" data-points="3">+3</button></div></div></article>`;}
function updateHost(room){currentRoom=room;const count=document.querySelector('#player-count');if(count)count.textContent=room.players.length;teams.forEach(t=>{const e=document.querySelector(`#team-${t}`);if(e)e.textContent=room.players.filter(p=>p.team===t).length;});const list=document.querySelector('#player-list');if(list)list.innerHTML=room.players.map(p=>`<div class="player-row"><span>${esc(p.nickname)}</span><span>${p.team?`Équipe ${p.team}`:'À répartir'}</span></div>`).join('')||'<p class="muted-text">En attente des participants...</p>';}


function renderIntroHost() {
  const step = Math.min(4, Math.max(1, Number(currentRoom?.introStep || 1)));

  const petals = introEmotions.map((e, i) => `
    <ellipse cx="150" cy="150" rx="27" ry="91"
      transform="rotate(${i * 60} 150 150)"
      fill="${e.color}" fill-opacity=".48"
      stroke="${e.color}" stroke-width="1.5"/>
  `).join('');

  const scenes = {
    1: `
      <div class="cinematic-awakening">
        <div class="awakening-orbit orbit-one"></div>
        <div class="awakening-orbit orbit-two"></div>
        <div class="awakening-heart">♥</div>
        <p class="eyebrow">01 — THE AWAKENING</p>
        <h1>YOUR EMOTIONS<br><em>ARE YOUR POWER.</em></h1>
        <p class="cinematic-copy">Avant chaque décision, il y a une émotion.<br>Avant chaque action, il y a un choix.</p>
      </div>`,

    2: `
      <div class="cinematic-universe">
        <p class="eyebrow">02 — THE EMOTIONAL UNIVERSE</p>
        <h1>Un univers.<br><em>Six émotions.</em></h1>
        <div class="intro-mandala-wrap">
          <svg class="intro-mandala" viewBox="0 0 300 300">
            <circle cx="150" cy="150" r="135" fill="none"
              stroke="#78918a" stroke-dasharray="3 8"/>
            ${petals}
            <circle cx="150" cy="150" r="34" fill="#142526"
              stroke="#e8eee7" stroke-width="1.5"/>
            <text x="150" y="147" text-anchor="middle"
              fill="#edf1eb" font-size="10">EMOTION</text>
            <text x="150" y="162" text-anchor="middle"
              fill="#9bc9bd" font-size="10">COMPASS</text>
          </svg>
        </div>
        <div class="intro-emotion-legend">
          ${introEmotions.map(e => `<span><i style="--emotion-color:${e.color}"></i>${e.name}</span>`).join('')}
        </div>
        <p class="cinematic-copy">Les émotions ne sont ni bonnes ni mauvaises.<br>Elles nous informent et influencent nos décisions.</p>
      </div>`,

    3: `
      <div class="cinematic-challenge">
        <p class="eyebrow">03 — THE PSYCHOLOGICAL CHALLENGE</p>
        <h1>Et si tout<br><em>se jouait en une seconde ?</em></h1>
        <div class="challenge-card">
          <span>IMAGINEZ CETTE SITUATION</span>
          <p>Un client vous parle avec colère devant toute votre équipe. Vous sentez la tension monter.</p>
          <strong>Votre première réaction serait-elle toujours la meilleure décision ?</strong>
        </div>
        <p class="cinematic-copy">Ne répondez pas à voix haute. Gardez votre réponse en tête.<br>Vous allez bientôt devoir agir ensemble.</p>
      </div>`,

    4: `
      <div class="cinematic-entry">
        <p class="eyebrow">04 — ENTER THE EXPERIENCE</p>
        <h1>Votre expérience<br><em>commence maintenant.</em></h1>
        <p class="cinematic-copy">15 situations. 4 équipes. Des décisions qui comptent.</p>
        <div class="intro-join-panel">
          <div class="intro-qr">
            ${roomQr ? `<img src="${roomQr}" alt="QR code">` : `<strong>${esc(roomCode)}</strong>`}
          </div>
          <div>
            <span class="eyebrow">REJOIGNEZ LA SALLE</span>
            <strong class="intro-room-code">${esc(roomCode)}</strong>
            <p>Scannez le QR code ou saisissez le code de la salle sur votre téléphone.</p>
            <span class="intro-participant-count">${currentRoom?.players?.length || 0} participant(s) connecté(s)</span>
          </div>
        </div>
      </div>`
  };

  shell(`
    <section class="cinematic-intro" data-step="${step}">
      <div class="cinematic-topline">
        <span>EMOTIONCOMPASS LIVE</span>
        <span>CHAPITRE 0${step} / 04</span>
      </div>
      <div class="cinematic-scene">${scenes[step]}</div>
      <div class="cinematic-footer">
        <div class="intro-progress">
          ${[1,2,3,4].map(n => `<span class="${n <= step ? 'active' : ''}"></span>`).join('')}
        </div>
        <button class="primary-btn" id="intro-next">
          ${step < 4 ? 'Continuer →' : 'Lancer les 15 scénarios →'}
        </button>
        <p class="cinematic-hint">
          ${step < 4 ? 'L’animateur contrôle le rythme de l’expérience.' : 'Vérifiez que les équipes ont rejoint la salle.'}
        </p>
      </div>
    </section>
  `);

  document.querySelector('#intro-next').onclick = () => {
    if (step < 4) {
      socket.emit('intro:next', { code: roomCode }, r => {
        if (!r?.ok) notify(r?.error || 'Impossible de continuer.');
      });
    } else {
      socket.emit('game:phase', { code: roomCode, phase: 'initial' }, r => {
        if (!r?.ok) notify(r?.error || 'Impossible de lancer les scénarios.');
      });
    }
  };
}

function renderHostGame(){if(currentRoom.phase==='intro'){renderIntroHost();return;}if(currentRoom.phase==='finale'||currentRoom.phase==='finished'){renderFinaleHost();return;}const i=currentRoom.scenarioIndex,s=scenarios[i],active=currentRoom.activeTeams||[],dec=currentRoom.decisions||{};const initialDone=active.filter(t=>dec[t]?.initial).length,finalDone=active.filter(t=>dec[t]?.final).length;const phase=currentRoom.phase;shell(`<section class="dashboard"><div class="section-heading"><div><p class="eyebrow">EXPÉRIENCE EN COURS · SCÉNARIO ${String(i+1).padStart(2,'0')} / 15</p><h1>${s.title}</h1></div><span class="status-pill"><i></i> ${phase==='initial'?'Décision initiale':phase==='twist'?'Rebondissement':'Terminé'}</span></div><article class="scenario-card"><p class="eyebrow">${s.category}</p><h2>${s.description}</h2><div class="question-box"><span>VOTRE MISSION</span><p>${s.question}</p></div>${phase==='twist'?`<div class="twist-box revealed"><span>LE REBONDISSEMENT</span><p>${s.twist}</p><p><b>Compétence :</b> ${s.explanation}</p></div>`:''}</article><div class="panel" style="margin:18px 0"><div class="panel-title"><div><p class="eyebrow">SUIVI EN TEMPS RÉEL</p><h2>Activité des équipes</h2></div><span class="status-pill">${active.length} équipe(s) participante(s)</span></div><p>Réponses initiales : ${initialDone}/${active.length} · Réponses finales : ${finalDone}/${active.length}</p><div class="host-bottom" style="grid-template-columns:repeat(2,minmax(0,1fr))">${teams.map(t=>teamCard(currentRoom,t)).join('')}</div></div><div class="panel host-controls"><p class="eyebrow">CONTRÔLE DE L'EXPÉRIENCE</p><button class="secondary-btn full" id="toggle-answers">${showAnswers?'Masquer les réponses':'Afficher les réponses des équipes'}</button>${phase==='initial'?`<button class="primary-btn full" id="reveal-twist">Révéler le rebondissement →</button>`:phase==='twist'?`<button class="primary-btn full" id="next-scenario">${i===14?'Terminer l’expérience':'Passer au scénario suivant'} →</button>`:`<h2>Expérience terminée</h2><p>Les 15 scénarios obligatoires ont été joués.</p>`}<p class="notice" id="notice">Tu contrôles librement l'affichage des réponses et le passage au scénario suivant. Les compteurs indiquent simplement la progression.</p></div></section>`);
 document.querySelector('#toggle-answers')?.addEventListener('click',()=>{showAnswers=!showAnswers;renderHostGame();});document.querySelectorAll('[data-score-team]').forEach(b=>b.onclick=()=>socket.emit('team:score',{code:roomCode,team:b.dataset.scoreTeam,points:Number(b.dataset.points)},r=>{if(!r?.ok)notify(r.error);}));document.querySelector('#reveal-twist')?.addEventListener('click',()=>socket.emit('game:phase',{code:roomCode,phase:'twist'},r=>{if(!r?.ok)notify(r.error);}));document.querySelector('#next-scenario')?.addEventListener('click',()=>{if(i===14){socket.emit('game:phase',{code:roomCode,phase:'finale'},r=>{if(!r?.ok)notify(r.error);});}else socket.emit('game:scenario',{code:roomCode,index:i+1},r=>{if(!r?.ok)notify(r.error);});});}


function renderTeamMandala(team) {
  const history = currentRoom.decisionHistory?.[team] || [];

  const emotionColors = {
    'Frustration': '#E87968',
    'Stress': '#D99B55',
    'Colère': '#D95D59',
    'Inquiétude': '#A58BC7',
    'Déception': '#7896B5',
    'Peur': '#78A9C8',
    'Tristesse': '#7399BD',
    'Motivation': '#F5C75E',
    'Confiance': '#82C9A9',
    'Empathie': '#65B9AE'
  };

  const strategyColors = ['#82C9A9', '#E6A0D1', '#F5C75E', '#78A9C8'];
  const shapes = [
    'M200 190 C180 165 174 125 200 78 C226 125 220 165 200 190Z',
    'M200 190 C170 163 160 130 200 88 C240 130 230 163 200 190Z',
    'M200 190 C185 160 185 115 200 68 C215 115 215 160 200 190Z',
    'M200 190 C165 165 170 135 200 98 C230 135 235 165 200 190Z'
  ];

  const intensityReach = {
    'Faible': 0.78,
    'Moyenne': 0.90,
    'Forte': 1,
    'Très forte': 1.10
  };

  let petals = '';
  let completed = 0;
  const strategyCounts = [0, 0, 0, 0];

  for (let i = 0; i < 15; i++) {
    const record = history.find(item => item.scenarioIndex === i);
    const decision = record?.final || record?.initial;
    const strategyIndex = strategies.indexOf(decision?.strategy);
    const color = emotionColors[record?.emotion] || '#87958F';
    const stroke = strategyColors[strategyIndex >= 0 ? strategyIndex : 3];
    const scale = intensityReach[record?.intensity] || 0.82;

    if (decision) {
      completed++;
      if (strategyIndex >= 0) strategyCounts[strategyIndex]++;
    }

    const path = shapes[strategyIndex >= 0 ? strategyIndex : 3];

    petals += `
      <g transform="rotate(${i * 24} 200 200)">
        <path d="${path}"
          transform="translate(200 200) scale(${scale}) translate(-200 -200)"
          fill="${color}"
          fill-opacity="${decision ? 0.78 : 0.12}"
          stroke="${stroke}"
          stroke-width="${decision ? 2 : 1}"
          stroke-opacity="${decision ? 0.95 : 0.25}"/>
        <circle cx="200" cy="91" r="2.5" fill="${stroke}"/>
      </g>`;
  }

  const strategySummary = strategies.map((name, i) => `
    <span><i style="--mandala-color:${strategyColors[i]}"></i>
    ${name} · ${strategyCounts[i]}</span>
  `).join('');

  return `
    <article class="mandala-card">
      <p class="eyebrow">SIGNATURE ÉMOTIONNELLE</p>
      <h3>Équipe ${team}</h3>
      <div class="mandala-art">
        <svg viewBox="0 0 400 400" role="img"
          aria-label="Mandala émotionnel de l'équipe ${team}">
          <defs>
            <radialGradient id="mandala-core-${team}">
              <stop offset="0%" stop-color="#F5C75E"/>
              <stop offset="100%" stop-color="#82C9A9"/>
            </radialGradient>
          </defs>
          <circle cx="200" cy="200" r="175"
            fill="none" stroke="#82C9A9" stroke-opacity=".22"/>
          <circle cx="200" cy="200" r="145"
            fill="none" stroke="#F5C75E" stroke-opacity=".22"
            stroke-dasharray="2 8"/>
          ${petals}
          <circle cx="200" cy="200" r="35"
            fill="url(#mandala-core-${team})" fill-opacity=".9"/>
          <circle cx="200" cy="200" r="42"
            fill="none" stroke="#EDF1EB" stroke-opacity=".65"/>
          <text x="200" y="205" text-anchor="middle"
            fill="#142D2B" font-size="17" font-weight="bold">${team}</text>
        </svg>
      </div>
      <p class="mandala-count">${completed} / 15 décisions enregistrées</p>
      <div class="mandala-legend">${strategySummary}</div>
    </article>`;
}

function renderFinaleHost(){
 const teamsWithPlayers=(currentRoom.activeTeams||[]).slice();
 const ranking=teamsWithPlayers.map(t=>({team:t,score:currentRoom.scores?.[t]||0,vote:currentRoom.finalVotes?.[t]})).sort((a,b)=>b.score-a.score);
 ranking.forEach((r,index)=>{
   r.rank = index > 0 && r.score === ranking[index-1].score
     ? ranking[index-1].rank
     : index + 1;
 });
 const finished=currentRoom.phase==='finished';
  const mandalas = finished
    ? `<section class="mandala-section">
         <p class="eyebrow">VOTRE EMPREINTE COLLECTIVE</p>
         <h2>Chaque équipe a sa propre signature.</h2>
         <p class="muted-text">Quinze scénarios. Des émotions, des décisions et des chemins différents.</p>
         <div class="mandala-grid">
           ${teamsWithPlayers.map(t => renderTeamMandala(t)).join('')}
         </div>
       </section>`
    : '';

 shell(`<section class="dashboard finale-screen"><p class="eyebrow">GRANDE FINALE · EMOTIONCOMPASS LIVE</p><h1>${finished?'Expérience terminée.':'Le dernier défi collectif.'}</h1><p class="intro">${finished?'Merci à toutes les équipes. Vous avez parcouru les 15 scénarios.':'Une dernière décision pour conclure les 15 scénarios : quelle attitude doit guider une équipe face à une situation difficile ?'}</p>${mandalas}${!finished?`<div class="scenario-card"><h2>One Situation, One Decision</h2><p>Une équipe traverse une situation tendue : un client est mécontent, le délai est dépassé et les collègues sont en désaccord. Choisissez la réaction qui permet de reconstruire une collaboration efficace.</p><p class="eyebrow">VOTES DES ÉQUIPES EN DIRECT</p>${teamsWithPlayers.map(t=>`<div class="final-vote-row"><b>Équipe ${t}</b><span>${currentRoom.finalVotes?.[t]?esc(currentRoom.finalVotes[t].choice):'En attente du choix collectif'}</span></div>`).join('')}</div>`:''}<div class="panel"><p class="eyebrow">CLASSEMENT FINAL</p><h2>Les équipes</h2>${ranking.map((r,index)=>`<div class="ranking-row"><strong>#${r.rank} · Équipe ${r.team}</strong><span>${r.score} points</span></div>`).join('')||'<p>Aucune équipe participante.</p>'}</div><div class="panel"><p class="eyebrow">BILAN DE L’EXPÉRIENCE</p><h2>15 scénarios parcourus</h2><p>Empathie · Gestion du stress · Communication · Résilience · Leadership · Coopération</p><p class="muted-text">Les points ont été attribués par le présentateur pendant les scénarios. Le classement valorise les décisions et les échanges observés.</p></div>${finished?`<div class="closing-message"><p class="eyebrow">EMOTIONCOMPASS</p><h2>Understand emotions.<br><em>Transform decisions.</em></h2><p>“The way we manage emotions determines the way we work together.”</p><button class="secondary-btn full" id="back-home">Retour à l’accueil</button></div>`:`<button class="primary-btn full" id="finish-experience">Terminer l’expérience →</button><p class="notice">Les votes sont facultatifs pour terminer : tu gardes le contrôle du rythme.</p>`}</section>`);
 document.querySelector('#finish-experience')?.addEventListener('click',()=>socket.emit('game:phase',{code:roomCode,phase:'finished'},r=>{if(!r?.ok)notify(r.error);}));
 document.querySelector('#back-home')?.addEventListener('click',()=>location.href='/');
}

function joinRoom(){const code=document.querySelector('#join-code').value.trim(),nickname=document.querySelector('#nickname').value.trim();notify('Connexion à la salle...');socket.emit('room:join',{code,nickname},r=>{if(!r?.ok)return notify(r.error);roomCode=code;currentPlayer=r.player;currentRoom=r.room;playerMode=true;history.replaceState({},'',`/?join=${code}`);renderPlayer();});}
function renderPlayer(){shell(`<section class="player-screen"><p class="eyebrow">BIENVENUE DANS L'EXPÉRIENCE</p><h1>Bonjour, <em>${esc(currentPlayer.nickname)}.</em></h1><p class="intro">Choisissez votre équipe pour commencer l'aventure ensemble.</p><div class="team-choice">${teams.map(t=>`<button class="team-button ${selectedTeam===t?'selected':''}" data-team="${t}"><span>${t}</span><small>ÉQUIPE ${t}</small></button>`).join('')}</div><p class="notice" id="notice">Choisissez une équipe.</p><div id="player-game"></div></section>`);document.querySelectorAll('.team-button').forEach(b=>b.onclick=()=>socket.emit('team:choose',{code:roomCode,team:b.dataset.team},r=>{if(!r?.ok)return notify(r.error);selectedTeam=b.dataset.team;currentPlayer.team=selectedTeam;renderPlayer();}));if(currentRoom?.started)renderPlayerGame();}


function renderIntroPlayer() {
  const target = document.querySelector('#player-game');
  if (!target) return;

  target.innerHTML = `
    <article class="player-scenario intro-waiting">
      <div class="waiting-symbol">✦</div>
      <p class="eyebrow">INTRODUCTION EN COURS</p>
      <h2>Préparez-vous à vivre l'expérience.</h2>
      <p>
        Observez le vidéoprojecteur et découvrez l'univers
        des émotions avec votre équipe.
      </p>
      <div class="waiting-line"></div>
      <p class="muted-text">
        Les 15 scénarios commenceront bientôt.
      </p>
      <span class="waiting-status">EN ATTENTE DU LANCEMENT</span>
    </article>
  `;
}

function renderPlayerGame(){if(currentRoom?.phase==='intro'){lastPlayerView='';renderIntroPlayer();return;}const viewKey=`${currentRoom?.scenarioIndex}:${currentRoom?.phase}`;if(viewKey===lastPlayerView)return;lastPlayerView=viewKey;const target=document.querySelector('#player-game');if(!target||!selectedTeam)return;const i=currentRoom.scenarioIndex,s=scenarios[i],phase=currentRoom.phase,p=currentRoom.progress[selectedTeam]||{},d=currentRoom.decisions[selectedTeam]||{};if(phase==='finished'){target.innerHTML='<article class="player-scenario"><h2>Expérience terminée</h2><p>Bravo ! Vous avez participé aux 15 scénarios d’EmotionCompass Live. Merci pour votre participation !</p><h3>Understand emotions. Transform decisions.</h3></article>';return;}if(phase==='finale'){const choices=['Écouter et comprendre','Dialoguer et coopérer','Garder son calme et analyser','Agir ensemble avec un plan clair'];target.innerHTML=`<article class="player-scenario"><p class="eyebrow">GRANDE FINALE</p><h2>One Situation, One Decision</h2><p>Un client est mécontent, le délai est dépassé et les collègues sont en désaccord. Quelle attitude doit guider votre équipe ?</p><div class="final-choice-list">${choices.map((c,i)=>`<button class="final-choice" data-final-choice="${esc(c)}">${String.fromCharCode(65+i)} · ${esc(c)}</button>`).join('')}</div><p class="notice" id="notice">Choisissez une réponse collective.</p></article>`;document.querySelectorAll('[data-final-choice]').forEach(b=>b.onclick=()=>socket.emit('finale:vote',{code:roomCode,choice:b.dataset.finalChoice},r=>notify(r?.ok?'Vote final envoyé !':r.error)));return;}const final=phase==='twist';const saved=final?d.final:d.initial;target.innerHTML=`<article class="player-scenario"><p class="eyebrow">SCÉNARIO ${String(i+1).padStart(2,'0')} / 15 · ${s.category}</p><h2>${s.title}</h2><p>${s.description}</p><h3>${s.question}</h3>${final?`<div class="twist-box revealed"><b>REBONDISSEMENT</b><p>${s.twist}</p></div>`:''}<p class="eyebrow">PARTICIPATION EN DIRECT</p><label>Que fait votre équipe actuellement ?</label><select id="activity"><option>Analyse de la situation</option><option>Discussion en équipe</option><option>Identification des émotions</option><option>Choix de la stratégie</option><option>Vote sur la décision</option></select><label>Quelle émotion domine dans cette situation ?</label><select id="emotion">${emotionOptions.map(x=>`<option ${p.emotion===x?'selected':''}>${x}</option>`).join('')}</select><label>Intensité de cette émotion</label><select id="intensity">${['Faible','Moyenne','Forte','Très forte'].map(x=>`<option ${p.intensity===x?'selected':''}>${x}</option>`).join('')}</select><button class="secondary-btn full" id="share-progress">Partager notre activité →</button><p class="eyebrow response-label">${final?'VOTRE DÉCISION FINALE APRÈS LE REBONDISSEMENT':'VOTRE DÉCISION INITIALE'}</p><label>Choisissez votre stratégie</label><select id="strategy">${strategies.map(x=>`<option ${saved?.strategy===x?'selected':''}>${x}</option>`).join('')}</select><label>Choisissez la réaction de votre équipe</label><select id="action">${actionOptions.map(x=>`<option ${saved?.action===x?'selected':''}>${x}</option>`).join('')}</select><button class="primary-btn full" id="submit-decision">${final?'Valider la décision finale':'Valider la décision initiale'} →</button><p class="notice" id="notice">Choisissez les propositions qui représentent le mieux votre décision collective.</p></article>`;
 const activity=document.querySelector('#activity');activity.value=p.activity||'Analyse de la situation';document.querySelector('#share-progress').onclick=()=>socket.emit('team:activity',{code:roomCode,status:'En activité',activity:activity.value,emotion:document.querySelector('#emotion').value,intensity:document.querySelector('#intensity').value},r=>notify(r?.ok?'Activité partagée en direct.':r.error));document.querySelector('#submit-decision').onclick=()=>socket.emit('decision:submit',{code:roomCode,strategy:document.querySelector('#strategy').value,action:document.querySelector('#action').value},r=>{if(!r?.ok)return notify(r.error);notify(final?'Décision finale validée !':'Décision initiale validée !');});}
socket.on('room:update',room=>{currentRoom=room;if(playerMode){if(room.started)renderPlayerGame();}else if(room.started)renderHostGame();else updateHost(room);});
socket.on('room:closed',()=>{alert('La salle a été fermée par l’animateur.');location.href='/';});
const participantJoinCode = new URLSearchParams(location.search).get('join');
if (participantJoinCode) renderHome();
else renderOpening();
