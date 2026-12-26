function paintChannel(g, tile, wet, source) {
  const { box, ball, spark } = portPaint(g)
  const ink = '#574143', rim = wet ? '#136088' : '#8b634c'
  const fill = wet ? '#40d5ec' : '#e3ac62', line = wet ? '#d3ffff' : '#ffda8a'
  box(0, 0, 40, 40, wet ? '#cce5a0' : '#f8e6b5')
  box(1, 1, 38, 38, wet ? '#a1ce85' : '#e9ce97')
  box(4, 6, 3, 2, wet ? '#79ac72' : '#dab77e')
  box(31, 32, 5, 2, wet ? '#79ac72' : '#dab77e')
  for (const [w, color] of [[7, rim], [5, fill], [2, line]]) {
    if (tile & 1) box(20-w, 0, w*2, 20+w, color)
    if (tile & 2) box(20-w, 20-w, 20+w, w*2, color)
    if (tile & 4) box(20-w, 20-w, w*2, 20+w, color)
    if (tile & 8) box(0, 20-w, 20+w, w*2, color)
  }
  if (source) {
    ball(20,20,12,12,ink)
    ball(20,20,11,11,'#ffd553')
    ball(20,20,8,8,'#2464af')
    ball(20,21,6,6,'#18b8ed')
    spark(19,19,4,'#fff')
  } else if ((tile & (tile-1)) === 0) {
    for (const [x, y] of [[20,14],[14,20],[26,20],[20,26]]) {
      ball(x,y,5,5,ink)
      ball(x,y,4,4,wet ? '#fc6b8c' : '#fdf7da')
    }
    ball(20,20,4,4,wet ? '#fff572' : '#b78652')
  }
}

function channelBoard(id, start, title, back, finish, helping = false) {
  const t = labelOf, source = springChannels.sources[id]
  const width = Math.sqrt(start.length), history = []
  const draft = !helping && bookState.channels?.[id]
  let board = springChannels.legal(start, draft) ? draft : start
  modal(title, `<div class="showBoard" id="channelBoard" data-intl-ignore>
    <p>${t('点击旋转水渠，让蓝色泉水流经每一格。', 'Turn the tiles to bring water from the blue spring to every square.')}</p>
    <div class="channelGrid" style="--side:${width}">
      ${Array.from(start, (_, i) => `<button data-pipe="${i}"><canvas width="40" height="40"></canvas></button>`).join('')}
    </div>
    <div class="row">
      <button id="undoPipe">${t('撤销', 'Undo')}</button>
      <b id="waterCount" role="status"></b>
      <button id="retryPipe">${t('重新开始', 'Reset')}</button>
    </div>
    <button id="openChannel" class="mainbtn">${helping ? t('帮助好友', 'Send to Pal') : t('开闸放水', 'Open channel')}</button>
    <p hidden id="channelError" role="alert"></p>
    <button class="springBack" id="leavePipe">‹ ${t('返回工程', 'Back to project')}</button>
  </div>`)
  const buttons = [...$('channelBoard').querySelectorAll('[data-pipe]')]
  const directions = t(['上','右','下','左'], ['up','right','down','left'])
  function draw() {
    const wet = springChannels.flow(id, board)
    const ready = wet.size === board.length
    $('waterCount').textContent = ready ? t('全线贯通 ✓', 'Connected ✓') : wet.size + ' / ' + board.length
    $('openChannel').disabled = !ready
    $('undoPipe').disabled = !history.length
    $('retryPipe').disabled = board === start
    springChannels.tiles(board).forEach((tile, i) => {
      const b = buttons[i]
      const state = source === i ? t('水源', 'Spring') : wet.has(i) ? t('已通水', 'Flowing') : t('无水', 'Dry')
      const exits = directions.filter((_, j) => tile & (1 << j))
      b.setAttribute('aria-label', t('旋转 ', 'Turn ') + (i+1) + ' · ' + state + ' · ' + exits.join(' '))
      paintChannel(b.firstElementChild.getContext('2d'), tile, wet.has(i), source === i)
    })
  }
  function change(next) {
    board = next
    draw()
    if (!helping) {
      bookState.channels ??= {}
      bookState.channels[id] = board
      save()
    }
    if (!$('openChannel').disabled) chime([523,659,784])
    else ding(392)
  }
  function turn(i, count) {
    let tile = parseInt(board[i], 16)
    while (count--) tile = springChannels.rotate(tile)
    if (tile.toString(16) === board[i]) return
    history.push(board)
    change(board.slice(0, i) + tile.toString(16) + board.slice(i+1))
  }
  buttons.forEach((b, i) => {
    b.onclick = event => turn(i, event.shiftKey ? 3 : 1)
    b.oncontextmenu = event => { event.preventDefault(); turn(i, 3) }
  })
  $('retryPipe').onclick = () => {
    history.push(board)
    change(start)
  }
  $('undoPipe').onclick = () => change(history.pop())
  $('openChannel').onclick = () => finish(board)
  $('leavePipe').onclick = back
  draw()
}
