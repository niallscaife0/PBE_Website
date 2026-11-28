// Extracted from Interaction/index.html, blob 81eb996e41f1d425b766981637e077224e0f7532.
// Original fixed-point equations retained. Adapter adds reset, input, and settling threshold (1 px and 1/16 px/frame).
const W = 640, H = 480;   // résolution VGA
const N = 16;             // nombre de points (grille 4×4)
const Q = 8;              // virgule fixe Q8 : 1 pixel = 256 unités
const F = 12;             // les réglages sont des fractions sur 4096 (décalage de 12 bits)
const ESPACE = 96;        // écart de la grille au repos (px)
const TAILLE = 5;         // taille d'un point (px), décision figée
const ECHOS = 3;          // échos du sillage
const RAYON_ORB = 70;     // orbite de la nuée autour du geste (px)
const AMPL_PRESENCE = 40; // orbite des points en Présence (px)
const PAS_KEY = 4;        // déplacement de la cible par trame (boutons)

/* ---------- État des 16 points (tableaux d'entiers, comme en C) ---------- */
const hx = new Int32Array(N), hy = new Int32Array(N);
const px = new Int32Array(N), py = new Int32Array(N);
const vx = new Int32Array(N), vy = new Int32Array(N);
for (let i = 0; i < N; i++) {
  hx[i] = (W / 2 - ESPACE * 3 / 2 + (i & 3) * ESPACE) << Q;
  hy[i] = (H / 2 - ESPACE * 3 / 2 + (i >> 2) * ESPACE) << Q;
  px[i] = hx[i]; py[i] = hy[i];
}
const sX = new Int32Array(N * ECHOS), sY = new Int32Array(N * ECHOS);
for (let i = 0; i < N; i++) for (let k = 0; k < ECHOS; k++) { sX[i * ECHOS + k] = hx[i] >> Q; sY[i * ECHOS + k] = hy[i] >> Q; }

/* Table de sinus (ROM), 64 valeurs en Q8, calculée une fois au démarrage */
const SIN = new Int32Array(64);
for (let k = 0; k < 64; k++) SIN[k] = Math.round(Math.sin(k * 2 * Math.PI / 64) * 256);

const borne = (v, m) => (v > m ? m : (v < -m ? -m : v));

/* ---------- Les deux axes perçus (0 à 256, comme deux potentiomètres) ---------- */
const axes = [110, 150];  // [calme → vif, épars → uni]

/* ---------- Réglages de chaque comportement ----------
   axe 0 = calme ↔ vif, axe 1 = épars ↔ uni.
   lo = valeur à gauche / en bas du pavé, hi = valeur à droite / en haut. */
const pct = v => (v * 100 / 4096).toFixed(1).replace(".", ",") + " %";
const REGLAGES = {
  0: [],
  1: [ // Trouble
    { cle: "force",   nom: "Force",      sous: "du geste",          axe: 0, lo: 256, hi: 1024, min: 0,  max: 2048, fmt: pct },
    { cle: "amorti",  nom: "Amorti",     sous: "perte par trame",   axe: 0, lo: 600, hi: 260,  min: 32, max: 1024, fmt: pct },
    { cle: "raideur", nom: "Raideur",    sous: "rappel vers la grille", axe: 1, lo: 96, hi: 640, min: 16, max: 1024, fmt: pct },
    { cle: "rayon",   nom: "Rayon",      sous: "zone d’influence",  axe: 1, lo: 160, hi: 80,   min: 32, max: 256,  fmt: v => v + " px" }
  ],
  2: [ // Envol
    { cle: "lecture",   nom: "Lecture",    sous: "temps pour suivre le geste", axe: 0, lo: 48, hi: 384, min: 16, max: 1024,
      fmt: v => (4096 / v / 60).toFixed(2).replace(".", ",") + " s" },
    { cle: "vitesse",   nom: "Vitesse",    sous: "plafond de vol",   axe: 0, lo: 160, hi: 900, min: 64, max: 1536, fmt: v => Math.round(v * 60 / 256) + " px/s" },
    { cle: "battement", nom: "Battement",  sous: "ondulation propre", axe: 0, lo: 128, hi: 512, min: 0, max: 1024, fmt: pct },
    { cle: "cohesion",  nom: "Cohésion",   sous: "attrait du groupe", axe: 1, lo: 2,   hi: 48,  min: 0,  max: 128,  fmt: pct },
    { cle: "ecart",     nom: "Écart",      sous: "entre voisins",     axe: 1, lo: 28,  hi: 8,   min: 4,  max: 48,   fmt: v => v + " px" },
    { cle: "ruban",     nom: "Ruban",      sous: "retard entre oiseaux", axe: 1, lo: 4, hi: 1,  min: 0,  max: 6,    fmt: v => v + " pas" }
  ],
  3: [ // Présence
    { cle: "tempo", nom: "Tempo", sous: "durée d’un tour", axe: 0, lo: 64, hi: 320, min: 32, max: 1024,
      fmt: v => (64 * 256 / v / 60).toFixed(1).replace(".", ",") + " s" }
  ]
};
// Valeurs courantes et réglages forcés à la main dans l'atelier
const val = {}, manuel = {};
for (const m in REGLAGES) { val[m] = {}; manuel[m] = {}; }

