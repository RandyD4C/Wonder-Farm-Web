// A public listing only contains the product attributes. Local inventory IDs
// and display names never cross the network.
function exchangeGood(q) {
  const good = { n:q.n, v:q.v }
  if (q.n<6) {
    Object.assign(good,{ k:q.k, mass:q.mass, region:q.region ?? 0 })
    if (q.mutation!=null) good.mutation=q.mutation
    if (Array.isArray(q.mods)) good.mods = q.mods.slice()
    else {
      // Older warehouses only recorded the weather effects in the crop's name.
      let rest = q.name || ''
      const fruit = fruitRows[good.region][good.n]
      if (rest.endsWith(fruit)) rest = rest.slice(0,-fruit.length)
      const effects = []
      while (rest) {
        const id = mods.findIndex((prefix,i)=>i>=2 && rest.startsWith(prefix))
        if (id<0) break
        effects.push(id)
        rest = rest.slice(mods[id].length)
      }
      if (effects.length) good.mods = effects
    }
  } else if (q.n<10 && q.name?.startsWith('特酿')) good.special=true
  return good
}

function exchangeName(q, english=false) {
  if (q.n<6) {
    const effects = english ? ['', '', 'Electric ', 'Frost ', 'Moonlit ', 'Stardust '] : mods
    const mutation = q.mutation==null ? '' : plantMutations.name(q.mutation,english)+(english?' ':'')
    return mutation + (q.mods||[]).map(i=>effects[i]).join('') +
      (q.k ? (english ? qualityEN[q.k]+' ' : kinds[q.k]) : '') +
      (english ? fruitEN : fruitRows)[q.region ?? 0][q.n]
  }
  const cn = q.n<10 ? recipes[q.n-6][0] : tName(q.n)
  const en = ['Sunset Jam','Peach Berry Jam','Starlight Jam','Milk Pudding','Egg','Milk','Wheat','Flour','Bread','Cheese'][q.n-6]
  return (q.special ? (english?'Premium ':'特酿') : '') + (english?en:cn)
}

// Debit and record the same retryable command in ONE farm save before sending.
// If a reply is lost, only a receipt for this exact request can release the hold.
function createExchange(farm,{ persist, request, freshId, describe=exchangeName }) {
  const port = farm.port
  function reserve(me,op,input) {
    if (farm.pendingTrade) throw Error('pending')
    let store = port.store, cash = farm.cash
    const target = { op, rid:freshId() }
    const hold = { me, target }
    if (op==='buy' || op==='post') {
      if (!Number.isSafeInteger(input.price) || input.price<1 || input.price>99999999) throw Error('price')
      target.price=input.price
    }
    if (op==='post') {
      const item=store.find(q=>q.id===input.id)
      if (!item) throw Error('missing')
      target.good=exchangeGood(item)
      hold.item=item
      store=store.filter(q=>q!==item)
    } else {
      target.id=input.id
      if (op==='buy') {
        if (cash<target.price) throw Error('cash')
        cash-=target.price
      } else if (op!=='claim' && op!=='cancel') throw Error('invalid')
    }
    commit(hold,cash,store,port.serial)
  }
  function commit(pendingTrade,cash,store,serial) {
    if (!Number.isSafeInteger(cash) || cash<0) throw Error('cash')
    const journal={...farm.journal,revision:farm.journal.revision+1}
    const updated={...farm,journal,cash,port:{...port,store,serial},pendingTrade}
    persist(updated)
    // Existing views keep references to both the journal and the warehouse.
    farm.journal.revision=journal.revision
    farm.cash=cash
    port.store=store
    port.serial=serial
    if (pendingTrade) farm.pendingTrade=pendingTrade
    else delete farm.pendingTrade
  }
  async function query(target) {
    const result=await request(target)
    if (!result?.me || !['offers','mine','purchases'].every(k=>Array.isArray(result[k]))) throw Error('unavailable')
    return result
  }
  async function settle(me) {
    const hold=farm.pendingTrade
    if (!hold || hold.me!==me) throw Error('changed')
    const { target }=hold
    const result=await query(target)
    const receipt=result.receipt
    if (result.me!==me || farm.pendingTrade!==hold || receipt?.rid!==target.rid || typeof receipt.ok!=='boolean')
      throw Error('pending')
    let cash=farm.cash, store=port.store, serial=port.serial
    if (!receipt.ok) {
      if (target.op==='buy') cash+=target.price
      if (target.op==='post') store=[...store,hold.item]
    } else if (target.op==='claim') {
      if (!Number.isSafeInteger(receipt.coins) || receipt.coins<1) throw Error('pending')
      cash+=receipt.coins
    } else if (target.op==='buy' || target.op==='cancel') {
      const q=receipt.good
      if (!q || !Number.isInteger(q.n) || q.n<0 || q.n>15 || !Number.isSafeInteger(q.v) || q.v<=0)
        throw Error('pending')
      store=[...store,{ ...q, id:serial++, name:describe(q) }]
    }
    commit(null,cash,store,serial)
    return result
  }
  async function trade(me,op,input) {
    reserve(me,op,input)
    return settle(me)
  }
  async function read() {
    const result=await query({op:'browse'})
    return farm.pendingTrade ? settle(result.me) : result
  }
  return { read, trade }
}

