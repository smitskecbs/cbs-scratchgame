const wheel = document.getElementById("wheel");
const spinBtn = document.getElementById("spinBtn");
const resultBox = document.getElementById("result");

let spinning = false;
let currentRotation = 0;

function setResult(html) {
  resultBox.innerHTML = html;
}

async function doSpin() {
  if (spinning) return;
  spinning = true;
  spinBtn.disabled = true;
  setResult("");

  // vraag resultaat aan backend
  let response;
  try {
    response = await fetch("http://localhost:4000/spin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
  } catch (err) {
    setResult(`<span class="main-line">Backend not reachable 😢</span>
      <div class="sub-line">Check if <code>node server.js</code> is running in <b>backend</b> folder.</div>`);
    spinBtn.disabled = false;
    spinning = false;
    return;
  }

  const data = await response.json();

  if (!data.ok) {
    setResult(
      `<span class="main-line">❌ ${data.error}</span>
       <div class="sub-line">
         Spins today: ${data.spinsToday ?? "?"} / ${data.maxSpinsPerDay ?? "3"}
       </div>`
    );
    spinBtn.disabled = false;
    spinning = false;
    return;
  }

  // visuele spin – 3 tot 5 rondjes extra (pure show)
  const extraTurns = 3 + Math.random() * 2;
  const extraDegrees = extraTurns * 360;
  currentRotation += extraDegrees;

  wheel.style.transform = `rotate(${currentRotation}deg)`;

  // wacht tot animatie over is
  setTimeout(() => {
    setResult(
      `<div class="main-line">🎁 ${data.prizeLabel}</div>
       <div class="sub-line">
         Prize (simulated): <b>${data.prizeAmount} CBS</b><br>
         Spins left today: <b>${data.spinsLeft}</b>
       </div>`
    );
    spinBtn.disabled = false;
    spinning = false;
  }, 3600);
}

spinBtn.addEventListener("click", doSpin);
