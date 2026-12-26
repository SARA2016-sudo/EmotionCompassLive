import { io } from 'socket.io-client';
import QRCode from 'qrcode';
import './style.css';

const socket = io();

socket.on('connect', () => {
  console.log('[EmotionCompass] Socket connecté :', socket.id);

  if (playerMode && roomCode && currentPlayer) {
    reconnectParticipant();
  }
});

socket.on('connect_error', error => {
  console.error('[EmotionCompass] Erreur Socket :', error.message);
});
const app = document.querySelector('#app');

const teams = ['A', 'B', 'C', 'D'];

const emotions = [
  { name: 'Joie', icon: '☀', color: '#F5C75E' },
  { name: 'Colère', icon: '🔥', color: '#E87968' },
  { name: 'Peur', icon: '◉', color: '#78A9C8' },
  { name: 'Tristesse', icon: '☂', color: '#7399BD' },
  { name: 'Surprise', icon: '✦', color: '#E6A0D1' },
  { name: 'Confiance', icon: '✧', color: '#82C9A9' }
];

const strategies = [
  'Écouter et comprendre',
  'Agir immédiatement',
  'Dialoguer et coopérer',
  'Prendre du recul'
];

const activities = [
  'Analyser la situation',
  'Échanger en équipe',
  'Identifier les émotions',
  'Préparer une décision'
];

