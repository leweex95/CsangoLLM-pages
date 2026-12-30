const routes = {
  'Data monitoring': 'lab/console/operations.html?view=data', Annotation: 'studio.html',
  Models: 'lab/console/operations.html?view=models',
  Training: 'lab/console/operations.html?view=training',
  Evaluation: 'lab/monitor/index.html', Releases: 'lab/monitor/continuous.html',
  Translator: 'lab/translator/index.html', Lexicon: 'lab/lexicon/index.html'
};
const tabs = document.querySelector('#tabs');
const frame = document.querySelector('#workspace');
const local = ['localhost','127.0.0.1'].includes(location.hostname);
document.querySelector('#environment').textContent = local ? 'Local workspace' : 'Public workspace';
document.querySelector('#local-link').hidden = local;
function select() {
  const key = Object.keys(routes).find(k => k.toLowerCase().replaceAll(' ', '-') === location.hash.slice(1)) || 'Data monitoring';
  frame.src = routes[key]; frame.title = key + ' workspace';
  for (const button of tabs.children) button.setAttribute('aria-current', button.dataset.key === key ? 'page' : 'false');
}
for (const key of Object.keys(routes)) {
  const button = document.createElement('button');
  button.textContent = key; button.dataset.key = key;
  button.onclick = () => { const hash = '#' + key.toLowerCase().replaceAll(' ', '-'); if (location.hash === hash) return; location.hash = hash; };
  tabs.append(button);
}
addEventListener('hashchange', select); select();