// Interpolation entière entre les deux bornes selon la position de l'axe
function calculerReglages() {
  for (const m in REGLAGES) {
    for (const r of REGLAGES[m]) {
      if (!manuel[m][r.cle]) val[m][r.cle] = r.lo + (((r.hi - r.lo) * axes[r.axe]) >> 8);
    }
  }
}

/* ---------- Entrée ---------- */
let tx = W / 2, ty = H / 2, cibleActive = false, entree = "pointeur";
let csx = (W / 2) << Q, csy = (H / 2) << Q;   // cible lissée (Q8)
let keyGauche = false, keyDroite = false;
let mode = 1, image = 0, phasePresence = 0;
const opt = { traces: false, cible: false };

/* ---------- Physique : une trame (60 fois par seconde) ---------- */
function pas() {
  if (keyGauche || keyDroite) {
    tx = Math.max(0, Math.min(W - 1, tx + (keyDroite ? PAS_KEY : 0) - (keyGauche ? PAS_KEY : 0)));
    cibleActive = true; entree = "boutons";
  }
  const txq = tx << Q, tyq = ty << Q;
  const R = val[mode];

  // Envol : le geste est lu lentement (filtre passe-bas) puis centre et vitesse moyenne de la nuée
  let cX = 0, cY = 0, mVX = 0, mVY = 0;
  if (mode === 2) {
    if (cibleActive) {
      csx += ((txq - csx) * R.lecture) >> F;
      csy += ((tyq - csy) * R.lecture) >> F;
    }
    for (let j = 0; j < N; j++) { cX += px[j]; cY += py[j]; mVX += vx[j]; mVY += vy[j]; }
    cX >>= 4; cY >>= 4; mVX >>= 4; mVY >>= 4;   // ÷16 = N
  }
  if (mode === 3) phasePresence += R.tempo;

  for (let i = 0; i < N; i++) {
    let ax = 0, ay = 0, amorti = 512;   // amorti par défaut : 1/8 de la vitesse par trame

    if (mode === 0) {
      // Repos : ressort vers la grille, aucune entrée lue
      ax = ((hx[i] - px[i]) * 256) >> F;
      ay = ((hy[i] - py[i]) * 256) >> F;

    } else if (mode === 1) {
      // Trouble : ressort vers la grille + répulsion par le geste
      ax = ((hx[i] - px[i]) * R.raideur) >> F;
      ay = ((hy[i] - py[i]) * R.raideur) >> F;
      if (cibleActive) {
        const dx = (px[i] >> Q) - tx, dy = (py[i] >> Q) - ty;
        const d = Math.abs(dx) + Math.abs(dy);          // distance de Manhattan
        if (d < R.rayon) {
          const f = R.rayon - d;
          ax += (dx * f * R.force) >> F;
          ay += (dy * f * R.force) >> F;
        }
      }
      amorti = R.amorti;

    } else if (mode === 2) {
      // Envol : chaque oiseau vise un point d'une orbite autour du geste lissé
      const ph = ((image >> 2) - i * R.ruban) & 63;
      const visX = csx + SIN[ph] * RAYON_ORB;
      const visY = csy + SIN[(ph + 16) & 63] * (RAYON_ORB >> 1);
      const vouluX = borne((visX - px[i]) >> 5, R.vitesse);
      const vouluY = borne((visY - py[i]) >> 5, R.vitesse);
      ax = (vouluX - vx[i]) >> 5;                        // virage progressif
      ay = (vouluY - vy[i]) >> 5;
      ax += ((cX - px[i]) * R.cohesion) >> F;            // cohésion
      ay += ((cY - py[i]) * R.cohesion) >> F;
      ax += (mVX - vx[i]) >> 5;                          // alignement
      ay += (mVY - vy[i]) >> 5;
      const av = (i + 1) & 15, ar = (i + 15) & 15;       // séparation avec les deux voisins
      let ex = px[i] - px[av], ey = py[i] - py[av];
      if (((Math.abs(ex) + Math.abs(ey)) >> Q) < R.ecart) { ax += ex >> 6; ay += ey >> 6; }
      ex = px[i] - px[ar]; ey = py[i] - py[ar];
      if (((Math.abs(ex) + Math.abs(ey)) >> Q) < R.ecart) { ax += ex >> 6; ay += ey >> 6; }
      ay += (SIN[(image + i * 11) & 63] * R.battement) >> F;  // battement propre
      amorti = 32;                                       // en vol : presque pas de frein

    } else {
      // Présence : entrée ignorée, orbites lues dans la table de sinus
      const ph = ((phasePresence >> 8) + i * 4) & 63;
      const ancreX = hx[i] + SIN[ph] * AMPL_PRESENCE;
      const ancreY = hy[i] + SIN[(ph + 16) & 63] * AMPL_PRESENCE;
      ax = ((ancreX - px[i]) * 256) >> F;
      ay = ((ancreY - py[i]) * 256) >> F;
    }

    vx[i] += ax; vx[i] -= (vx[i] * amorti) >> F;
    vy[i] += ay; vy[i] -= (vy[i] * amorti) >> F;
    px[i] += vx[i]; py[i] += vy[i];

    if (px[i] < 0) { px[i] = 0; vx[i] = 0; }
    if (px[i] > (W - 1) << Q) { px[i] = (W - 1) << Q; vx[i] = 0; }
    if (py[i] < 0) { py[i] = 0; vy[i] = 0; }
    if (py[i] > (H - 1) << Q) { py[i] = (H - 1) << Q; vy[i] = 0; }
  }

  if (image % 6 === 0) {   // sillage : chaque écho prend la place du précédent
    for (let i = 0; i < N; i++) {
      const b = i * ECHOS;
      for (let k = ECHOS - 1; k > 0; k--) { sX[b + k] = sX[b + k - 1]; sY[b + k] = sY[b + k - 1]; }
      sX[b] = px[i] >> Q; sY[b] = py[i] >> Q;
    }
  }
}