const scenarios = [
  {
    title: 'THE ANGRY CLIENT',
    category: 'ZONE 01 · THE EMOTIONAL LAB',
    zone: 1,
    mission: 1,
    difficulty: 'HIGH',
    description: 'ALERTE ROUGE : un client important est furieux. Votre entreprise n’a pas respecté ses engagements. Il menace de rompre immédiatement le contrat.',
    question: 'Votre équipe doit désamorcer la crise. Quelle est votre première action ?',
    objective: 'Restaurer la confiance sans faire de promesses impossibles.',
    twist: 'Le client publie une vidéo de sa plainte sur les réseaux sociaux. Plusieurs autres clients commencent à réagir.',
    explanation: 'L’écoute active et l’empathie permettent de comprendre la colère avant de chercher une solution. Il faut reconnaître le problème et communiquer avec transparence.',
    mechanic: 'CRISIS RESPONSE',
    instruction: 'Votre mission : empêcher le conflit de s’aggraver.',
    fragment: 'EMOTIONAL AWARENESS',
    choices: [
      'Écouter le client et reconnaître sincèrement son mécontentement',
      'Se défendre immédiatement et expliquer pourquoi le client a tort',
      'Promettre une réparation immédiate sans vérifier sa faisabilité',
      'Ignorer sa colère et transférer directement le dossier'
    ]
  },
  {
    title: 'THE HIDDEN EMOTION',
    category: 'ZONE 01 · THE EMOTIONAL LAB',
    zone: 1,
    mission: 2,
    difficulty: 'MEDIUM',
    description: 'Un collègue devient agressif pendant une réunion. Il critique chaque proposition et refuse de collaborer. Vous sentez que quelque chose ne va pas.',
    question: 'Comment découvrir ce qui se cache derrière son comportement ?',
    objective: 'Identifier l’émotion qui influence le comportement.',
    twist: 'Vous apprenez que ce collègue a peur de perdre son poste après une erreur récente.',
    explanation: 'Une réaction visible ne révèle pas toujours l’émotion réelle. L’intelligence émotionnelle consiste à observer, écouter et éviter les jugements rapides.',
    mechanic: 'EMOTIONAL DETECTION',
    instruction: 'Ne jugez pas le comportement avant de comprendre son origine.',
    fragment: 'EMOTIONAL AWARENESS',
    choices: [
      'Lui parler calmement pour comprendre ce qu’il ressent',
      'Le qualifier de personne difficile devant toute l’équipe',
      'Éviter tout contact avec lui',
      'Lui imposer immédiatement un changement de comportement'
    ]
  },
  {
    title: 'THE PRESSURE SIGNAL',
    category: 'ZONE 01 · THE EMOTIONAL LAB',
    zone: 1,
    mission: 3,
    difficulty: 'HIGH',
    description: 'Une présentation importante commence dans dix minutes. Votre équipe découvre une erreur majeure dans les résultats. Le stress augmente et chacun commence à paniquer.',
    question: 'Comment reprendre le contrôle de la situation ?',
    objective: 'Gérer le stress pour prendre une décision réfléchie.',
    twist: 'Le responsable annonce que le directeur général assistera également à la présentation.',
    explanation: 'La maîtrise de soi permet de réduire les réactions impulsives. Il faut respirer, analyser les priorités et répartir les responsabilités.',
    mechanic: 'STRESS CONTROL',
    instruction: 'Le temps passe. Votre équipe doit retrouver sa concentration.',
    fragment: 'EMOTIONAL AWARENESS',
    choices: [
      'Prendre un instant pour respirer et répartir les tâches',
      'Accuser immédiatement la personne responsable de l’erreur',
      'Paniquer et modifier tous les résultats sans vérification',
      'Cacher l’erreur et espérer que personne ne la remarque'
    ]
  },
  {
    title: 'THE SILENT EMPLOYEE',
    category: 'ZONE 01 · THE EMOTIONAL LAB',
    zone: 1,
    mission: 4,
    difficulty: 'MEDIUM',
    description: 'Un membre de votre équipe ne parle presque plus pendant les réunions. Il ne propose aucune idée et semble isolé.',
    question: 'Comment rétablir le dialogue ?',
    objective: 'Créer un environnement dans lequel chacun peut s’exprimer.',
    twist: 'Vous découvrez que ses dernières propositions ont été ridiculisées par certains collègues.',
    explanation: 'L’écoute active, le respect et la sécurité psychologique encouragent la participation. Il faut donner la parole sans mettre la personne sous pression.',
    mechanic: 'ACTIVE LISTENING',
    instruction: 'Votre équipe doit retrouver une communication ouverte.',
    fragment: 'EMOTIONAL AWARENESS',
    choices: [
      'L’inviter à partager son avis dans un cadre respectueux',
      'L’obliger à parler devant toute l’équipe',
      'Continuer la réunion sans tenir compte de son silence',
      'Demander aux autres de décider à sa place'
    ]
  },
  {
    title: 'THE EMOTIONAL MIRROR',
    category: 'ZONE 01 · THE EMOTIONAL LAB',
    zone: 1,
    mission: 5,
    difficulty: 'HIGH',
    description: 'Votre responsable rejette une proposition sur laquelle vous avez beaucoup travaillé. Vous ressentez de la frustration et avez envie de répondre sèchement.',
    question: 'Comment éviter que votre émotion contrôle votre réaction ?',
    objective: 'Reconnaître ses émotions et choisir une réaction adaptée.',
    twist: 'Votre responsable explique que votre proposition contient une erreur importante que vous n’aviez pas remarquée.',
    explanation: 'La conscience de soi aide à reconnaître ses émotions, à comprendre leurs déclencheurs et à choisir une réponse plutôt qu’une réaction impulsive.',
    mechanic: 'SELF-AWARENESS',
    instruction: 'Votre première réaction n’est pas forcément votre meilleure décision.',
    fragment: 'EMOTIONAL AWARENESS',
    choices: [
      'Reconnaître sa frustration et demander des précisions calmement',
      'Répondre agressivement pour défendre son travail',
      'Quitter la réunion sans explication',
      'Accepter la critique sans chercher à comprendre'
    ]
  },
  {
    title: 'THE BROKEN TEAM',
    category: 'ZONE 02 · THE COMMUNICATION LAB',
    zone: 2,
    mission: 6,
    difficulty: 'HIGH',
    description: 'Votre équipe est divisée en deux groupes. Chacun défend sa solution et personne ne veut écouter l’autre. Le projet est bloqué.',
    question: 'Comment reconstruire la coopération ?',
    objective: 'Transformer un conflit en collaboration.',
    twist: 'Le délai est avancé : votre équipe doit présenter une décision commune dans quinze minutes.',
    explanation: 'La coopération nécessite une écoute équilibrée, des objectifs partagés et une recherche de compromis.',
    mechanic: 'TEAM RECONSTRUCTION',
    instruction: 'Vous devez réunir les deux groupes autour d’un objectif commun.',
    fragment: 'HUMAN CONNECTION',
    choices: [
      'Faire exprimer les deux points de vue et rechercher un compromis',
      'Imposer la solution du groupe le plus nombreux',
      'Laisser les deux groupes travailler séparément',
      'Reporter la décision sans fixer de nouvelle discussion'
    ]
  },
  {
    title: 'THE LOST MESSAGE',
    category: 'ZONE 02 · THE COMMUNICATION LAB',
    zone: 2,
    mission: 7,
    difficulty: 'MEDIUM',
    description: 'Un message envoyé dans le groupe de travail a été mal interprété. Deux collègues pensent être accusés et le conflit commence.',
    question: 'Comment corriger ce malentendu ?',
    objective: 'Rétablir une communication claire.',
    twist: 'Une capture d’écran du message circule dans un autre groupe de l’entreprise.',
    explanation: 'Une communication efficace exige de vérifier la compréhension, de clarifier son intention et de choisir le bon canal.',
    mechanic: 'MESSAGE RECOVERY',
    instruction: 'Retrouvez le sens du message avant que le conflit ne s’étende.',
    fragment: 'HUMAN CONNECTION',
    choices: [
      'Clarifier le message directement avec les personnes concernées',
      'Répondre publiquement avec colère',
      'Supprimer le message sans donner d’explication',
      'Laisser les collègues interpréter librement le message'
    ]
  },
  {
    title: 'THE TRUST TEST',
    category: 'ZONE 02 · THE COMMUNICATION LAB',
    zone: 2,
    mission: 8,
    difficulty: 'HIGH',
    description: 'Un membre de votre équipe a oublié une tâche importante. Les autres ne lui font plus confiance et refusent de lui confier de nouvelles responsabilités.',
    question: 'Comment reconstruire la confiance ?',
    objective: 'Restaurer une relation professionnelle basée sur la responsabilité.',
    twist: 'Vous découvrez que l’oubli vient d’une consigne contradictoire donnée par deux responsables.',
    explanation: 'La confiance se reconstruit avec de la transparence, une responsabilité partagée et des engagements réalistes.',
    mechanic: 'TRUST REPAIR',
    instruction: 'Votre mission est de réparer la relation, pas de chercher un coupable.',
    fragment: 'HUMAN CONNECTION',
    choices: [
      'Clarifier les responsabilités et établir un nouvel accord',
      'Accuser uniquement le collègue qui a oublié la tâche',
      'Faire comme si rien ne s’était passé',
      'Retirer définitivement toutes ses responsabilités'
    ]
  },
  {
    title: 'THE MANAGER’S CHALLENGE',
    category: 'ZONE 02 · THE COMMUNICATION LAB',
    zone: 2,
    mission: 9,
    difficulty: 'HIGH',
    description: 'Votre manager critique votre travail devant toute l’équipe. Vous estimez que ses remarques sont injustes.',
    question: 'Comment défendre votre position sans aggraver le conflit ?',
    objective: 'Communiquer de manière assertive et respectueuse.',
    twist: 'Votre manager vous demande de justifier votre travail immédiatement devant vos collègues.',
    explanation: 'L’assertivité permet d’exprimer son désaccord avec calme, en s’appuyant sur des faits et en respectant les autres.',
    mechanic: 'ASSERTIVE COMMUNICATION',
    instruction: 'Défendez votre position sans perdre le contrôle de vos émotions.',
    fragment: 'HUMAN CONNECTION',
    choices: [
      'Présenter calmement les faits et demander un échange constructif',
      'Répondre par une critique personnelle',
      'Accepter toutes les remarques même si elles sont injustes',
      'Quitter la réunion sans explication'
    ]
  },
  {
    title: 'THE IMPOSSIBLE MEETING',
    category: 'ZONE 02 · THE COMMUNICATION LAB',
    zone: 2,
    mission: 10,
    difficulty: 'HIGH',
    description: 'Une réunion réunit plusieurs personnes qui défendent des intérêts différents. Chacun interrompt les autres et la discussion devient improductive.',
    question: 'Comment faire avancer la réunion ?',
    objective: 'Faciliter le dialogue et construire une décision collective.',
    twist: 'Le directeur annonce que la décision prise pendant cette réunion sera définitive.',
    explanation: 'La facilitation demande de distribuer la parole, de reformuler les besoins et de distinguer les personnes du problème.',
    mechanic: 'COLLECTIVE NEGOTIATION',
    instruction: 'Vous devez transformer une confrontation en discussion productive.',
    fragment: 'HUMAN CONNECTION',
    choices: [
      'Donner la parole à chacun et identifier les intérêts communs',
      'Laisser parler uniquement la personne la plus influente',
      'Interrompre la réunion et imposer une solution',
      'Organiser un vote immédiat sans écouter les arguments'
    ]
  },
  {
    title: 'THE FAILED LAUNCH',
    category: 'ZONE 03 · THE PRESSURE CHAMBER',
    zone: 3,
    mission: 11,
    difficulty: 'CRITICAL',
    description: 'Le lancement d’un projet échoue devant les clients. Votre équipe est sous le choc et chacun cherche à éviter les responsabilités.',
    question: 'Comment gérer cette crise collectivement ?',
    objective: 'Assumer la situation et organiser une réponse coordonnée.',
    twist: 'Un client annonce qu’il envisage de mettre fin à son partenariat avec votre entreprise.',
    explanation: 'En situation de crise, il faut reconnaître les faits, communiquer clairement, répartir les actions et éviter les accusations.',
    mechanic: 'EMERGENCY MANAGEMENT',
    instruction: 'Le projet est en danger. Votre équipe doit agir ensemble.',
    fragment: 'COLLECTIVE INTELLIGENCE',
    choices: [
      'Reconnaître le problème et organiser un plan d’action collectif',
      'Chercher immédiatement un responsable à sanctionner',
      'Cacher l’échec aux clients',
      'Attendre que le responsable décide seul'
    ]
  },
  {
    title: 'THE DEADLINE TRAP',
    category: 'ZONE 03 · THE PRESSURE CHAMBER',
    zone: 3,
    mission: 12,
    difficulty: 'CRITICAL',
    description: 'Votre équipe doit livrer un projet dans quelques heures. Plusieurs tâches restent inachevées et les membres commencent à perdre patience.',
    question: 'Comment prendre une décision réaliste sous pression ?',
    objective: 'Prioriser, négocier et répartir les responsabilités.',
    twist: 'Le client ajoute une nouvelle exigence qui demande plusieurs heures de travail supplémentaires.',
    explanation: 'La gestion du stress implique de hiérarchiser les priorités, d’évaluer les ressources et de communiquer honnêtement sur les limites.',
    mechanic: 'TIME PRESSURE',
    instruction: 'Vous ne pouvez pas tout faire. Choisissez ce qui est réellement prioritaire.',
    fragment: 'COLLECTIVE INTELLIGENCE',
    choices: [
      'Prioriser les tâches essentielles et négocier les délais',
      'Accepter toutes les demandes sans vérifier les ressources',
      'Faire travailler tout le monde sans coordination',
      'Abandonner les tâches difficiles sans informer le client'
    ]
  },
  {
    title: 'THE UNEXPECTED CHANGE',
    category: 'ZONE 03 · THE PRESSURE CHAMBER',
    zone: 3,
    mission: 13,
    difficulty: 'HIGH',
    description: 'Un changement de dernière minute remet en cause le travail de votre équipe. Plusieurs semaines de préparation semblent perdues.',
    question: 'Comment aider l’équipe à s’adapter ?',
    objective: 'Développer la flexibilité et la résilience collective.',
    twist: 'Le nouveau responsable exige une nouvelle orientation dès aujourd’hui.',
    explanation: 'La résilience consiste à accepter la réalité, analyser les nouvelles contraintes et mobiliser les ressources disponibles.',
    mechanic: 'ADAPTATION PROTOCOL',
    instruction: 'Le plan initial n’est plus possible. Votre équipe doit trouver une nouvelle voie.',
    fragment: 'COLLECTIVE INTELLIGENCE',
    choices: [
      'Analyser les changements et construire un plan adapté',
      'Refuser toute modification du plan initial',
      'Accuser le responsable du changement',
      'Recommencer tout le travail sans analyser les conséquences'
    ]
  },
  {
    title: 'THE ETHICAL DILEMMA',
    category: 'ZONE 03 · THE PRESSURE CHAMBER',
    zone: 3,
    mission: 14,
    difficulty: 'CRITICAL',
    description: 'Votre supérieur vous demande de cacher une erreur qui pourrait pénaliser un collègue et tromper un client.',
    question: 'Comment agir face à ce dilemme ?',
    objective: 'Défendre ses valeurs tout en communiquant avec respect.',
    twist: 'Votre supérieur vous avertit que votre décision pourrait influencer votre prochaine évaluation professionnelle.',
    explanation: 'L’intelligence émotionnelle ne signifie pas éviter les désaccords. Elle implique de défendre ses valeurs avec courage, respect et responsabilité.',
    mechanic: 'ETHICAL DECISION',
    instruction: 'La pression est forte. Ne laissez pas la peur décider à votre place.',
    fragment: 'COLLECTIVE INTELLIGENCE',
    choices: [
      'Expliquer les risques et défendre une démarche transparente',
      'Cacher l’erreur pour protéger sa relation avec le supérieur',
      'Accuser publiquement son supérieur sans chercher de dialogue',
      'Ignorer le problème et laisser le client découvrir la vérité'
    ]
  },
  {
    title: 'THE LAST DECISION',
    category: 'ZONE 03 · THE PRESSURE CHAMBER',
    zone: 3,
    mission: 15,
    difficulty: 'FINAL CHALLENGE',
    description: 'ALERTE FINALE : le centre de contrôle est toujours verrouillé. Une dernière crise rassemble toutes les difficultés rencontrées : un client furieux, une équipe divisée, un délai impossible et une information contradictoire.',
    question: 'Quelle stratégie collective permettra de déverrouiller le système ?',
    objective: 'Mobiliser l’intelligence émotionnelle, l’empathie et la coopération pour résoudre la crise.',
    twist: 'Le système révèle que chaque équipe possède une information différente. Aucune équipe ne peut réussir seule.',
    explanation: 'La résolution de cette crise exige la conscience de soi, l’écoute, l’empathie, l’assertivité et la coopération. La communication devient la clé de la réussite collective.',
    mechanic: 'FINAL ESCAPE PROTOCOL',
    instruction: 'Dernière mission : partagez vos informations et prenez une décision commune.',
    fragment: 'THE HUMAN KEY',
    choices: [
      'Partager les informations, écouter chaque équipe et construire une solution commune',
      'Garder les informations pour obtenir un avantage individuel',
      'Laisser une seule équipe décider pour tout le monde',
      'Agir immédiatement sans vérifier les informations disponibles'
    ]
  }
];

