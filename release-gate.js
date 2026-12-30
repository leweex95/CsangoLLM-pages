(function (root) {
  const splits = ['train', 'validation', 'test'];
  const excluded = ['romanian', 'non_original', 'low_value', 'unintelligible'];
  function prepareRelease(lex, entries, version, dirty = false) {
    if (dirty) throw Error('Save local edits before creating a release.');
    if (!/^v\d+\.\d+\.\d+$/.test(version)) throw Error('Use a version such as v1.0.0.');
    const counts = Object.fromEntries(splits.map(s => [s, 0]));
    const included = [], labels = {};
    for (const row of lex) {
      const label = entries[row.id];
      if (!splits.includes(row.split) || label?.status !== 'reviewed'
        || typeof label.translation !== 'string' || !label.translation.trim()
        || (label.tags || []).some(t => excluded.includes(t))) continue;
      counts[row.split]++; included.push(row); labels[row.id] = label;
    }
    if (splits.some(s => !counts[s])) throw Error('Release requires labeled train, validation and test records.');
    return { schema_version: 1, release_version: version, created_at: new Date().toISOString(),
      counts, excluded_count: lex.length - included.length, lexicon: included, entries: labels };
  }
  root.ReleaseGate = { prepareRelease };
  if (typeof module !== 'undefined') module.exports = root.ReleaseGate;
})(globalThis);
