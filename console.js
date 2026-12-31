const groups = [
  ['Data', [
    ['Data monitoring', 'lab/console/operations.html?view=data', '◫'],
    ['Annotation', 'lab/console/operations.html?view=annotations', '✎'],
    ['Lexicon', 'lab/lexicon/index.html', '≡']
  ]],
  ['Models', [
    ['Training', 'lab/console/operations.html?view=training', '▥'],
    ['Evaluation', 'lab/monitor/index.html', '◴'],
    ['Registry', 'lab/console/operations.html?view=models', '◇'],
    ['Translator', 'lab/translator/index.html', '⇄']
  ]],
  ['Operations', [
    ['Releases', 'lab/monitor/continuous.html', '↗']
  ]]
];
const routes = new Map(groups.flatMap(([,items]) => items.map(([name,url,icon]) =>
  [name.toLowerCase().replaceAll(' ', '-'), {name,url,icon}])));
const nav = document.querySelector('#tabs');
const frame = document.querySelector('#workspace');
document.querySelector('#workspace-links').hidden = ['localhost','127.0.0.1'].includes(location.hostname);
document.querySelector('#environment').textContent =
  ['localhost','127.0.0.1'].includes(location.hostname) ? 'Local workspace' : 'Public workspace';
for (const [label, items] of groups) {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  heading.textContent = label;
  section.append(heading);
  for (const [name] of items) {
    const key = name.toLowerCase().replaceAll(' ', '-');
    const link = document.createElement('a');
    link.href = '#' + key;
    link.dataset.key = key;
    const icon = document.createElement('span');
    icon.className = 'nav-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = routes.get(key).icon;
    link.append(icon, document.createTextNode(name));
    section.append(link);
  }
  nav.append(section);
}
let active;
function select() {
  const key = routes.has(location.hash.slice(1)) ? location.hash.slice(1) : 'data-monitoring';
  if (active === key) return;
  active = key;
  const route = routes.get(key);
  frame.src = route.url;
  frame.title = route.name + ' workspace';
  document.querySelector('#current').textContent = route.name;
  for (const link of nav.querySelectorAll('a')) {
    if (link.dataset.key === key) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('hashchange', select);
select();