let hostIntroStep = 1;
let roomCode = null;
let hostToken = null;
let selfPlayer = null;
let currentPlayer = null;
let selectedTeam = null;
let currentRoom = null;
let roomQr = '';
let playerMode = false;
let showAnswers = false;
let selectedEmotion = 'Confiance';
let selectedIntensity = 'Moyenne';
let selectedStrategy = strategies[0];
let selectedAction = '';
let selectedActivity = activities[0];
let lastPlayerView = '';
let participantJoinPending = false;
let soundEnabled = false;

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

function notify(message) {
  const element = document.querySelector('#notice');
  if (element) element.textContent = message;
}

function shell(content) {
  app.innerHTML = `
    <header class="topbar">
      <a class="brand" href="/">
        <span class="brand-mark">E</span>
        <span>EMOTION<span class="muted">COMPASS</span><small>LIVE EXPERIENCE</small></span>
      </a>
      <div style="display:flex;align-items:center;gap:14px">
        <button class="secondary-btn" id="sound-toggle" style="padding:8px 12px">
          ${soundEnabled ? '♫ Son activé' : '♫ Son désactivé'}
        </button>
        <span class="live-indicator"><i></i> LIVE EXPERIENCE</span>
      </div>
    </header>
    <main>${content}</main>
    <footer>EMOTIONCOMPASS LIVE <span>·</span> LEAD WITH EMOTIONAL INTELLIGENCE</footer>
  `;

  document.querySelector('#sound-toggle').onclick = () => {
    soundEnabled = !soundEnabled;

    const video = document.querySelector('#opening-film');
    const button = document.querySelector('#sound-toggle');

    if (video) {
      video.muted = !soundEnabled;
      video.volume = 0.85;
    }

    button.textContent = soundEnabled
      ? '♫ Son activé'
      : '♫ Son désactivé';

    if (soundEnabled) sound(440);
  };
}

function sound(frequency = 440) {
  if (!soundEnabled) return;

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.35);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + 0.4);
    oscillator.onended = () => context.close();
  } catch {}
}

/* INTRODUCTION IMMERSIVE */

function renderOpening() {
  playerMode = false;

  shell(`
    <section class="cinematic-intro film-opening">
      <div class="opening-video-background">
        <video id="opening-film"
          autoplay muted playsinline>
          <source src="/videos/emotioncompass-film-new-sound.mp4"
            type="video/mp4">
        </video>
      </div>

      <div class="opening-overlay"></div>

      <div class="opening-content">
        <div class="opening-brand">
          <span class="opening-symbol">✧</span>
          <span>EMOTIONCOMPASS</span>
          <small>LIVE EXPERIENCE</small>
        </div>

        <div class="opening-title">
          <p class="eyebrow">THE INVISIBLE MIRROR</p>
          <h1>Understand your emotions.<br>
          <em>Transform your reactions.</em></h1>
          <p class="opening-description">
            Une expérience immersive autour de l'intelligence émotionnelle,
            de l'empathie et de la communication.
          </p>
        </div>

        <button class="primary-btn opening-start" id="film-continue">
          COMMENCER L'EXPÉRIENCE <span>→</span>
        </button>

        <p class="opening-footer">
          OBSERVER · RESSENTIR · COMPRENDRE · AGIR
        </p>
      </div>
    </section>
  `);

  const video = document.querySelector('#opening-film');

  video.play().catch(() => {
    notify('Appuyez sur Commencer pour lancer votre expérience.');
  });

  document.querySelector('#film-continue').onclick = () => {
    video.pause();
    renderMirrorOpening();
  };

  video.onended = () => {
    renderMirrorOpening();
  };
}

function renderMirrorOpening() {
  let phase = 0;

  function draw() {
    const scene = phase === 0 ? `
      <p class="eyebrow">EMOTIONCOMPASS LIVE · EXPÉRIENCE IMMERSIVE</p>
      <p class="mirror-overline">UNE QUESTION AVANT TOUTES LES AUTRES</p>
      <h1>Qui contrôle<br><em>qui vous êtes ?</em></h1>
      <p class="cinematic-copy">Vous pensez maîtriser vos réactions.<br>Mais connaissez-vous vraiment ce qui les déclenche ?</p>
      <div class="mirror-mandala">
        <div class="mirror-aura"></div>
        <svg viewBox="0 0 300 300">
          <circle class="mirror-orbit" cx="150" cy="150" r="137"/>
          ${emotions.map((e, i) => `
            <ellipse cx="150" cy="150" rx="27" ry="88"
              transform="rotate(${i * 60} 150 150)"
              fill="${e.color}" fill-opacity=".66"
              stroke="${e.color}" stroke-width="2"/>
          `).join('')}
          <circle cx="150" cy="150" r="36" fill="#101d20" stroke="#edf1eb"/>
          <text x="150" y="147" text-anchor="middle" fill="#edf1eb" font-size="10">EMOTION</text>
          <text x="150" y="162" text-anchor="middle" fill="#9bc9bd" font-size="10">COMPASS</text>
        </svg>
      </div>
      <div class="mirror-legend">
        ${emotions.map(e => `<span><i style="--emotion-color:${e.color}"></i>${e.name}</span>`).join('')}
      </div>
      <p class="mirror-instruction">Observez. Ne cherchez pas encore de réponse.</p>
    ` : phase === 1 ? `
      <p class="eyebrow">02 · LA RUPTURE</p>
      <h1>Une émotion.<br><em>Et tout bascule.</em></h1>
      <div class="mirror-mandala is-broken">
        <div class="mirror-aura"></div>
        <svg viewBox="0 0 300 300">
          <circle class="mirror-orbit" cx="150" cy="150" r="137"/>
          ${emotions.map((e, i) => `
            <ellipse cx="150" cy="150" rx="27" ry="88"
              transform="rotate(${i * 60} 150 150)"
              fill="${e.color}" fill-opacity=".66"
              stroke="${e.color}" stroke-width="2"/>
          `).join('')}
          <circle cx="150" cy="150" r="36" fill="#101d20" stroke="#edf1eb"/>
          <text x="150" y="154" text-anchor="middle" fill="#edf1eb" font-size="11">RESSENTIR</text>
        </svg>
      </div>
      <p class="cinematic-copy">La colère peut masquer la peur.<br>Le silence peut cacher une blessure.<br>Une réaction n'est jamais toute l'histoire.</p>
    ` : `
      <p class="eyebrow">03 · LE MIROIR INVISIBLE</p>
      <h1>Face à la colère,<br><em>qui devenez-vous ?</em></h1>
      <div class="mirror-question">
        <span>LA SITUATION</span>
        <p>Un client vous humilie devant vos collègues. Vous sentez la colère monter. Tout le monde attend votre réaction.</p>
        <strong>Votre première réaction vous protégera-t-elle… ou aggravera-t-elle la situation ?</strong>
      </div>
      <p class="cinematic-copy">Ne répondez pas à voix haute.<br>Gardez votre réponse en vous.</p>
      <p class="mirror-instruction">La maîtrise de soi commence par la conscience de soi.</p>
    `;

    shell(`
      <section class="cinematic-intro opening-screen mirror-opening" data-phase="${phase}">
        <div class="cinematic-topline">
          <span>EMOTIONCOMPASS · LE MIROIR INVISIBLE</span>
          <span>0${phase + 1} / 03</span>
        </div>
        <div class="cinematic-scene opening-scene">
          <div class="mirror-universe">${scene}</div>
        </div>
        <div class="mirror-controls">
          <div class="mirror-progress">
            ${[0,1,2].map(n => `<span class="${n <= phase ? 'active' : ''}"></span>`).join('')}
          </div>
          <button class="primary-btn" id="mirror-next">
            ${phase === 0 ? 'Déclencher la rupture →' : phase === 1 ? 'Entrer dans le miroir →' : 'Préparer la salle →'}
          </button>
          <p class="cinematic-hint">Le présentateur contrôle le déroulement de l’expérience.</p>
        </div>
      </section>
    `);

    document.querySelector('#mirror-next').onclick = () => {
      sound(phase === 0 ? 180 : 440);

      if (phase < 2) {
        phase++;
        draw();
      } else {
        renderHome();
      }
    };
  }

  playerMode = false;
  draw();
}

