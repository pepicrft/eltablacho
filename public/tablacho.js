const tape = document.querySelector('.cinta');
const play = document.querySelector('#play');
const save = document.querySelector('#guardar');
const notice = document.querySelector('#aviso');
const tracks = [...document.querySelectorAll('input')];
let context, loading, playing = false;
const gains = [];
const volume = input => input.valueAsNumber / 150;

async function load(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  return context.decodeAudioData(await response.arrayBuffer());
}

async function prepare() {
  const buffers = await Promise.all([...tracks.map(input => input.dataset.src), 'tabla.mp3'].map(load));
  buffers.forEach((buffer, i) => {
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    source.connect(gain).connect(context.destination);
    source.loop = i < tracks.length;
    gain.gain.value = source.loop ? volume(tracks[i]) : .28;
    gains.push(gain);
    source.start();
  });
  return buffers;
}

function pause() {
  playing = false;
  context?.suspend();
  document.body.classList.remove('sonando');
  tape.setAttribute('aria-label', 'Reproducir la cinta');
  tape.querySelector('span').textContent = '▶';
  play.textContent = '▶ Escuchar';
}

async function start() {
  playing = true;
  play.textContent = 'Cargando…';
  notice.textContent = '';
  try {
    context ??= new AudioContext();
    const resumed = context.resume();
    loading ??= prepare();
    await Promise.all([resumed, loading]);
    if (!playing) return;
    document.body.classList.add('sonando');
    tape.setAttribute('aria-label', 'Pausar la cinta');
    tape.querySelector('span').textContent = 'Ⅱ';
    play.textContent = 'Ⅱ Pausar';
  } catch {
    pause();
    loading = null;
    notice.textContent = 'No se pudo cargar la cinta. Vuelve a intentarlo.';
  }
}
for (const button of [play, tape]) button.onclick = () => playing ? pause() : start();
tracks.forEach((input, i) => {
  input.oninput = () => {
    notice.textContent = '';
    input.nextElementSibling.value = input.value;
    if (!playing) start();
    gains[i]?.gain.setTargetAtTime(volume(input), context.currentTime, .02);
  };
});

// Una postal de doce segundos, en PCM mono de 16 bits, sin subir nada al servidor.
save.onclick = async () => {
  // La vista incrustada de Amp no admite descargas. Los tres niveles se pueden dictar o enviar por mensaje.
  if (window !== window.top) {
    notice.textContent = `Mi Cieza: ${tracks.map(input => input.value).join(' · ')}. Pasa estos tres números para que otra persona los ponga en el mismo orden.`;
    return;
  }
  if (tracks.every(input => !input.valueAsNumber)) {
    notice.textContent = 'Sube al menos una pista para guardar tu mezcla.';
    return;
  }
  if (!loading) await start();
  if (!loading) return;
  const buffers = await loading.catch(() => null);
  if (!buffers) return;
  const rate = context.sampleRate, count = 12 * rate;
  const wav = new DataView(new ArrayBuffer(44 + count * 2));
  const u32 = (offset, value) => wav.setUint32(offset, value, true);
  new Uint8Array(wav.buffer).set(new TextEncoder().encode('RIFF    WAVEfmt '));
  u32(4, wav.byteLength - 8); u32(16, 16); u32(20, 0x00010001);
  u32(24, rate); u32(28, rate * 2); u32(32, 0x00100002);
  new Uint8Array(wav.buffer, 36).set(new TextEncoder().encode('data'));
  u32(40, count * 2);
  const samples = tracks.map((input, i) => buffers[i].getChannelData(0));
  const levels = tracks.map(volume);
  for (let n = 0; n < count; n++) {
    const level = samples.reduce((sum, track, i) => sum + track[n] * levels[i], 0);
    const fade = Math.min(1, n / (.25 * rate), (count - n) / rate);
    wav.setInt16(44 + n * 2, Math.max(-1, Math.min(1, level)) * fade * 32767, true);
  }
  const link = document.createElement('a');
  link.download = 'Mi-Cieza.wav';
  link.href = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  notice.textContent = 'Tu mezcla · 12 segundos · WAV';
};

// Solo se mueven los dos carretes. El tiempo de la cinta se detiene al pausar.
const image = tape.querySelector('img');
const canvas = tape.querySelector('canvas');
const gl = canvas.getContext('webgl2');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
if (gl) {
  await image.decode();
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, `#version 300 es
    void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`],
    [gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    uniform sampler2D photo;
    uniform float time;
    out vec4 color;
    void main(){
      vec2 p=vec2(gl_FragCoord.x,1024.-gl_FragCoord.y);
      vec2 center=p.x<768.?vec2(431.,497.):vec2(1096.,498.);
      vec2 d=p-center;
      if(length(d)>93.) discard;
      float a=time*(p.x<768.?1.6:1.4);
      vec2 q=center+mat2(cos(a),-sin(a),sin(a),cos(a))*d;
      color=texture(photo,q/vec2(1536.,1024.));
    }`]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  const time = gl.getUniformLocation(program, 'time');
  let frame;
  const animate = () => {
    cancelAnimationFrame(frame);
    if (!playing || calm.matches) return;
    gl.uniform1f(time, context.currentTime);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(animate);
  };
  new MutationObserver(animate).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  calm.addEventListener('change', animate);
  animate();
}
