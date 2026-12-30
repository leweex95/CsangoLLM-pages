const routes = {
  Annotation: 'studio.html', Data: 'lab/console/operations.html?view=data',
  Models: 'lab/console/operations.html?view=models',
  Training: 'lab/console/operations.html?view=training',
  Evaluation: 'lab/monitor/index.html', Releases: 'lab/monitor/continuous.html',
  Translator: 'lab/translator/index.html'
};
const tabs = document.querySelector('#tabs');
const frame = document.querySelector('#workspace');
const local = ['localhost','127.0.0.1'].includes(location.hostname);
document.querySelector('#environment').textContent = local ? 'Local workspace' : 'Public workspace';
function select() {
  const key = Object.keys(routes).find(k => k.toLowerCase() === location.hash.slice(1)) || 'Annotation';
  frame.src = routes[key]; frame.title = key + ' workspace';
  for (const button of tabs.children) button.setAttribute('aria-current', button.dataset.key === key ? 'page' : 'false');
}
for (const key of Object.keys(routes)) {
  const button = document.createElement('button');
  button.textContent = key; button.dataset.key = key;
  button.onclick = () => { const hash = '#' + key.toLowerCase(); if (location.hash === hash) return; location.hash = hash; };
  tabs.append(button);
}
addEventListener('hashchange', select); select();