// A separate practice stall. It has no reference to the farmer's wallet,
// warehouse or online identity, even on a server-enabled page.
function createPracticeMarket() {
  const goods=[
    {n:1,k:3,region:0,mass:0.96,mods:[],mutation:0,v:2700},
    {n:11,v:150}, {n:6,v:540}, {n:14,v:172},
    {n:0,k:1,region:0,mass:3.28,mods:[],v:656}, {n:10,v:65},
    {n:4,k:0,region:1,mass:1.12,v:694}, {n:15,v:295},
  ]
  const wallet={ cash:12000, store:[{id:1,n:2,k:0,region:0,mass:1.2,mods:[],mutation:5,v:780},{id:2,n:10,v:65},{id:3,n:7,v:890}] }
  const rows=goods.map((good,i)=>({
    good, id:i+1, seller:'demo'+i, name:['星月果园','奶糖牧场','云朵工坊','灯塔小镇'][i%4],
    avatar:[2,1,0,4][i%4], price:[2550,138,495,160,612,60,650,270][i], status:'open',
  }))
  let serial=4, lot=rows.length+1
  function read() {
    return { me:'practice', offers:rows.filter(q=>q.status==='open'), mine:rows.filter(q=>q.seller==='practice'),
      purchases:rows.filter(q=>q.bought) }
  }
  function trade(op,{id,price}) {
    const row=rows.find(q=>q.id===id)
    if (op==='post') {
      const idx=wallet.store.findIndex(q=>q.id===id)
      if (idx<0 || !Number.isSafeInteger(price) || price<1 || price>99999999) throw Error('price')
      const [good]=wallet.store.splice(idx,1)
      rows.unshift({id:lot++,seller:'practice',name:'',avatar:0,price,good,status:'open'})
    } else if (op==='buy' && row?.status==='open' && row.seller!=='practice') {
      if (wallet.cash<row.price) throw Error('cash')
      wallet.cash-=row.price
      wallet.store.push({...row.good,id:serial++})
      row.status='sold'
      row.bought=true
    } else if (row?.seller==='practice' && row.status==='open' && op==='cancel') {
      row.status='cancelled'
      wallet.store.push({...row.good,id:serial++})
    } else if (row?.seller==='practice' && row.status==='open' && op==='simulate') row.status='sold'
    else if (row?.seller==='practice' && row.status==='sold' && op==='claim') {
      row.status='claimed'
      wallet.cash+=row.price
    } else throw Error('gone')
    return read()
  }
  return { wallet, read, trade }
}
