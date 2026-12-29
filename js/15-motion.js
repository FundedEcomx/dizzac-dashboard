// ============ 7B-4 motion: full / reduced / off, OS respect, feed arrivals ============
const MOTION_KEY = 'dz_motion';
const MOTION_LEVELS = ['full', 'reduced', 'off'];
function getMotionLevel() {
  try { const v = localStorage.getItem(MOTION_KEY); return MOTION_LEVELS.includes(v) ? v : 'full'; }
  catch (e) { return 'full'; }
}
function setMotionLevel(v) {
  if (!MOTION_LEVELS.includes(v)) return;
  try { localStorage.setItem(MOTION_KEY, v); } catch (e) {}
}
function motionPreference() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'no-preference'; }
  catch (e) { return 'no-preference'; }
}
function effectiveMotion() {
  const level = getMotionLevel();
  if (level === 'off') return 'off';
  if (level === 'reduced' || motionPreference() === 'reduce') return 'reduced';
  return 'full';
}
function applyMotion() {
  const eff = effectiveMotion();
  document.documentElement.setAttribute('data-motion', eff);
  const l = $('#motionSegFull'), r = $('#motionSegReduced'), o = $('#motionSegOff');
  if (l) l.classList.toggle('active', eff === 'full');
  if (r) r.classList.toggle('active', eff === 'reduced');
  if (o) o.classList.toggle('active', eff === 'off');
}
function buildMotionDebug() {
  return 'Motion level: ' + getMotionLevel() + ' (effective ' + effectiveMotion() + '; OS ' + motionPreference() + ')';
}
document.querySelectorAll('[data-motion-choice]').forEach(function (b) {
  b.addEventListener('click', function () { setMotionLevel(b.getAttribute('data-motion-choice')); applyMotion(); });
});
const mqMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
if (mqMotion) {
  const onChange = function () { applyMotion(); };
  if (mqMotion.addEventListener) mqMotion.addEventListener('change', onChange);
  else if (mqMotion.addListener) mqMotion.addListener(onChange);
}
applyMotion();
