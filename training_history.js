// Shared local, versioned practice history. Never changes the existing leaderboards.
(function (root) {
  const prefix = 'artistTrainer:practice:v1:';
  const finite = v => typeof v === 'number' && Number.isFinite(v);
  const safeKey = key => typeof key === 'string' && /^[a-z0-9_-]+$/.test(key);
  const profile = () => root.localStorage.getItem('playerName') || 'Player';
  function read(key) {
    if (!safeKey(key)) return {total: 0, runs: []};
    try {
      const data = JSON.parse(root.localStorage.getItem(prefix + encodeURIComponent(profile()) + ':' + key));
      if (data && Array.isArray(data.runs) && Number.isInteger(data.total) && data.total >= 0)
        return {total: data.total, runs: data.runs.filter(r => r && finite(r.at))};
    } catch {}
    return {total: 0, runs: []};
  }
  function record(key, result) {
    if (!safeKey(key) || !result) return false;
    const score = finite(result.score) && result.score >= 0 ? result.score : null;
    const accuracy = finite(result.accuracy) && result.accuracy >= 0 && result.accuracy <= 100 ? result.accuracy : null;
    const speed = finite(result.speed) && result.speed >= 0 ? result.speed : null;
    const studies = Number.isInteger(result.studies) && result.studies > 0 ? result.studies : 0;
    if (score === null && accuracy === null && studies === 0) return false;
    try {
      const data = read(key);
      data.total++;
      data.runs.push({at: Date.now(), score, accuracy, speed, studies});
      data.runs = data.runs.slice(-100);
      root.localStorage.setItem(prefix + encodeURIComponent(profile()) + ':' + key, JSON.stringify(data));
      return true;
    } catch { return false; }
  }
  function summary(key) {
    const {total, runs} = read(key);
    const accuracyRuns = runs.filter(r => finite(r.accuracy));
    const recent = accuracyRuns.slice(-3);
    return {
      total, runs, latest: runs.at(-1) || null,
      bestAccuracy: accuracyRuns.length ? Math.max(...accuracyRuns.map(r => r.accuracy)) : null,
      average: recent.length ? recent.reduce((sum, r) => sum + r.accuracy, 0) / recent.length : null,
      consistent: runs.length >= 3 && runs.slice(-3).every(r => finite(r.accuracy) && r.accuracy >= 85),
      personalBest: runs.filter(r => finite(r.score)).reduce((best, r) => best === null ? r.score : Math.max(best, r.score), null)
    };
  }
  root.trainingHistory = {read, record, summary};
})(typeof window !== 'undefined' ? window : globalThis);