/* ACCUEIL ET SALLES */


function renderHome() {
  playerMode = false;

  shell(`
    <section class="hero">
      <p class="eyebrow">AN IMMERSIVE INDIVIDUAL EXPERIENCE</p>
      <h1>Comprendre les émotions.<br><em>Transformer ses réactions.</em></h1>
      <p class="intro">
        Une expérience immersive où chaque décision compte.
        Traversez six missions professionnelles, identifiez vos émotions
        et découvrez comment vos réactions évoluent face aux imprévus.
      </p>
      <div class="home-actions">
        <button class="primary-btn" id="create-room">Créer une expérience ↗</button>
        <button class="secondary-btn" id="join-link">Rejoindre une salle</button>
      </div>
      <p class="micro">6 MISSIONS OBLIGATOIRES · PARTICIPATION INDIVIDUELLE · TEMPS RÉEL</p>
    </section>

    <section class="join-panel hidden" id="join-panel">
      <p class="eyebrow">PARTICIPANT</p>
      <h2>Rejoindre une expérience</h2>
      <input id="join-code" placeholder="CODE DE LA SALLE" maxlength="6">
      <input id="first-name" placeholder="Votre prénom" maxlength="30">
      <input id="last-name" placeholder="Votre nom" maxlength="30">
      <button class="primary-btn full" id="join-room">Rejoindre la salle →</button>
    </section>
    <p class="notice" id="notice"></p>
  `);

  document.querySelector('#create-room').onclick = createRoom;

  document.querySelector('#join-link').onclick = () =>
    document.querySelector('#join-panel').classList.toggle('hidden');

  document.querySelector('#join-room').onclick = joinRoom;

  const code = new URLSearchParams(location.search).get('join');

  if (code) {
    document.querySelector('#join-panel').classList.remove('hidden');
    document.querySelector('#join-code').value = code;
  }
}

async function createRoom() {
  const button = document.querySelector('#create-room');
  if (button) button.disabled = true;

  notify('Création de la salle...');

  if (!socket.connected) {
    notify('Connexion au serveur en cours...');

    socket.connect();

    const connected = await new Promise(resolve => {
      const timer = setTimeout(() => resolve(false), 8000);
      socket.once('connect', () => {
        clearTimeout(timer);
        resolve(true);
      });
      socket.once('connect_error', () => {
        clearTimeout(timer);
        resolve(false);
      });
    });

    if (!connected) {
      notify('Impossible de joindre le serveur. Recharge la page.');
      if (button) button.disabled = false;
      return;
    }
  }

  try {
    const response = await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Le serveur ne répond pas à la création de salle.')),
        8000
      );

      socket.emit('room:create', {}, result => {
        clearTimeout(timer);
        resolve(result);
      });
    });

    if (!response?.ok || !response.room?.code) {
      throw new Error(response?.error || 'Le serveur n’a pas renvoyé de code.');
    }

    roomCode = response.room.code;
    hostToken = response.hostToken;
    currentRoom = response.room;

    await renderHost();

  } catch (error) {
    console.error('[EmotionCompass] Création impossible :', error);
    notify(error.message || 'Erreur pendant la création de la salle.');
    if (button) button.disabled = false;
  }
}

