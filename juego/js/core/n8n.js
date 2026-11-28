// CELLBOUND Alerta (Hackathon EduTech 2026): conecta el EXAMEN DE LA ISLA con el workflow de n8n.
// Construido durante el evento (28 nov 2026). Al terminar cada examen envía el resultado a n8n, que:
//   1) responde la dificultad de la siguiente isla (facil / normal / dificil) → dificultad adaptativa;
//   2) si el desempeño es < 50 %, envía una alerta por correo al docente (con PRIORIDAD ALTA si el
//      estudiante está en riesgo según el dataset sintético).
// Privacidad: solo se envía el código EST-### del estudiante, nunca su nombre ni su correo.
// Si n8n no responde, el juego sigue con la dificultad normal: el estudiante nunca queda bloqueado.
(function (CB) {
  const LS_EST = 'cb_n8n_estudiante', LS_URL = 'cb_n8n_webhook', LS_ADAPT = 'cb_n8n_dificultad';
  const DEFAULT_URL = 'http://localhost:5678/webhook/cellbound-resultado';
  const FACTOR = { facil: 0.75, normal: 1, dificil: 1.2 };
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento: seguimos igual */ } }
  };
  const norm = (s) => {
    const m = String(s || '').toUpperCase().match(/EST-?(\d{1,3})/);
    return m ? 'EST-' + m[1].padStart(3, '0') : null;
  };

  // Permite preparar la demo por URL: index.html?est=EST-127&webhook=http://localhost:5678/webhook/cellbound-resultado
  try {
    const q = new URLSearchParams(location.search);
    if (norm(q.get('est'))) ls.set(LS_EST, norm(q.get('est')));
    if (/^https?:\/\//.test(q.get('webhook') || '')) ls.set(LS_URL, q.get('webhook'));
  } catch (e) { /* sin location (tests) */ }

  const N8N = {
    status: '', // texto que muestra la pantalla de resultado del examen
    webhook() { return ls.get(LS_URL) || DEFAULT_URL; },
    dificultad() { const d = ls.get(LS_ADAPT); return FACTOR[d] ? d : 'normal'; },
    factor() { return FACTOR[this.dificultad()]; },
    estudiante() {
      let est = norm(ls.get(LS_EST));
      if (!est && typeof prompt === 'function') {
        est = norm(prompt('Código del estudiante (por ejemplo EST-127). Solo se envía el código, nunca tu nombre:', 'EST-'));
        if (est) ls.set(LS_EST, est);
      }
      return est;
    },
    // r: { isla, tema, correctas, total, muertes }
    report(r) {
      const est = this.estudiante();
      if (!est) { this.status = 'Sin código EST-###: el resultado no se envió al docente.'; return Promise.resolve(null); }
      this.status = 'Enviando el resultado al docente…';
      const body = { estudiante: est, isla: r.isla, tema: r.tema, quiz_correctas: r.correctas, quiz_total: r.total, muertes: r.muertes || 0, origen: 'juego' };
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = ctl ? setTimeout(() => ctl.abort(), 6000) : null;
      return fetch(this.webhook(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
        .then((res) => res.json())
        .then((j) => {
          const d = FACTOR[j && j.siguiente_dificultad] ? j.siguiente_dificultad : 'normal';
          ls.set(LS_ADAPT, d);
          this.status = (j && j.en_riesgo ? '📧 Tu profe recibió un aviso para ayudarte con este tema. ' : '✔ Resultado enviado a tu profe. ') + 'Siguiente isla: ' + d.toUpperCase();
          return j;
        })
        .catch(() => { this.status = 'Sin conexión con el aula: sigues en dificultad normal.'; return null; })
        .finally(() => { if (timer) clearTimeout(timer); });
    }
  };

  // Dificultad adaptativa: escala la dificultad base de cada etapa según la última respuesta de n8n.
  // El tutorial (isla 0) no se toca.
  const base = CB.stageDifficulty;
  if (typeof base === 'function') {
    CB.stageDifficulty = (id) => {
      const d = base(id), isl = CB.islandOf && CB.islandOf(id);
      if (!isl || isl.id === 0) return d;
      return Math.max(0, Math.min(1, d * N8N.factor()));
    };
  }

  CB.N8N = N8N;
})(window.CB);
