document.querySelectorAll('[data-icon]').forEach((e) => drawIcon(e, e.dataset.icon))
initializePlots()
// On older saves, recover the last expanded plot if it is still empty.
if (s.newField === undefined)
  s.newField = s.land > 6 && !s.plots[order[s.land - 1]] ? order[s.land - 1] : null
selected =
  validPlot(s.newField) && owned(s.newField) && isleOf(s.newField) === s.isle && !s.plots[s.newField]
    ? s.newField
    : (localReady(s.isle)[0] ?? fieldsIn()[0])
function wake() {
  advance(gameTime())
  refresh()
}