calculerReglages();
export function reset(){px.set(hx);py.set(hy);vx.fill(0);vy.fill(0);cibleActive=false;image=0;phasePresence=0;csx=W/2<<Q;csy=H/2<<Q;for(let i=0;i<N;i++)for(let k=0;k<ECHOS;k++){sX[i*ECHOS+k]=hx[i]>>Q;sY[i*ECHOS+k]=hy[i]>>Q;}}
export function input(x,y,active){tx=Math.max(0,Math.min(W-1,Math.round(x)));ty=Math.max(0,Math.min(H-1,Math.round(y)));cibleActive=!!active;}
export function step(){pas();image++;if(mode===1&&!cibleActive){for(let i=0;i<N;i++){if(Math.abs(px[i]-hx[i])<=Q*16&&Math.abs(py[i]-hy[i])<=Q*16&&Math.abs(vx[i])<=16&&Math.abs(vy[i])<=16){px[i]=hx[i];py[i]=hy[i];vx[i]=vy[i]=0;}}}}
export function settled(){return px.every((x,i)=>x===hx[i]&&py[i]===hy[i]&&vx[i]===0&&vy[i]===0);}
export function points(){return Array.from({length:N},(_,i)=>[px[i]>>Q,py[i]>>Q]);}
export function draw(ctx){ctx.fillStyle="#000";ctx.fillRect(0,0,W,H);ctx.fillStyle="#00ff00";for(const [x,y] of points())ctx.fillRect(x-2,y-2,TAILLE,TAILLE);}
