// Postcards and shop previews share the original landscape framing.
function drawScenePreview(g, x, y, width, height) {
  const crop = C.width * 19 / 24
  g.drawImage(C, 0, (C.height - crop) / 2, C.width, crop, x, y, width, height)
}
$('photo').onclick = () => {
  let postcard = document.createElement('canvas'),
    g = postcard.getContext('2d'),
    t = performance.now(),
    dt = Date.now()
  postcard.width = 1440
  postcard.height = 1080
  g.imageSmoothingEnabled = false

  try {
    printing = true
    W.width = screenW = 560
    W.height = screenH = 420
    render(t)
    g.fillStyle = '#fff1cb'
    g.fillRect(0, 0, 1440, 1080)
    g.drawImage(W, 20, 20, 1400, 980)
    drawScenePreview(g, 120, 27, 1200, 950)
    g.fillStyle = '#69412c'
    g.font = 'bold 31px "Microsoft YaHei",sans-serif'
    g.fillText(
      sailing ? labelOf('奇迹庄园　·　海洋大冒险','Wonder Farm · Ocean Adventure') : inTown
        ? '奇迹庄园　·　云海小镇'
        : grazing
          ? '奇迹庄园　·　云朵牧场'
          : '奇迹庄园　·　' + islandNames[s.isle],
      45,
      1051,
    )
    g.textAlign = 'right'
    g.font = '26px "Microsoft YaHei",sans-serif'
    g.fillText(sky[weather(dt)] + '　/　' + new Date(dt).toLocaleDateString('zh-CN'), 1395, 1050)
  } finally {
    printing = false
    resize()
    render(t)
  }
  modal(
    sailing ? labelOf('海洋明信片','Ocean postcard') : inTown ? '云海小镇明信片' : grazing ? '牧场明信片' : isleName(s.isle) + '明信片',
    '<div id="shot"></div><button class="mainbtn export" id="downloadPic">保存明信片 · PNG</button>',
  )
  postcard.className = 'postcard'
  $('shot').appendChild(postcard)
  $('downloadPic').onclick = () => {
    let a = document.createElement('a')
    a.download = '奇迹庄园-' + Date.now() + '.png'
    a.href = postcard.toDataURL()
    a.click()
  }
}