async function renderHost() {
  playerMode = false;

  let baseUrl = window.location.origin;

  if (['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    const response = await fetch('/api/network-info');
    const network = await response.json();

    if (!response.ok || !network.ip) {
      throw new Error('Adresse IP locale introuvable.');
    }

    baseUrl = `http://${network.ip}:${window.location.port || '3001'}`;
  }

  const url = `${baseUrl}/?join=${encodeURIComponent(roomCode)}`;

  try {
    roomQr = await QRCode.toDataURL(url, {
      width: 220,
      margin: 1,
      color: { dark: '#122426', light: '#ffffff' }
    });
  } catch {
    roomQr = '';
  }

  shell(`
    <section class="dashboard">
      <div class="section-heading">
        <div>
          <p class="eyebrow">ESPACE ANIMATEUR</p>
          <h1>Votre expérience est prête.</h1>
        </div>
        <span class="status-pill"><i></i> Salle active</span>
      </div>

      <div class="host-grid">
        <article class="panel room-panel">
          <p class="eyebrow">CODE DE LA SALLE</p>
          <div class="room-code">${esc(roomCode)}</div>
          <p class="muted-text">Partagez ce code avec les participants.</p>
          <div class="qr-area">${roomQr ? `<img src="${roomQr}" alt="QR code">` : ''}</div>
          <p class="micro">SCANNER POUR REJOINDRE</p>
          <p class="share-url">${esc(url)}</p>
        </article>

        <article class="panel participants-panel">
          <div class="panel-title">
            <div>
              <p class="eyebrow">PARTICIPATION EN DIRECT</p>
              <h2><span id="player-count">0</span> participant(s)</h2>
            </div>
            <span class="pulse-dot"></span>
          </div>

          <div id="player-list" class="player-list">
            <p class="muted-text">En attente des participants...</p>
          </div>

          <button class="primary-btn full" id="start-game">
            Lancer les 6 missions →
          </button>

          <p class="notice" id="notice">
            La partie peut commencer dès qu'un participant est connecté.
          </p>
        </article>
      </div>
    </section>
  `);

  document.querySelector('#start-game').onclick = () => {
    const button = document.querySelector('#start-game');
    button.disabled = true;
    button.textContent = 'Lancement...';

    socket.emit('game:start', { code: roomCode }, response => {
      if (!response?.ok) {
        button.disabled = false;
        button.textContent = 'Lancer les 6 missions →';
        notify(response?.error || 'Impossible de lancer les missions.');
      }
    });
  };

  updateHost(currentRoom);
}

function updateHost(room) {
  if (!room) return;

  currentRoom = room;

  const players = Array.isArray(room.players) ? room.players : [];

  const count = document.querySelector('#player-count');
  if (count) count.textContent = players.length;

  const list = document.querySelector('#player-list');

  if (list) {
    list.innerHTML = players.map(player => `
      <div class="player-row">
        <span>
          <strong>${esc(player.firstName)} ${esc(player.lastName)}</strong>
        </span>
        <span class="player-status">
          ${player.connected ? 'En ligne' : 'Déconnecté'}
        </span>
      </div>
    `).join('') || '<p class="muted-text">En attente des participants...</p>';
  }

  const startButton = document.querySelector('#start-game');
  if (startButton) {
    startButton.disabled = !players.some(player => player.connected);
  }
}

/* INTRODUCTION DU PRÉSENTATEUR */

function renderIntroHost() {
  const step = Math.min(4, Math.max(1, hostIntroStep));

  const scenes = {
    1: `
      <div class="cinematic-awakening">
        <div class="awakening-orbit orbit-one"></div>
        <div class="awakening-orbit orbit-two"></div>
        <div class="awakening-heart">♥</div>
        <p class="eyebrow">01 — THE AWAKENING</p>
        <h1>YOUR EMOTIONS<br><em>ARE YOUR POWER.</em></h1>
        <p class="cinematic-copy">Avant chaque décision, il y a une émotion.<br>Avant chaque action, il y a un choix.</p>
      </div>
    `,
    2: `
      <div class="cinematic-universe">
        <p class="eyebrow">02 — THE EMOTIONAL UNIVERSE</p>
        <h1>Un univers.<br><em>Six émotions.</em></h1>
        <div class="intro-mandala-wrap">
          <svg class="intro-mandala" viewBox="0 0 300 300">
            <circle cx="150" cy="150" r="135" fill="none" stroke="#78918a" stroke-dasharray="3 8"/>
            ${emotions.map((e, i) => `
              <ellipse cx="150" cy="150" rx="27" ry="91"
                transform="rotate(${i * 60} 150 150)"
                fill="${e.color}" fill-opacity=".48" stroke="${e.color}"/>
            `).join('')}
            <circle cx="150" cy="150" r="34" fill="#142526" stroke="#e8eee7"/>
            <text x="150" y="154" text-anchor="middle" fill="#edf1eb" font-size="10">EMOTIONCOMPASS</text>
          </svg>
        </div>
        <div class="intro-emotion-legend">
          ${emotions.map(e => `<span><i style="--emotion-color:${e.color}"></i>${e.name}</span>`).join('')}
        </div>
        <p class="cinematic-copy">Les émotions ne sont ni bonnes ni mauvaises.<br>Elles nous informent et influencent nos décisions.</p>
      </div>
    `,
    3: `
      <div class="cinematic-challenge">
        <p class="eyebrow">03 — THE PSYCHOLOGICAL CHALLENGE</p>
        <h1>Et si tout<br><em>se jouait en une seconde ?</em></h1>
        <div class="challenge-card">
          <span>IMAGINEZ CETTE SITUATION</span>
          <p>Un client vous parle avec colère devant toute votre équipe. Vous sentez la tension monter.</p>
          <strong>Votre première réaction serait-elle toujours la meilleure décision ?</strong>
        </div>
        <p class="cinematic-copy">Ne répondez pas à voix haute.<br>Vous allez bientôt devoir agir ensemble.</p>
      </div>
    `,
    4: `
      <div class="cinematic-entry">
        <p class="eyebrow">04 — ENTER THE EXPERIENCE</p>
        <h1>Votre expérience<br><em>commence maintenant.</em></h1>
        <p class="cinematic-copy">Six missions. Une participation individuelle. Des décisions qui comptent.</p>
        <div class="intro-join-panel">
          <div class="intro-qr">${roomQr ? `<img src="${roomQr}" alt="QR code">` : ''}</div>
          <div>
            <span class="eyebrow">REJOIGNEZ LA SALLE</span>
            <strong class="intro-room-code">${esc(roomCode)}</strong>
            <p>Scannez le QR code ou saisissez le code de la salle sur votre téléphone.</p>
            <span class="intro-participant-count">${currentRoom.players.filter(player => player.connected).length} participant(s) connecté(s)</span>
          </div>
        </div>
      </div>
    `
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
          ${step < 4 ? 'Continuer →' : 'Lancer les 6 missions →'}
        </button>
        <p class="cinematic-hint">L’animateur contrôle le rythme de l’expérience.</p>
      </div>
    </section>
  `);

  document.querySelector('#intro-next').onclick = () => {
    if (step < 4) {
      hostIntroStep = step + 1;
      renderIntroHost();
      return;
    }

    const button = document.querySelector('#intro-next');
    button.disabled = true;
    button.textContent = 'Lancement...';

    socket.emit('game:start', { code: roomCode }, response => {
      if (!response?.ok) {
        button.disabled = false;
        button.textContent = 'Lancer les 6 missions →';
        notify(response?.error || 'Impossible de lancer les missions.');
      }
    });
  };
}


/* TABLEAU DE BORD INDIVIDUEL DE L'ANIMATEUR */

function hostAction(eventName) {
  socket.emit(eventName, { code: roomCode }, response => {
    if (!response?.ok) {
      notify(response?.error || "Action impossible.");
    }
  });
}

function answerLabel(choices, index) {
  if (!Array.isArray(choices) || !Number.isInteger(index)) {
    return "Aucune réponse";
  }
  return choices[index] ?? "Réponse inconnue";
}

function renderHostGame() {
  const room = currentRoom;
  if (!room) return;

  if (room.phase === "finished") {
    renderFinaleHost();
    return;
  }

  const mission = room.mission;
  if (!mission) {
    notify("Les données de la mission sont indisponibles.");
    return;
  }

  const index = room.missionIndex;
  const total = room.missionCount || 6;
  const players = room.players || [];
  const answers = room.answers || [];
  const ranking = room.ranking || [];
  const missionRanking = room.missionRanking || [];

  const initialDone = players.filter(p => p.initialSubmitted).length;
  const finalDone = players.filter(p => p.finalSubmitted).length;

  const phaseLabels = {
    initial: "Décision initiale",
    twist: "Rebondissement révélé",
    correction: "Correction pédagogique",
    leaderboard: "Classement Top 3"
  };

  const participantCards = players.map(player => {
    const answer = answers.find(a => a.id === player.id);
    const result = answer?.result || {};

    return `
      <article class="panel" style="padding:16px">
        <div class="panel-title">
          <h3>${esc(player.firstName)} ${esc(player.lastName)}</h3>
          <span class="status-pill">
            ${player.connected ? "Connecté" : "Déconnecté"}
          </span>
        </div>

        <p class="muted-text">
          Initiale : ${player.initialSubmitted ? "Validée" : "En attente"}
          · Finale : ${player.finalSubmitted ? "Validée" : "En attente"}
        </p>

        ${showAnswers ? `
          <div class="question-box">
            <p><b>Émotion :</b> ${esc(result.emotion || "Non renseignée")}</p>
            <p><b>Intensité :</b> ${esc(result.intensity || "Non renseignée")}</p>
            <p><b>Décision initiale :</b>
              ${esc(answerLabel(mission.initialChoices, result.initial))}
            </p>
            <p><b>Décision après rebondissement :</b>
              ${esc(answerLabel(mission.finalChoices, result.final))}
            </p>
            <p><b>Score de cette mission :</b> ${Number(result.score) || 0} / 100</p>
          </div>
        ` : `
          <p class="muted-text">Réponses masquées par le présentateur.</p>
        `}

        <p><b>Score total :</b> ${Number(player.score) || 0} pts</p>
      </article>
    `;
  }).join("");

  const topThree = missionRanking.slice(0, 3).map(person => `
    <div class="final-vote-row">
      <b>${person.rank}. ${esc(person.firstName)} ${esc(person.lastName)}</b>
      <span>${Number(person.score) || 0} points</span>
    </div>
  `).join("");

  let phaseContent = "";

  if (room.phase === "twist") {
    phaseContent = `
      <div class="twist-box revealed">
        <span>LE REBONDISSEMENT</span>
        <p>${esc(mission.twist)}</p>
      </div>
      <div class="question-box">
        <span>NOUVEAUX CHOIX</span>
        <p>Les participants doivent maintenant choisir une nouvelle réponse adaptée à la situation.</p>
      </div>
    `;
  } else if (room.phase === "correction") {
    phaseContent = `
      <div class="twist-box revealed">
        <span>LE REBONDISSEMENT</span>
        <p>${esc(mission.twist)}</p>
      </div>
      <div class="question-box">
        <span>EXPLICATION PÉDAGOGIQUE</span>
        <p>${esc(mission.explanation)}</p>
        <p><b>Bonne décision initiale :</b>
          ${esc(answerLabel(mission.initialChoices, mission.correctInitial))}
        </p>
        <p><b>Bonne décision finale :</b>
          ${esc(answerLabel(mission.finalChoices, mission.correctFinal))}
        </p>
      </div>
    `;
  } else if (room.phase === "leaderboard") {
    phaseContent = `
      <div class="panel">
        <p class="eyebrow">CLASSEMENT DE LA MISSION</p>
        <h2>TOP 3</h2>
        ${topThree || '<p class="muted-text">Aucun classement disponible.</p>'}
      </div>
    `;
  }

  shell(`
    <section class="dashboard">
      <div class="section-heading">
        <div>
          <p class="eyebrow">
            EMOTIONCOMPASS LIVE · MISSION ${String(index + 1).padStart(2, "0")} / ${total}
          </p>
          <h1>${esc(mission.title)}</h1>
        </div>
        <span class="status-pill"><i></i>${phaseLabels[room.phase] || room.phase}</span>
      </div>

      <div class="escape-progress">
        <div class="escape-progress-label">
          <span>PROGRESSION DE L'EXPÉRIENCE</span>
          <strong>${index + 1} / ${total}</strong>
        </div>
        <div class="escape-progress-track">
          <div class="escape-progress-fill"
            style="width:${((index + 1) / total) * 100}%">
          </div>
        </div>
      </div>

      <article class="scenario-card">
        <div class="escape-mission-header">
          <p class="eyebrow">MISSION ${String(index + 1).padStart(2, "0")}</p>
          <h2>${esc(mission.title)}</h2>
          ${room.phase === "initial" ? `
            <p>Les participants prennent leur première décision.</p>
          ` : ""}
        </div>

        <div class="mission-alert">
          <span class="mission-section-label">CONTEXTE</span>
          <p>${esc(mission.context || "Contexte non disponible.")}</p>
        </div>

        <section class="mission-situation">
          <span class="mission-section-label">SITUATION</span>
          <p>${esc(mission.situation || "Situation non disponible.")}</p>
        </section>

        <div class="escape-objective">
          <span class="mission-section-label">OBJECTIF DE LA MISSION</span>
          <p>${esc(mission.objective || "Objectif non disponible.")}</p>
        </div>

        ${phaseContent}
      </article>

      <div class="panel" style="margin:18px 0">
        <div class="panel-title">
          <div>
            <p class="eyebrow">SUIVI EN TEMPS RÉEL</p>
            <h2>Participants individuels</h2>
          </div>
          <span class="status-pill">${players.length} participant(s)</span>
        </div>

        <p>
          Décisions initiales : ${initialDone}/${players.length}
          · Décisions finales : ${finalDone}/${players.length}
        </p>

        <div class="host-bottom" style="grid-template-columns:repeat(2,minmax(0,1fr))">
          ${participantCards || '<p class="muted-text">En attente des participants...</p>'}
        </div>
      </div>

      <div class="panel host-controls">
        <p class="eyebrow">CONTRÔLE DE L'EXPÉRIENCE</p>

        <button class="secondary-btn full" id="toggle-answers">
          ${showAnswers ? "Masquer les réponses" : "Afficher les réponses individuelles"}
        </button>

        ${room.phase === "initial" ? `
          <button class="primary-btn full" id="reveal-twist">
            Révéler le rebondissement →
          </button>
          <p class="muted-text">
            L'animateur peut continuer sans attendre les participants qui n'ont pas répondu.
          </p>
        ` : ""}

        ${room.phase === "twist" ? `
          <button class="primary-btn full" id="reveal-correction">
            Révéler la correction →
          </button>
        ` : ""}

        ${room.phase === "correction" ? `
          <button class="primary-btn full" id="show-top3">
            Afficher le Top 3 →
          </button>
        ` : ""}

        <button class="primary-btn full" id="next-mission">
          ${index === total - 1 ? "Terminer les 6 missions" : "PASSER AU SCÉNARIO SUIVANT"} →
        </button>
        <p class="muted-text">
          L'animateur peut passer à tout moment, même si des participants n'ont pas répondu.
        </p>

        <p class="notice" id="notice">
          Le présentateur contrôle le déroulement et l'affichage des réponses.
        </p>
      </div>
    </section>
  `);

  document.querySelector("#toggle-answers")?.addEventListener("click", () => {
    showAnswers = !showAnswers;
    renderHostGame();
  });

  document.querySelector("#reveal-twist")?.addEventListener("click", () => {
    hostAction("host:reveal-twist");
  });

  document.querySelector("#reveal-correction")?.addEventListener("click", () => {
    hostAction("host:reveal-correction");
  });

  document.querySelector("#show-top3")?.addEventListener("click", () => {
    hostAction("host:show-top3");
  });

  document.querySelector("#next-mission")?.addEventListener("click", () => {
    hostAction("host:next-mission");
  });
}



/* MANDALA ÉMOTIONNEL COLLECTIF */

function renderCollectiveMandala(answers) {
  const people = answers || [];
  const total = people.length;

  if (!total) {
    return '<p class="muted-text">Aucun participant à représenter.</p>';
  }

  const cx = 400;
  const cy = 400;
  const outerRadius = 325;
  const innerRadius = 125;
  const ringGap = 4;
  const ringWidth = (outerRadius - innerRadius - 5 * ringGap) / 6;

  const emotionCounts = Object.fromEntries(
    emotions.map(emotion => [emotion.name, 0])
  );

  const missionEmotions = people.map(person => {
    return Array.from({ length: 6 }, (_, missionIndex) => {
      const record = person.history?.[missionIndex];
      const emotion = emotions.find(item => item.name === record?.emotion);

      if (emotion) {
        const weight = record.intensity === "Très forte" ? 4
          : record.intensity === "Forte" ? 3
          : record.intensity === "Moyenne" ? 2 : 1;

        emotionCounts[emotion.name] += weight;
      }

      return emotion || null;
    });
  });

  const dominantEmotion = emotions.reduce((best, emotion) =>
    emotionCounts[emotion.name] > emotionCounts[best.name]
      ? emotion
      : best,
    emotions[0]
  );

  function point(radius, angle) {
    const rad = angle * Math.PI / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad)
    };
  }

  function ringSegment(outer, inner, startAngle, endAngle, color) {
    if (total === 1) {
      return `
        <circle cx="${cx}" cy="${cy}"
          r="${(outer + inner) / 2}"
          fill="none"
          stroke="${color}"
          stroke-width="${outer - inner}"
          opacity=".92"/>
      `;
    }

    const a = point(outer, startAngle);
    const b = point(outer, endAngle);
    const c = point(inner, endAngle);
    const d = point(inner, startAngle);
    const large = endAngle - startAngle > 180 ? 1 : 0;

    return `
      <path d="
        M ${a.x} ${a.y}
        A ${outer} ${outer} 0 ${large} 1 ${b.x} ${b.y}
        L ${c.x} ${c.y}
        A ${inner} ${inner} 0 ${large} 0 ${d.x} ${d.y}
        Z"
        fill="${color}"
        fill-opacity=".92"
        stroke="#102523"
        stroke-width="1.5"/>
    `;
  }

  const rings = Array.from({ length: 6 }, (_, missionIndex) => {
    const outer = outerRadius - missionIndex * (ringWidth + ringGap);
    const inner = outer - ringWidth;

    return people.map((person, personIndex) => {
      const startAngle = -90 + personIndex * 360 / total;
      const endAngle = -90 + (personIndex + 1) * 360 / total;
      const emotion = missionEmotions[personIndex][missionIndex];
      const color = emotion ? emotion.color : "#344B47";

      return `
        <g class="collective-sector"
          style="animation-delay:${(missionIndex * 0.12) + (personIndex * 0.025)}s">
          <title>
            ${esc(person.firstName || "Participant")}
            ${esc(person.lastName || "")}
            — Mission ${missionIndex + 1} :
            ${esc(emotion?.name || "Aucune émotion renseignée")}
          </title>
          ${ringSegment(outer, inner, startAngle, endAngle, color)}
        </g>
      `;
    }).join("");
  }).join("");

  const participantLegend = people.map((person, index) => {
    const emotionDots = missionEmotions[index].map((emotion, missionIndex) => `
      <span
        title="Mission ${missionIndex + 1} : ${esc(emotion?.name || "Non renseignée")}"
        style="
          display:inline-block;
          width:13px;
          height:13px;
          border-radius:50%;
          margin:0 3px;
          background:${emotion ? emotion.color : "#344B47"};
          border:1px solid rgba(255,255,255,.25);
        ">
      </span>
    `).join("");

    return `
      <div class="mandala-person-row">
        <span class="mandala-person-name">
          ${esc(`${person.firstName || ""} ${person.lastName || ""}`.trim() || "Participant")}
        </span>
        <span class="mandala-person-emotions">${emotionDots}</span>
      </div>
    `;
  }).join("");

  const emotionLegend = emotions.map(emotion => {
    const count = emotionCounts[emotion.name];

    return `
      <span class="mandala-emotion-key">
        <i style="background:${emotion.color}"></i>
        ${esc(emotion.name)}
        <small>${count}</small>
      </span>
    `;
  }).join("");

  return `
    <div class="collective-mandala-art">
      <svg viewBox="0 0 800 800"
        role="img"
        aria-label="Mandala collectif : six anneaux représentant les émotions des ${total} participants sur les six missions">

        <defs>
          <filter id="collectiveGlow">
            <feGaussianBlur stdDeviation="5" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        <circle cx="400" cy="400" r="345"
          fill="none"
          stroke="#F5C75E"
          stroke-opacity=".45"
          stroke-width="2"/>

        ${rings}

        <circle cx="400" cy="400" r="119"
          fill="#102523"
          stroke="#F5C75E"
          stroke-width="2.5"
          filter="url(#collectiveGlow)"/>

        <circle cx="400" cy="400" r="105"
          fill="none"
          stroke="${dominantEmotion.color}"
          stroke-width="3"
          stroke-opacity=".85"/>

        <text x="400" y="355"
          text-anchor="middle"
          fill="#EDF1EB"
          font-size="15"
          letter-spacing="3">ÉMOTION</text>

        <text x="400" y="395"
          text-anchor="middle"
          fill="${dominantEmotion.color}"
          font-size="24"
          font-weight="bold">${esc(dominantEmotion.name.toUpperCase())}</text>

        <text x="400" y="430"
          text-anchor="middle"
          fill="#F5C75E"
          font-size="13"
          letter-spacing="2">DOMINANTE</text>

        <text x="400" y="457"
          text-anchor="middle"
          fill="#EDF1EB"
          font-size="12">DU GROUPE</text>
      </svg>
    </div>

    <div class="mandala-explanation">
      <p class="mandala-subtitle">
        LES 6 ANNEAUX REPRÉSENTENT LES 6 MISSIONS
      </p>
      <p class="muted-text">
        Chaque part représente un participant. Sa position reste identique
        sur les six anneaux pour suivre son parcours émotionnel.
        Une couleur correspond à une émotion.
      </p>

      <div class="mandala-emotion-legend">
        ${emotionLegend}
      </div>

      <h3 class="mandala-list-title">LE PARCOURS ÉMOTIONNEL DE CHACUN</h3>
      <div class="mandala-people-list">
        ${participantLegend}
      </div>
    </div>

    <p class="collective-count">
      ${total} PARTICIPANT${total > 1 ? "S" : ""}
      · 6 MISSIONS
      · UNE EXPÉRIENCE COLLECTIVE
    </p>
  `;
}

function renderFinaleHost() {
  const players = currentRoom.players || [];
  const answerById = new Map(
    (currentRoom.answers || []).map(person => [person.id, person])
  );

  // Tous les participants enregistrés sont inclus,
  // même s'ils sont déconnectés ou n'ont pas terminé les missions.
  const answers = players.map(person => {
    const details = answerById.get(person.id) || {};
    return {
      ...person,
      ...details,
      history: details.history || {}
    };
  });

  const ranking = currentRoom.ranking || [];
  const collectiveMandala = renderCollectiveMandala(answers);

  const rankingRows = ranking.map(person => `
    <div class="final-vote-row">
      <b>${person.rank}. ${esc(person.firstName)} ${esc(person.lastName)}</b>
      <span>${Number(person.score) || 0} points</span>
    </div>
  `).join("");

  shell(`
    <section class="dashboard finale-screen">
      <p class="eyebrow">GRANDE FINALE · EMOTIONCOMPASS LIVE</p>
      <h1>Expérience terminée.</h1>

      <p class="intro">
        Merci à tous les participants. Vous avez parcouru les six missions.
      </p>

      <section class="panel">
        <p class="eyebrow">CLASSEMENT FINAL</p>
        <h2>TOP 3</h2>
        ${rankingRows || '<p class="muted-text">Aucun classement disponible.</p>'}
      </section>

      <section class="mandala-section">
        <p class="eyebrow">VOTRE EMPREINTE ÉMOTIONNELLE COLLECTIVE</p>
        <h2>Des émotions différentes. Une seule œuvre.</h2>
        <p class="muted-text">
          Chaque secteur représente un participant. Sa couleur reflète
          l'émotion dominante déclarée pendant les six missions.
          Chaque personne fait partie de cette création collective.
        </p>
        ${collectiveMandala}
        <p class="muted-text">
          Cette représentation illustre les émotions déclarées.
          Elle ne constitue ni un diagnostic ni un classement.
        </p>
      </section>

      <div class="panel">
        <p class="eyebrow">BILAN DE L'EXPÉRIENCE</p>
        <h2>6 missions parcourues</h2>
        <p>
          Empathie · Gestion du stress · Communication · Résilience ·
          Leadership · Coopération
        </p>
        <p class="muted-text">
          Chaque décision est une occasion de mieux comprendre ses réactions
          et d'améliorer sa communication.
        </p>
      </div>

      <div class="closing-message">
        <p class="eyebrow">EMOTIONCOMPASS</p>
        <h2>Understand emotions.<br><em>Transform decisions.</em></h2>
        <p>“The way we manage emotions determines the way we work together.”</p>
        <button class="secondary-btn full" id="back-home">
          Retour à l’accueil
        </button>
      </div>
    </section>
  `);

  document.querySelector("#back-home")?.addEventListener("click", () => {
    location.href = "/";
  });
}


/* PARTICIPANT */

function applyParticipantSession(response, firstName, lastName, code) {
  roomCode = code;
  selfPlayer = response.self;
  currentRoom = response.room;

  currentPlayer = currentRoom.players?.find(
    player => player.id === response.playerId
  ) || {
    id: response.playerId,
    firstName,
    lastName
  };

  if (response.token) {
    localStorage.setItem(`emotioncompass-player-${code}`, response.token);
  }

  localStorage.setItem(
    `emotioncompass-player-name-${code}`,
    JSON.stringify({ firstName, lastName })
  );

  playerMode = true;
  participantJoinPending = false;
  lastPlayerView = '';

  history.replaceState({}, '', `/?join=${code}`);

  renderPlayer();

  if (currentRoom.started) {
    renderPlayerGame();
  }
}

function reconnectParticipant() {
  if (participantJoinPending || !roomCode || !currentPlayer) return;

  const code = roomCode;
  const firstName = currentPlayer.firstName;
  const lastName = currentPlayer.lastName;
  const savedToken = localStorage.getItem(`emotioncompass-player-${code}`);

  if (!savedToken || !firstName || !lastName) return;

  participantJoinPending = true;

  socket.emit('room:join', {
    code,
    firstName,
    lastName,
    token: savedToken
  }, response => {
    if (!response?.ok) {
      participantJoinPending = false;
      notify(response?.error || 'Reconnexion impossible.');
      return;
    }

    applyParticipantSession(response, firstName, lastName, code);
    notify('Connexion rétablie ! Tu peux continuer.');
  });
}

function joinRoom() {
  const code = document.querySelector('#join-code').value.trim().toUpperCase();
  const firstName = document.querySelector('#first-name').value.trim();
  const lastName = document.querySelector('#last-name').value.trim();

  if (!code || !firstName || !lastName) {
    return notify('Veuillez remplir le code, le prénom et le nom.');
  }

  if (participantJoinPending) return;

  const savedToken = localStorage.getItem(`emotioncompass-player-${code}`);

  participantJoinPending = true;
  notify('Connexion à la salle...');

  socket.emit('room:join', {
    code,
    firstName,
    lastName,
    token: savedToken || undefined
  }, response => {
    if (!response?.ok) {
      participantJoinPending = false;
      return notify(response?.error || 'Connexion impossible.');
    }

    applyParticipantSession(response, firstName, lastName, code);
  });
}

function renderPlayer() {
  shell(`
    <section class="player-screen">
      <p class="eyebrow">PARTICIPATION INDIVIDUELLE</p>
      <h1>Bienvenue, <em>${esc(currentPlayer.firstName)}.</em></h1>
      <p class="intro">
        ${esc(currentPlayer.firstName)} ${esc(currentPlayer.lastName)}
      </p>
      <div id="player-game"></div>
    </section>
  `);

  renderIntroPlayer();
}

function renderIntroPlayer() {
  const target = document.querySelector('#player-game');
  if (!target) return;

  target.innerHTML = `
    <article class="player-scenario intro-waiting">
      <div class="waiting-symbol">✦</div>
      <p class="eyebrow">INTRODUCTION EN COURS</p>
      <h2>Préparez-vous à vivre l'expérience.</h2>
      <p>Observez le vidéoprojecteur et découvrez l'univers des six émotions.</p>
      <div class="waiting-line"></div>
      <p class="muted-text">Les six missions commenceront bientôt.</p>
      <span class="waiting-status">EN ATTENTE DU LANCEMENT</span>
    </article>
  `;
}



function renderPlayerGame() {
  const room = currentRoom;
  if (!room) return;

  const target = document.querySelector("#player-game");
  if (!target) return;

  const index = room.missionIndex;
  const total = room.missionCount || 6;
  const phase = room.phase;
  const mission = room.mission;
  const result = selfPlayer?.result || {};

  const initialSubmitted = result.initial !== null && result.initial !== undefined;
  const finalSubmitted = result.final !== null && result.final !== undefined;

  const viewKey = [
    index,
    phase,
    initialSubmitted,
    finalSubmitted
  ].join(":");

  if (viewKey === lastPlayerView) return;
  lastPlayerView = viewKey;

  if (phase === "finished") {
    target.innerHTML = `
      <article class="player-scenario">
        <p class="eyebrow">MISSION ACCOMPLIE</p>
        <h2>Expérience terminée !</h2>
        <p>Bravo ! Tu as parcouru les six missions d'EmotionCompass Live.</p>
        <div class="question-box">
          <h3>Ton score final</h3>
          <strong>${Number(selfPlayer?.totalScore) || 0} points</strong>
        </div>
        <h3>Understand emotions. Transform decisions.</h3>
      </article>
    `;
    return;
  }

  if (!mission) {
    target.innerHTML = `
      <article class="player-scenario">
        <p class="eyebrow">EMOTIONCOMPASS LIVE</p>
        <h2>En attente de la mission...</h2>
        <p>Le présentateur prépare la suite de l'expérience.</p>
      </article>
    `;
    return;
  }

  const choices = phase === "twist"
    ? mission.finalChoices
    : mission.initialChoices;

  const isFinal = phase === "twist";
  const alreadySubmitted = isFinal ? finalSubmitted : initialSubmitted;

  if (phase === "correction" || phase === "leaderboard") {
    target.innerHTML = `
      <article class="player-scenario">
        <div class="scenario-progress">
          <span>MISSION ${String(index + 1).padStart(2, "0")} / ${total}</span>
          <span>CORRECTION</span>
        </div>

        <div class="escape-mission-header">
          <p class="eyebrow">DÉBRIEFING DE LA MISSION</p>
          <h2>${esc(mission.title)}</h2>
        </div>

        <div class="twist-box revealed">
          <span>LE REBONDISSEMENT</span>
          <p>${esc(mission.twist)}</p>
        </div>

        <div class="question-box">
          <h3>Comprendre la bonne décision</h3>
          <p>${esc(mission.explanation)}</p>
          <p><b>Décision initiale recommandée :</b></p>
          <p>${esc(answerLabel(mission.initialChoices, mission.correctInitial))}</p>
          <p><b>Décision finale recommandée :</b></p>
          <p>${esc(answerLabel(mission.finalChoices, mission.correctFinal))}</p>
        </div>

        <div class="question-box">
          <h3>Ton résultat</h3>
          <p>Émotion : ${esc(result.emotion || "Non renseignée")}</p>
          <p>Intensité : ${esc(result.intensity || "Non renseignée")}</p>
          <p>Score de cette mission : ${Number(result.score) || 0} / 100</p>
          <p>Score total : ${Number(selfPlayer?.totalScore) || 0} points</p>
        </div>

        <p class="notice">
          Attends que le présentateur lance la prochaine mission.
        </p>
      </article>
    `;
    return;
  }

  if (phase !== "initial" && phase !== "twist") {
    target.innerHTML = `
      <article class="player-scenario">
        <h2>En attente du présentateur...</h2>
      </article>
    `;
    return;
  }

  let selectedChoice = null;

  target.innerHTML = `
    <article class="player-scenario">
      <div class="scenario-progress">
        <span>MISSION ${String(index + 1).padStart(2, "0")} / ${total}</span>
        <span>${isFinal ? "PHASE 02 · NOUVELLE DÉCISION" : "PHASE 01 · DÉCISION INITIALE"}</span>
      </div>

      <div class="escape-progress">
        <div class="escape-progress-label">
          <span>PROGRESSION DE L'EXPÉRIENCE</span>
          <strong>${index + 1} / ${total}</strong>
        </div>
        <div class="escape-progress-track">
          <div class="escape-progress-fill"
            style="width:${((index + 1) / total) * 100}%"></div>
        </div>
      </div>

      <div class="mission-alert">
        <span>✦ ALERTE · MISSION ${String(index + 1).padStart(2, "0")}</span>
        <p>${esc(mission.context || "SITUATION PROFESSIONNELLE")}</p>
      </div>

      <div class="escape-mission-header">
        <p class="eyebrow">EMOTIONCOMPASS · MISSION ${index + 1}</p>
        <h2>${esc(mission.title)}</h2>
        <div class="escape-mission-meta">
          <span>MISSION ${index + 1} / ${total}</span>
          <span>PARTICIPATION INDIVIDUELLE</span>
        </div>
      </div>

      <section class="mission-situation">
        <span class="mission-section-label">01 · LE SCÉNARIO</span>
        <p>${esc(mission.situation || "Lis attentivement la situation avant de prendre ta décision.")}</p>
      </section>

      <section class="escape-objective">
        <span class="mission-section-label">02 · TON OBJECTIF</span>
        <p>${esc(mission.objective || "Analyse la situation et choisis la réaction la plus adaptée.")}</p>
      </section>

      ${isFinal ? `
        <div class="twist-box revealed">
          <span>⚡ NOUVEAU REBONDISSEMENT</span>
          <p>${esc(mission.twist)}</p>
        </div>
        <div class="question-box">
          <strong>La situation a changé.</strong>
          <p>Choisis une nouvelle réponse adaptée à ce rebondissement.</p>
        </div>
      ` : `
        <div class="question-box">
          <strong>Observe la situation.</strong>
          <p>Quelle émotion ressens-tu et quelle décision prendrais-tu ?</p>
        </div>
      `}

      ${!isFinal ? `
        <p class="eyebrow">01 · RADAR ÉMOTIONNEL</p>
        <p>Quelle émotion domine dans cette situation ?</p>

        <div class="emotion-choice-grid">
          ${emotions.map(emotion => `
            <button class="emotion-choice ${selectedEmotion === emotion.name ? "selected" : ""}"
              data-emotion="${esc(emotion.name)}"
              style="--emotion-color:${emotion.color}">
              <span>${emotion.icon}</span>
              <small>${esc(emotion.name)}</small>
            </button>
          `).join("")}
        </div>

        <p class="eyebrow">02 · INTENSITÉ</p>
        <div class="intensity-list">
          ${["Faible", "Moyenne", "Forte", "Très forte"].map(value => `
            <button class="intensity-choice ${selectedIntensity === value ? "selected" : ""}"
              data-intensity="${value}">${value}</button>
          `).join("")}
        </div>
      ` : `
        <div class="question-box">
          <p><b>Ton émotion précédente :</b> ${esc(result.emotion || "Non renseignée")}</p>
          <p><b>Intensité :</b> ${esc(result.intensity || "Non renseignée")}</p>
        </div>
      `}

      <p class="eyebrow">${isFinal ? "03" : "03"} · TON CHOIX</p>
      <p>Choisis une seule réponse.</p>

      <div class="action-cards" id="mission-options">
        ${(choices || []).map((choice, i) => `
          <button class="action-card" data-mission-choice="${i}">
            <span>${String.fromCharCode(65 + i)}</span>
            <strong>${esc(choice)}</strong>
          </button>
        `).join("")}
      </div>

      ${alreadySubmitted ? `
        <div class="question-box">
          <h3>Réponse enregistrée !</h3>
          <p>Merci. Attends maintenant la suite de la mission.</p>
        </div>
      ` : `
        <button class="primary-btn full" id="submit-decision">
          ${isFinal ? "Valider ma décision finale" : "Valider ma décision initiale"} →
        </button>
      `}

      <p class="notice" id="notice">
        ${alreadySubmitted
          ? "Ta réponse a été enregistrée."
          : "Choisis une réponse pour continuer."}
      </p>
    </article>
  `;

  if (alreadySubmitted) return;

  document.querySelectorAll("[data-emotion]").forEach(button => {
    button.onclick = () => {
      selectedEmotion = button.dataset.emotion;
      document.querySelectorAll("[data-emotion]").forEach(item => {
        item.classList.toggle("selected", item.dataset.emotion === selectedEmotion);
      });
    };
  });

  document.querySelectorAll("[data-intensity]").forEach(button => {
    button.onclick = () => {
      selectedIntensity = button.dataset.intensity;
      document.querySelectorAll("[data-intensity]").forEach(item => {
        item.classList.toggle("selected", item.dataset.intensity === selectedIntensity);
      });
    };
  });

  document.querySelectorAll("[data-mission-choice]").forEach(button => {
    button.onclick = () => {
      selectedChoice = Number(button.dataset.missionChoice);

      document.querySelectorAll("[data-mission-choice]").forEach(item => {
        item.classList.toggle(
          "selected",
          Number(item.dataset.missionChoice) === selectedChoice
        );
      });
    };
  });

  document.querySelector("#submit-decision")?.addEventListener("click", () => {
    if (!Number.isInteger(selectedChoice) || selectedChoice < 0 || selectedChoice > 3) {
      return notify("Choisis une réponse avant de valider.");
    }

    const submitButton = document.querySelector("#submit-decision");
    if (!submitButton) return;

    submitButton.disabled = true;
    submitButton.textContent = "Validation en cours...";

    const data = {
      code: roomCode,
      stage: isFinal ? "final" : "initial",
      choiceIndex: selectedChoice
    };

    if (!isFinal) {
      data.emotion = selectedEmotion;
      data.intensity = selectedIntensity;
    }

    socket.emit("decision:submit", data, response => {
      if (!response?.ok) {
        submitButton.disabled = false;
        submitButton.textContent = isFinal
          ? "Valider ma décision finale →"
          : "Valider ma décision initiale →";
        return notify(response?.error || "Impossible d'enregistrer ta réponse.");
      }

      notify("Ta réponse a bien été enregistrée !");
      sound(660);
    });
  });
}


/* SYNCHRONISATION EN DIRECT */

socket.on('room:update', payload => {
  const room = payload?.room || payload;
  currentRoom = room;

  if (playerMode) {
    selfPlayer = payload?.self || selfPlayer;
    if (room.started) {
      renderPlayerGame();
    } else {
      renderIntroPlayer();
    }
    return;
  }

  if (room.started) {
    renderHostGame();
  } else {
    updateHost(room);
  }
});

socket.on('room:closed', () => {
  alert('La salle a été fermée par le présentateur.');
  location.href = '/';
});

/* INITIALISATION */

const participantJoinCode = new URLSearchParams(location.search).get('join');

if (participantJoinCode) {
  renderHome();

  const code = participantJoinCode.trim().toUpperCase();
  const savedToken = localStorage.getItem(`emotioncompass-player-${code}`);
  const savedIdentity = localStorage.getItem(`emotioncompass-player-name-${code}`);

  if (savedToken && savedIdentity) {
    try {
      const identity = JSON.parse(savedIdentity);

      if (identity.firstName && identity.lastName) {
        document.querySelector('#first-name').value = identity.firstName;
        document.querySelector('#last-name').value = identity.lastName;
        joinRoom();
      }
    } catch (error) {
      console.error('[EmotionCompass] Identité sauvegardée invalide.', error);
    }
  }
} else {
  renderOpening();
}
