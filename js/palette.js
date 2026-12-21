// The canvases share the page's ink, paper and two signal colours. Read the
// CSS tokens and prepare the glow textures only when the theme changes.
const portfolioPalette = (() => {
  const palette = {red: {}, blue: {}};
  const channels = hex => hex.slice(1).match(/../g).map(pair => parseInt(pair, 16));

  function glow(stops) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 72;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(36, 36, 0, 36, 36, 36);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 72, 72);
    return canvas;
  }

  function refresh() {
    const root = document.documentElement;
    const style = getComputedStyle(root);
    const token = name => style.getPropertyValue('--' + name).trim();
    palette.night = root.dataset.theme === 'dark';
    palette.ink = token('primary');
    palette.paper = token('background');
    palette.inkRGB = channels(palette.ink);
    palette.paperRGB = channels(palette.paper);
    palette.secondary = token('secondary');
    palette.highlight = palette.night ? palette.ink : palette.paper;
    const light = palette.night ? palette.inkRGB : palette.paperRGB;

    // In-flight neurons retain a reference to their signal.
    for (const name of ['red', 'blue']) {
      const signal = palette[name], color = token(name);
      const rgb = channels(color);
      const tint = amount => {
        const mixed = rgb.map((c, i) => Math.round(c + (light[i] - c) * amount));
        return 'rgb(' + mixed.join(',') + ')';
      };
      signal.css = color;
      signal.core = tint(.35);
      signal.hi = tint(.75);
      signal.light = glow([[0,signal.hi],[.09,signal.core],[.23,color+'cf'],
        [.43,color+'78'],[.7,color+'2c'],[1,color+'00']]);
      signal.aura = glow([[0,color+'ba'],[.23,color+'7c'],[.57,color+'36'],[1,color+'00']]);
    }
  }
  refresh();
  document.addEventListener('portfolio-theme-change', refresh);
  return palette;
})();
