/*
 * CELLBOUND - Módulo de quiz educativo + envío a n8n
 * Uso dentro del juego (al terminar una isla/nivel):
 *
 *   CellboundQuiz.mostrar({ estudiante: "EST-045", isla: 2, muertes: 7 })
 *     .then(r => { // r.siguiente_dificultad: "facil" | "normal" | "dificil"
 *        ajustarDificultad(r.siguiente_dificultad);
 *     });
 *
 * Mientras el quiz está abierto, pausa tu loop del juego.
 */
(function () {
  const CONFIG = {
    webhook: "http://localhost:5678/webhook/cellbound-resultado",
    preguntasPorQuiz: 3
  };

  // Banco de preguntas por isla (alineado al curriculo de Ciencias: cuerpo humano / sistema inmune)
  const BANCO = {
    1: { tema: "neutrofilos y defensa innata", preguntas: [
      { p: "¿Qué tipo de célula es el neutrófilo?", o: ["Glóbulo rojo", "Glóbulo blanco", "Plaqueta", "Neurona"], c: 1 },
      { p: "¿Cuál es la función principal del neutrófilo?", o: ["Transportar oxígeno", "Coagular la sangre", "Destruir microbios", "Producir hormonas"], c: 2 },
      { p: "¿Cómo se llama el proceso en que una célula 'se come' a un microbio?", o: ["Fotosíntesis", "Fagocitosis", "Mitosis", "Digestión"], c: 1 },
      { p: "¿Dónde se producen los glóbulos blancos?", o: ["En la médula ósea", "En el estómago", "En los pulmones", "En la piel"], c: 0 }
    ]},
    2: { tema: "bacterias", preguntas: [
      { p: "Las bacterias son organismos…", o: ["Pluricelulares", "Unicelulares", "Sin células", "Vegetales"], c: 1 },
      { p: "¿Qué medicamento sirve contra bacterias (no contra virus)?", o: ["Antibiótico", "Analgésico", "Antiácido", "Vacuna antigripal"], c: 0 },
      { p: "Una señal típica de infección es…", o: ["Fiebre", "Más estatura", "Mejor visión", "Menos sueño"], c: 0 },
      { p: "¿Todas las bacterias son dañinas?", o: ["Sí, todas", "No, algunas nos ayudan (ej. en el intestino)", "Solo las del agua", "Solo las grandes"], c: 1 }
    ]},
    3: { tema: "virus y anticuerpos", preguntas: [
      { p: "Un virus necesita para reproducirse…", o: ["Luz solar", "Una célula huésped", "Agua salada", "Oxígeno puro"], c: 1 },
      { p: "¿Qué producen los linfocitos B para marcar a los invasores?", o: ["Anticuerpos", "Hormonas", "Enzimas digestivas", "Glucosa"], c: 0 },
      { p: "¿Cómo ayuda una vacuna?", o: ["Mata todos los virus del aire", "Entrena al sistema inmune para reconocer un patógeno", "Reemplaza la sangre", "Cura fracturas"], c: 1 },
      { p: "¿Los antibióticos sirven contra los virus?", o: ["Sí, siempre", "No", "Solo de noche", "Solo en niños"], c: 1 }
    ]},
    4: { tema: "sangre y heridas", preguntas: [
      { p: "¿Qué células transportan el oxígeno?", o: ["Glóbulos rojos", "Neutrófilos", "Plaquetas", "Linfocitos"], c: 0 },
      { p: "¿Qué ayuda a cerrar una herida (coagulación)?", o: ["Plaquetas", "Glóbulos rojos", "Neuronas", "Anticuerpos"], c: 0 },
      { p: "¿Por qué una herida sucia puede infectarse?", o: ["Por la luz", "Entran microbios por la piel rota", "Por el frío", "Por beber agua"], c: 1 },
      { p: "¿Qué órgano bombea la sangre?", o: ["Hígado", "Corazón", "Pulmón", "Riñón"], c: 1 }
    ]},
    5: { tema: "COVID-19", preguntas: [
      { p: "El COVID-19 es causado por…", o: ["Una bacteria", "Un virus", "Un hongo", "Un parásito"], c: 1 },
      { p: "¿Qué órgano ataca principalmente el SARS-CoV-2?", o: ["Pulmones", "Huesos", "Ojos", "Uñas"], c: 0 },
      { p: "¿Qué medida reduce el contagio?", o: ["Lavarse las manos", "Comer dulces", "Dormir menos", "Tomar antibióticos"], c: 0 }
    ]}
  };

  function barajar(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function estilos() {
    if (document.getElementById("cbq-style")) return;
    const s = document.createElement("style");
    s.id = "cbq-style";
    s.textContent = `
      #cbq{position:fixed;inset:0;background:rgba(20,10,5,.85);display:flex;align-items:center;justify-content:center;z-index:99999;font-family:Georgia,serif}
      #cbq .box{background:#f3e3c3;color:#2b1a10;border:6px solid #2b1a10;border-radius:18px;max-width:560px;width:92%;padding:22px;box-shadow:0 10px 0 #2b1a10}
      #cbq h2{margin:0 0 6px;font-size:22px} #cbq .sub{opacity:.7;margin-bottom:14px;font-size:14px}
      #cbq .p{font-size:19px;margin:10px 0 14px}
      #cbq button{display:block;width:100%;margin:8px 0;padding:12px;font-size:17px;border:3px solid #2b1a10;border-radius:12px;background:#fff8ea;cursor:pointer;font-family:inherit}
      #cbq button:hover{background:#ffe7a8} #cbq .ok{background:#9fe39f!important} #cbq .bad{background:#f29b9b!important}`;
    document.head.appendChild(s);
  }

  function enviar(datos) {
    return fetch(CONFIG.webhook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) })
      .then(r => r.json())
      .catch(() => ({ ok: false, siguiente_dificultad: "normal" })); // si n8n no responde, el juego sigue igual
  }

  function mostrar({ estudiante, isla, muertes = 0 }) {
    estilos();
    const bloque = BANCO[isla] || BANCO[1];
    const preguntas = barajar(bloque.preguntas).slice(0, CONFIG.preguntasPorQuiz);
    let i = 0, correctas = 0;
    const cont = document.createElement("div");
    cont.id = "cbq";
    document.body.appendChild(cont);

    return new Promise(resolve => {
      function pintar() {
        if (i >= preguntas.length) return terminar();
        const q = preguntas[i];
        cont.innerHTML = `<div class="box"><h2>🔬 Laboratorio del neutrófilo</h2>
          <div class="sub">Isla ${isla} · ${bloque.tema} · Pregunta ${i + 1}/${preguntas.length}</div>
          <div class="p">${q.p}</div></div>`;
        const box = cont.firstChild;
        q.o.forEach((txt, k) => {
          const b = document.createElement("button");
          b.textContent = txt;
          b.onclick = () => {
            box.querySelectorAll("button").forEach(x => x.disabled = true);
            if (k === q.c) { correctas++; b.classList.add("ok"); }
            else { b.classList.add("bad"); box.querySelectorAll("button")[q.c].classList.add("ok"); }
            setTimeout(() => { i++; pintar(); }, 900);
          };
          box.appendChild(b);
        });
      }
      function terminar() {
        cont.innerHTML = `<div class="box"><h2>Resultado: ${correctas}/${preguntas.length}</h2><div class="sub">Enviando al docente…</div></div>`;
        enviar({ estudiante, isla, tema: bloque.tema, quiz_correctas: correctas, quiz_total: preguntas.length, muertes })
          .then(r => {
            const msg = correctas === preguntas.length ? "¡Excelente! Power-up desbloqueado 💪" : "¡Sigue practicando! Revisa la Enciclopedia 📖";
            cont.innerHTML = `<div class="box"><h2>${correctas}/${preguntas.length} · ${msg}</h2>
              <div class="sub">Siguiente nivel: ${r.siguiente_dificultad || "normal"}</div><button id="cbq-go">Continuar ▶</button></div>`;
            document.getElementById("cbq-go").onclick = () => { cont.remove(); resolve({ correctas, total: preguntas.length, ...r }); };
          });
      }
      pintar();
    });
  }

  window.CellboundQuiz = { mostrar, CONFIG, BANCO };
})();
