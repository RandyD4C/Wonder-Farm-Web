// The show number fixes the cut and dye. The dish sets the ribbon trim.
const kiteArt = (() => {
  // For front-facing designs each row ends at the centre seam.
  const mirror = rows => rows.map(row => row + [...row.slice(0, -1)].reverse().join(''))
  const shapes = [
    [ // Swallow
      '#                   #',
      '##                 ##',
      '#b##             ##b#',
      ' #bb##   ###   ##bb# ',
      ' #bwwb###www###bwwb# ',
      '  #hbbw#wwwww#wbbh#  ',
      '  #hhbb#w#y#w#bbhh#  ',
      '   #ghbbbyyybbbhg#   ',
      '    #bgblrrrlbgb#    ',
      '     ##bblllbb##     ',
      '       #bwwwb#       ',
      '       #bwwwb#       ',
      '      #hbbbbbh#      ',
      '     #hbg###gbh#     ',
      '     #b##   ##b#     ',
      '     ##       ##     ',
    ],
    [ // Koi windsock
      '          #####        ',
      '         #hhlb#        ',
      '   ###  #hlbbb###      ',
      '  #bh###bbwwwwrrr##    ',
      '  #lhbbbwwrrwwrrwww#   ',
      '   #lbbwwrrwwbwwwwww#  ',
      '    #blbwwbbbwbrw##ww# ',
      '   #lbbbwbbgwwbww##wy# ',
      '  #lhbbbrgbwwbwwrbwwy# ',
      ' #blb###rwwwwrwwwwwy#  ',
      ' #bb#   ##bwwwwwyy##   ',
      ' ###     #hb#######    ',
      '          ###          ',
    ],
    mirror([ // Owl
      '   ##      ',
      '   #b######',
      '   #lhbblhl',
      '  #lbwwwblb',
      '  #bwywwwwy',
      '  #bw##wwww',
      ' #blw##wwwy',
      '#hhbwwwwyyy',
      '#lhbbwwwwwy',
      '#lbbgbbbbbg',
      '#hb#bbwwhhw',
      ' ## #bwhwww',
      '     #wwwhw',
      '      #bwww',
      '       #yy#',
      '        ## ',
    ]),
    [ // Moon moth
      '        #   #        ',
      ' ###     # #     ### ',
      ' #hl###   #   ###lh# ',
      ' #hllhb##yyy##bhllh# ',
      ' #byyyhb#www#bhyyyb# ',
      ' #hywwylb#y#blywwyh# ',
      '  #lyyyhb#y#bhyyyl#  ',
      '  #bhlhbb#y#bbhlhb#  ',
      '   ##bbbl#y#lbbb##   ',
      '   #ghhhb#y#bhhhg#   ',
      '  #hlwlhb#b#bhlwlh#  ',
      '  #blrlhb###bhlrlb#  ',
      '  #bhlhb#   #bhlhb#  ',
      '  #bb###     ###bb#  ',
      ' #lb#           #bl# ',
      ' #b#             #b# ',
      ' ##               ## ',
    ],
    mirror([ // Fox
      ' ##        ',
      ' #h##      ',
      ' #hlh##    ',
      ' #hrlh#####',
      ' #brwhhhhhh',
      ' #bhhhlhlhy',
      '  #bhhhlhyy',
      ' #lbhhbhhhy',
      '#llwwb#bhhh',
      ' #lwwwwwhhw',
      '#wwwgrwwwww',
      ' ###wwwww##',
      '    ##wwww#',
      '      ##www',
      '        ###',
    ]),
    mirror([ // Sun lion
      '         ##',
      '    ##  #hy',
      '   #yh##hyl',
      '   #hhhhlll',
      '  ##hhyyyyy',
      ' #yhhywwwww',
      '  #hyww#www',
      '  #lywg#wyy',
      ' #hlywwwwr#',
      '#yhhyrwwwy#',
      ' ##bhyww#ww',
      '   #hhywwww',
      '  #yhbbyyyy',
      '   ##hhbhhh',
      '     #b##hy',
      '      #  ##',
    ]),
    [ // Narwhal
      '                       ##',
      '                     ##y#',
      '                   ##wy# ',
      '           ###### #wyy#  ',
      '         ##llhhhh#wyw#   ',
      ' ###   ##llhhhhhhhhyh#   ',
      ' #lh# #llhghhhhhlhhhhb#  ',
      '  #hh#hlhhhhhhhh##hhhhb# ',
      ' ##lhbhbbbhhhhhh##hwwwb# ',
      '#llh#bbbbbbbhhhrwwwwwww# ',
      ' ### ##bwwwwwwwwwwwwww#  ',
      '       ##www#hh#wwww##   ',
      '         ###blh#####     ',
      '           #bb#          ',
      '           ###           ',
    ],
    mirror([ // Star dragon
      '       #   ',
      '      #y#  ',
      '   #  #yh##',
      '  #b# #hbhy',
      ' #bhh##bhyy',
      ' #hlhb#bhhy',
      '#hllhb#rwbb',
      '#hgbhb#w#bh',
      '#lb#hb#hhlh',
      '##  #b#lyly',
      '    #bhh#ll',
      '   #hbb#y##',
      '  #hlbb#yy#',
      '  #hb#bb#yy',
      '   #  #gb#y',
      '       #bbb',
      '        ###',
    ]),
  ]
  // Special shows change only the leader. The earned partner and ribbon
  // still follow the technique used on the night of that show.
  const starSails = {
    echo: { hue: 264, rows: mirror([
      '      #    ',
      '      ##   ',
      '     #hl#  ',
      '   # #hr###',
      '  #b##lhbbb',
      ' #bhb#hbbyb',
      '#bhll#bwwbb',
      '#hlbh#by#wb',
      '#lbghbby##w',
      '#hbhhbbbrbb',
      '#bbhb#bhww#',
      '#b#hb##blhl',
      '## ## #hgyy',
      '#     #bhwy',
      '       #bhh',
      '        ##b',
      '          #',
    ]) },
    prism: { hue: 183, rows: mirror([
      '       #   ',
      '      #b#  ',
      '     #hb###',
      '#   #lhlbww',
      '## #hhbblhh',
      '#h##lhlhhyg',
      '#lbhhly#hgw',
      '#hlhlhw#hbw',
      '#bhbhhlwhgb',
      ' #bhlgyhhbw',
      '  #bbhlblbw',
      '   ##bhhbww',
      '     #bbwww',
      '      ##bww',
      '        #bb',
      '         #g',
      '         #y',
    ]) },
    phoenix: { hue: 9, rows: mirror([
      ' #       # ',
      ' ##   # #y#',
      ' #l#  #y#yh',
      ' #yh# #lhyy',
      '#bhhl##ywww',
      '#hyhhl#bw#w',
      ' #hyhlhbwyy',
      '#bhlyhhhwwy',
      ' #bhyhlylyw',
      '  #b#hlbygw',
      '   # #bhywy',
      '      #lbgh',
      '     #yhbhb',
      '    #lb#hly',
      '   #h# #bhw',
      '   ##   #hy',
      '        #bl',
      '         #y',
      '          #',
    ]) },
  }
  const ink = '#37213d', gold = '#ffcb3f', cream = '#fff9d7'
  function single(g, id, style, x, y, t, theme) {
    const sail = starSails[theme]
    const design = sail ? -1 : id % shapes.length, lap = Math.floor(id / shapes.length)
    const hue = sail ? sail.hue + (id * 17 % 59) - 29 :
      ([164, 23, 203, 280, 340, 16, 218, 260][design] + Math.round(lap * 137.508)) % 360
    const trim = ['#57eaff', '#ffe352', '#ff5997'][style + 1]
    const colors = {
      '#': ink, w: cream, y: gold, r: '#eb4951', g: trim,
      b: `hsl(${hue} 67% 37%)`, h: `hsl(${hue} 89% 54%)`, l: `hsl(${hue} 94% 77%)`,
    }
    const { box, ball, line, spark } = portPaint(g)
    const rows = sail ? sail.rows : shapes[design]
    g.save()
    g.translate(Math.round(x), Math.round(y))
    for (const side of [-1, 1]) {
      let u = design === 1 ? -11 : side * 6, v = 5
      for (let i = 1; i <= 8; i++) {
        const drift = Math.sin(3 * t - i * .8) * i * .75
        const a = (design === 1 ? -10 : 0) + side * (5 + i * .65) + drift
        const b = 5 + i * 3.6
        line(u - 1, v - 1, a - 1, b - 1, ink, 3)
        line(u, v, a, b, trim, 2)
        if (i === 5 || i === 8) {
          if (style === 0) {
            ball(a, b, 4, 4, ink)
            ball(a, b, 3, 3, gold)
            spark(a, b, 2, cream)
          } else if (style === 1) {
            ball(a, b, 5, 3, ink)
            box(a - 4, b - 2, 3, 5, trim)
            box(a + 2, b - 2, 3, 5, trim)
            box(a - 1, b - 1, 3, 3, cream)
          } else {
            ball(a, b, 3, 5, ink)
            ball(a, b, 2, 4, trim)
            box(a - 1, b - 2, 1, 4, cream)
          }
        }
        u = a
        v = b
      }
    }
    // A light edge separates the silhouette from trees and night skies.
    const crowned = sail && starShows.ribbons(theme).size === 3
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '#') box(2 * i - row.length - 1, 2 * j - rows.length - 1, 4, 4, crowned ? gold : cream)
      }
    })
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = colors[row[i]]
        if (color) box(2 * i - row.length, 2 * j - rows.length, 2, 2, color)
      }
    })
    if (crowned) {
      box(-29, -13, 15, 7, ink)
      box(-28, -12, 13, 5, gold)
      for (let i = -1; i <= 1; i++) {
        const x = -23 + 5 * i, y = i ? -16 : -18
        box(x - 1, y - 1, 5, 5, ink)
        box(x, y, 3, -10 - y, gold)
        box(x, -11, 3, 3, i ? cream : trim)
      }
      spark(-12, -16 + 2 * Math.sin(t * 2), 2, gold)
    } else spark(-22, -9 + 2 * Math.sin(t * 2), 2, gold)
    spark(21, 12 + 2 * Math.cos(t * 2), 2, cream)
    g.restore()
  }
  // Once the eight cuts have flown, the cook picks a partner for a tandem.
  // Reconstruct it from the saved style so old pairs keep flying together.
  function partner(id, style) {
    if (id < shapes.length) return null
    const lap = Math.floor(id / shapes.length)
    const offset = 1 + (lap - 1 + (style + 1) * 2) % (shapes.length - 1)
    return (id + offset) % shapes.length
  }
  function draw(g, id, style, x, y, t = 0, theme = starShows.edition(id)) {
    const second = partner(id, style)
    if (second == null) return single(g, id, style, x, y, t)
    g.save()
    g.translate(Math.round(x), Math.round(y))
    portPaint(g).line(-16, 12, 7, -1, gold, 2)
    single(g, id, style, 7, -1, t, theme)
    // Two pixels per stitch on the leader, one on the trailing kite.
    g.scale(.5, .5)
    const bob = Math.round(2 * Math.sin(t * 2))
    single(g, second, style, -33, 24 + 2 * bob + shapes[second].length % 2, t + 1)
    g.restore()
  }
  // On a short, wide screen the camera crops off the upper sky.
  const lowSky = matchMedia('(max-height: 540px) and (orientation: landscape)')
  const phone = matchMedia('(max-width: 900px)')
  function anchor() {
    if (lowSky.matches) return [442, $('pickTracker').hidden ? 118 : 170, 378, 197]
    if (phone.matches && sceneDetails.card()) return [138, 129, 176, 139]
    return [306, 50, 279, 114]
  }
  function hit(x, y) {
    const [u, v] = anchor()
    return islandShows.flying(s.isle) >= 0 && Math.abs(x - u) < 32 && Math.abs(y - v) < 30
  }
  function fly(g, t) {
    const id = islandShows.flying(s.isle)
    if (id < 0) return
    const [u, v, postX, postY] = anchor()
    const x = u + 7 * Math.sin(t * .9), y = v + 5 * Math.cos(t * 1.6)
    const { line } = portPaint(g)
    line(postX, postY, x - 12, y + 26, '#ffe4ad')
    line(x - 12, y + 26, x, y, '#ffe4ad')
    draw(g, id, islandShows.kites()[id], x, y, t)
  }
  return { draw, fly, hit, partner }
})()
