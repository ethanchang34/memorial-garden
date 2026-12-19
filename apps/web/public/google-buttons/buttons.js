const CLIENT_ID = '720227041626-2vslgepig0o4nop0khek812r5j5cf77r.apps.googleusercontent.com';
const THEMES = [['outline', 'White'], ['filled_black', 'Black'], ['filled_blue', 'Blue']];
const TEXTS = [['signin', '“Sign in”'], ['signin_with', '“Sign in with Google”'], ['continue_with', '“Continue with Google”'], ['signup_with', '“Sign up with Google”']];
const SHAPES = [['rectangular', 'square corners'], ['pill', 'rounded pill']];
const SIZES = [['large', 'Large'], ['medium', 'Medium'], ['small', 'Small']];

function section(title) {
  const h = document.createElement('h2');
  h.textContent = title;
  const grid = document.createElement('div');
  grid.className = 'grid';
  document.getElementById('options').append(h, grid);
  return grid;
}

function option(grid, label, opts) {
  const box = document.createElement('div');
  box.className = 'option';
  const l = document.createElement('div');
  l.className = 'label';
  l.textContent = label;
  const pair = document.createElement('div');
  pair.className = 'pair';
  for (const cls of ['bg', 'card']) {
    const slot = document.createElement('div');
    slot.className = cls;
    pair.append(slot);
    window.google.accounts.id.renderButton(slot, opts);
  }
  box.append(l, pair);
  grid.append(box);
}

function render() {
  window.google.accounts.id.initialize({ client_id: CLIENT_ID, callback: () => {}, use_fedcm_for_button: true });
  const icons = section('Icon only (just the G)');
  for (const [theme, tname] of THEMES)
    for (const shape of ['square', 'circle'])
      option(icons, `${tname}, ${shape}`, { type: 'icon', theme, shape, size: 'large' });
  for (const [text, tlabel] of TEXTS) {
    const grid = section(`Text ${tlabel}`);
    for (const [theme, tname] of THEMES)
      for (const [shape, sname] of SHAPES)
        option(grid, `${tname}, ${sname}`, { type: 'standard', theme, text, shape, size: 'large', logo_alignment: 'left' });
  }
  const sizes = section('Sizes (white, “Sign in with Google”)');
  for (const [size, slabel] of SIZES)
    option(sizes, slabel, { type: 'standard', theme: 'outline', text: 'signin_with', shape: 'rectangular', size });
  const align = section('Logo position (white, “Continue with Google”, 260 px wide)');
  for (const a of ['left', 'center'])
    option(align, `Logo ${a}`, { type: 'standard', theme: 'outline', text: 'continue_with', shape: 'rectangular', size: 'large', logo_alignment: a, width: 260 });
}

(function wait() {
  if (window.google && window.google.accounts && window.google.accounts.id) render();
  else setTimeout(wait, 100);
})();
