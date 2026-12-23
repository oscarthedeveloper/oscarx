(() => {
  const section = document.querySelector('#forn-process');
  if (!section || !CSS.supports('overflow:clip') || !CSS.supports('height:100svh')) return;
  const root = section.closest('#ox-case');
  const stage = section.querySelector('.fp-stage');
  const button = section.querySelector('button');
  const thorn = section.querySelector('.fp-thorn');
  const sheets = section.querySelectorAll('.fp-sheet');
  const corners = section.querySelector('.fp-corners');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let start, travel, frame, paused = false;
  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t*t*(3-2*t);
  }
  const layers = Object.fromEntries(
    ['books','front','roles','rows','mark','intro','selection','questions','fork','moving'].map(name =>
      [name,section.querySelector('.fp-'+name)])
  );
  const books = [...layers.books.children, layers.front];
  const compact = matchMedia('(max-width:959px)');
  // Each pose is the centre, scale and rotation of the same title page.
  const fan = [[139,278,.51,-9],[246,241,.55,-5],[568,272,.54,9],
               [343,236,.58,-2],[466,282,.67,5]];
  const sorted = [[125,262,.52,0],[353,220,.5,0],[588,220,.5,0],
                  [366,268,.51,0],[601,268,.51,0]];
  function sources(u, opening) {
    const spread = ease((u-.15)/.35);
    const settle = ease((u-.5)/.25);
    const rows = compact.matches ? settle : 0;
    books.forEach((book,i) => {
      const [x,y,size,angle] = [355,268,1,0].map((initial,j) =>
        initial+(fan[i][j]-initial)*spread+(sorted[i][j]-fan[i][j])*settle);
      book.setAttribute('transform', 'translate('+x+' '+y+') rotate('+angle+') scale('+size+') translate(-355 -268)');
    });
    layers.books.style.opacity = ease((u-.15)/.08)*(1-rows);
    layers.front.style.opacity = 1-rows;
    layers.mark.style.opacity = spread;
    layers.rows.style.opacity = rows;
    layers.roles.style.opacity = settle-rows;
    sheets[1].style.opacity = opening*(1-spread);
    layers.intro.style.opacity = travel ? 1-ease((u-.18)/.12) : 1;
    layers.selection.style.opacity = travel ? ease((u-.3)/.13) : 1;
  }
  const mobileThorn = layers.rows.querySelector('tspan');
  const branches = [...layers.fork.querySelectorAll('path')];
  const labels = [...layers.fork.querySelectorAll('text')];
  const paper = section.querySelectorAll('.fp-book,.fp-front,.fp-rows > g');
  const ink = section.querySelectorAll('.fp-book text,.fp-front text,.fp-rows text,.fp-mark');
  const rowPositions = new Map([...layers.rows.children]
    .filter(node=>node.tagName==='g').map(node=>[node,node.getAttribute('transform')]));
  let mobileX = 186;
  function questions(v) {
    const mobile = compact.matches;
    const fold = ease(v/.25);
    const move = ease((v-.25)/.4);
    const draw = ease((v-.65)/.25);
    const fade = 1-ease(v/.1);
    // Keep the title glyph at its original baseline until the paper has folded.
    thorn.style.visibility = mobileThorn.style.visibility = v>0 ? 'hidden' : '';
    layers.moving.style.opacity = v>0 ? 1 : 0;
    const from = mobile ? [mobileX,455,42/65] : [598.45,279.22,.51];
    const to = mobile ? [360,128,2.1] : [115,310,2.8];
    const [x,y,size] = from.map((n,i)=>n+(to[i]-n)*move);
    layers.moving.setAttribute('transform','translate('+x+' '+y+') scale('+size+')');
    for(const node of ink) {
      if(node.matches('.fp-sheet,.fp-mark')) node.style.opacity *= fade;
      else node.style.opacity = fade;
    }
    layers.roles.style.opacity *= fade;
    layers.rows.lastElementChild.style.opacity = fade;
    for(const node of paper) {
      // Fold in local SVG coordinates, without changing the page's placement origin.
      const top = node.parentNode===layers.rows ? 0 : 24;
      const base = rowPositions.get(node) ?? node.getAttribute('transform');
      const scaleY = 1-.992*fold;
      node.setAttribute('transform', base+(fold ?
        ' translate(0 '+top+') scale(1 '+scaleY+') translate(0 '+(-top)+')' : ''));
      node.style.opacity = 1-ease((v-.25)/.25);
    }
    layers.selection.style.opacity *= 1-ease((v-.4)/.09);
    layers.questions.style.opacity = travel ? ease((v-.51)/.09) : 1;
    layers.fork.style.opacity = draw>0 ? 1 : 0;
    branches.forEach((path,i)=>{
      path.style.strokeDashoffset = 1-draw;
      labels[i].style.opacity = ease((v-.78-i*.04)/.15);
    });
  }
  function layoutFork() {
    const mobile = compact.matches;
    const box = mobileThorn.getBBox();
    mobileX = 62+box.x+box.width/2;
    branches.forEach((path,i)=>{
      const y = mobile ? 283+i*147 : 175+i*190;
      path.setAttribute('d',mobile ? 'M360 174V197H90V'+y+'H148' : 'M185 270H245V'+y+'H302');
      labels[i].setAttribute('x',mobile ? 172 : 322);
      labels[i].setAttribute('y',y+16);
    });
  }
  // E04: the two red endpoints retain their article IDs as the view widens.
  const map = section.querySelector('.fp-map');
  const outline = section.querySelector('.fp-outline');
  const rows = [...map.querySelectorAll('.fp-row')];
  const routes = [...map.querySelectorAll('.fp-route')];
  const targets = [...map.querySelectorAll('.fp-target')];
  const key = map.querySelector('.fp-key');
  const count = outline.querySelector('.fp-count');
  function layoutMap() {
    routes.forEach((route,i)=>{
      const x = compact.matches ? 172 : 322;
      const y = compact.matches ? 283+i*147 : 175+i*190;
      route.setAttribute('transform','translate('+x+' '+y+')');
      route.firstElementChild.setAttribute('font-size',compact.matches ? 28 : 21);
      targets[i].start = [x-22,y];
    });
  }
  function grammar(t) {
    const reveal = ease((t-.05)/.12);
    const zoom = ease((t-.22)/.36);
    const details = ease((t-.55)/.2);
    const hide = 1-ease((t-.22)/.24);
    layers.questions.style.opacity *= 1-ease((t-.03)/.08);
    outline.style.opacity = travel ? ease((t-.12)/.1) : 1;
    count.style.opacity = travel ? details : 1;
    map.style.opacity = t>0 ? 1 : 0;
    if(t<=0) return;
    layers.moving.style.opacity = hide;
    layers.fork.style.opacity = hide;
    labels.forEach(label=>label.style.opacity = 1-ease(t/.08));
    rows.forEach((row,i)=>{
      const enter = ease((t-.27-i*.017)/.18);
      row.style.opacity = enter;
      row.setAttribute('transform','translate('+(-55*(1-enter))+' 0)');
    });
    key.style.opacity = details;
    routes.forEach((route,i)=>{
      route.style.opacity = reveal*(1-ease((t-.23)/.13));
      const target = targets[i];
      const [x,y] = target.start;
      const tx = x+(Number(target.dataset.x)-x)*zoom;
      const ty = y+(Number(target.dataset.y)-y)*zoom;
      target.style.opacity = reveal;
      target.setAttribute('transform','translate('+tx+' '+ty+') scale('+(1.6-.6*zoom)+')');
    });
  }
  // E05. Rasterize our own typesetting, not a scan of the textbook.
  const reading = section.querySelector('.fp-reading');
  const example = section.querySelector('.fp-example');
  const link = example.querySelector('.fp-link');
  const leaf = example.querySelector('.fp-leaf');
  const author = example.querySelector('.fp-author');
  const sample = example.querySelector('.fp-sample');
  const otherRing = targets[1].querySelector('circle');
  const otherSquare = targets[1].querySelector('rect');
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  if(ctx) {
    ctx.font = '186px Georgia, serif';
    ctx.fillStyle = '#191917';
    ctx.textAlign = 'center';
    ctx.fillText(sample.querySelector('text').textContent,600,201,1140);
    sample.querySelector('image').setAttribute('href',canvas.toDataURL());
  } else {
    const fallback = sample.querySelector('text');
    fallback.setAttribute('font-size','86');
    fallback.setAttribute('opacity','1');
  }
  function textbook(t) {
    const focus = ease(t/.3);
    const trace = ease((t-.3)/.32);
    const open = ease((t-.62)/.33);
    outline.style.opacity *= 1-ease((t-.4)/.09);
    reading.style.opacity = travel ? ease((t-.51)/.09) : 1;
    example.style.opacity = t>0 ? 1 : 0;
    otherRing.style.opacity = 1-focus;
    otherSquare.style.fill = focus>.5 ? '#191917' : '#9e493e';
    if(t<=0) return;
    key.style.opacity = 1-focus;
    map.style.opacity = 1-open;
    for (const row of rows) row.style.opacity = 1-.8*focus;
    targets[1].style.opacity = 1-.8*focus;
    targets[0].style.opacity = 1;
    link.style.strokeDashoffset = 1-trace;
    link.style.opacity = 1-open;
    const x = 462-102*open;
    const y = 174+96*open;
    leaf.style.opacity = ease((t-.5)/.12);
    leaf.setAttribute('transform','translate('+x+' '+y+') scale('+(.32+.68*open)+' '+(.17+.83*open)+') translate(-310 -167)');
    author.setAttribute('x',x);
    author.setAttribute('y',186-36*open);
    author.style.opacity = ease((t-.5)/.12);
    sample.style.opacity = ease((t-.78)/.17);
  }
  // E06. Both lines use the same source, type size and measured advance.
  const scanLayer = section.querySelector('.fp-scan');
  const ocr = section.querySelector('.fp-ocr');
  const result = scanLayer.querySelector('.fp-result');
  const cursor = scanLayer.querySelector('.fp-cursor');
  const mask = scanLayer.querySelector('#fp-mask rect');
  const query = scanLayer.querySelector('.fp-query');
  const hits = scanLayer.querySelector('.fp-hits');
  const raster = sample.querySelector(ctx ? 'image' : 'text');
  const caption = [...sample.children].filter(node=>node!==raster);
  const line = sample.querySelector('text').textContent;
  result.textContent = line;
  const natural = ctx ? ctx.measureText(line).width/2 : 525;
  const width = Math.min(570,natural);
  const left = 360-width/2;
  const letter = ctx ? ctx.measureText(line[0]).width/2*width/natural : 47;
  result.setAttribute('x',left);
  result.setAttribute('textLength',width);
  for(const rect of hits.children) {
    rect.setAttribute('x',left-3);
    rect.setAttribute('width',letter+6);
  }
  function scan(t) {
    const lift = ease(t/.15);
    const read = Math.max(0,Math.min(1,(t-.15)/.4));
    const x = left-4+read*(width+8);
    reading.style.opacity *= 1-ease(t/.07);
    ocr.style.opacity = travel ? ease((t-.07)/.08) : 1;
    scanLayer.style.opacity = lift;
    scanLayer.style.visibility = t>0 ? 'visible' : 'hidden';
    for(const node of caption) node.style.opacity = 1-lift;
    raster.setAttribute('transform','translate(0 '+(-113*lift)+')');
    author.style.opacity *= 1-lift;
    if(t>0) leaf.setAttribute('transform','translate(360 '+(270-119*lift)+') scale(1 '+(1-.54*lift)+') translate(-310 -167)');
    cursor.setAttribute('transform','translate('+x+' 0)');
    cursor.style.opacity = 1-ease((t-.55)/.07);
    mask.setAttribute('width',x);
    query.style.opacity = ease((t-.55)/.17);
    hits.style.opacity = ease((t-.72)/.13);
  }
  // E07. Keep source records separate from the 193 E04 article nodes.
  const plan = section.querySelector('.fp-plan');
  const index = section.querySelector('.fp-index');
  const list = index.querySelector('.fp-index-list');
  const tab = index.querySelector('.fp-tab');
  const order = index.querySelector('.fp-order');
  function readingPlan(t) {
    const mark = ease(t/.25);
    const shrink = ease((t-.25)/.25);
    const returnMap = ease((t-.5)/.3);
    const finish = ease((t-.8)/.18);
    plan.style.opacity = travel ? ease((t-.51)/.09) : 1;
    ocr.style.opacity *= 1-ease((t-.4)/.09);
    index.style.opacity = t>0 ? 1 : 0;
    example.removeAttribute('transform');
    scanLayer.removeAttribute('transform');
    if(t<=0) return;

    // Fold the page around the selected line, then slide the sources away.
    const transform = 'translate('+(360-152*shrink)+' '+(270-76*shrink)+') scale('+(1-.82*shrink)+') translate(-360 -270)';
    example.setAttribute('transform',transform);
    scanLayer.setAttribute('transform',transform);
    hits.style.opacity = 1-mark;
    example.style.opacity = scanLayer.style.opacity = 1-shrink;
    if(shrink===1) scanLayer.style.visibility = 'hidden';
    list.style.opacity = ease((t-.4)/.1)*(1-returnMap);
    list.setAttribute('transform','translate('+(-210*returnMap)+' 0)');
    tab.style.opacity = ease(t/.09)*(1-returnMap);
    tab.setAttribute('x',left-3+(65-left)*mark-210*returnMap);
    tab.setAttribute('width',letter+6-(letter-1)*mark);
    tab.setAttribute('y',316-17*mark-121*shrink);
    tab.setAttribute('height',117-89*mark);
    order.style.opacity = finish;
    if(returnMap>0) {
      map.style.opacity = returnMap;
      rows.forEach((row,i)=>{
        const enter = ease((t-.5-i*.007)/.185);
        row.setAttribute('transform','translate('+(44*(1-enter))+' 0)');
        row.style.opacity = enter;
      });
      targets[1].style.opacity = 1;
    }
  }
  // E08. Preserve each E04 node and offset it from its original centre.
  const priorityCopy = section.querySelector('.fp-priority');
  const miniKey = priorityCopy.querySelector('.fp-mini-key');
  const legend = priorityCopy.querySelector('.fp-legend');
  const numbers = section.querySelector('.fp-priority-labels');
  const stems = map.querySelectorAll('.fp-row path');
  const moves = [...map.querySelectorAll('[data-article]')].map(node=>{
    const group = Number(node.dataset.priority)-1;
    const slot = Number(node.dataset.slot);
    const x = Number(node.dataset.x ?? (+node.getAttribute('x')+4));
    const y = Number(node.dataset.y ?? (+node.getAttribute('y')+4));
    const dx = 295 + slot%12*30 - x;
    const dy = [28,258,379,472][group]+Math.floor(slot/12)*22-y;
    return {node,dx,dy,start:.12+group*.1+.04*(slot%12)/11,last:0};
  });
  function priorities(t) {
    const fade = ease(t/.12);
    const finish = ease((t-.68)/.14);
    priorityCopy.style.opacity = travel ? ease((t-.26)/.13) : 1;
    miniKey.style.opacity = finish;
    legend.style.opacity = travel ? finish : 1;
    numbers.style.opacity = finish;
    plan.style.opacity *= 1-ease((t-.13)/.12);
    order.style.opacity *= 1-fade;
    for(const stem of stems) stem.style.opacity = 1-fade;
    for(const move of moves) {
      const amount = ease((t-move.start)/.22);
      if(amount===move.last) continue;
      move.last = amount;
      const arc = compact.matches ? 0 : 4*amount*(1-amount)*24;
      move.node.style.translate = amount ?
        (move.dx*amount)+'px '+(move.dy*amount-arc)+'px' : '';
    }
    if(t>0) {
      otherRing.style.opacity = ease(t/.12);
      otherSquare.style.fill = '#9e493e';
    }
  }
  // E09: follow the five HOR2016 references in reading-plan order.
  const studyCopy = section.querySelector('.fp-study');
  const links = section.querySelector('.fp-links');
  const book = links.querySelector('.fp-paper');
  const mobileBook = links.querySelector('.fp-mobile-paper');
  const connections = [...links.querySelectorAll('.fp-connection')].map(g=>{
    const {node} = moves.find(m=>m.node.dataset.article===g.dataset.ref);
    const [path,label,point] = g.children;
    return {node,path,label,point,slot:Number(node.dataset.slot)};
  });
  const selected = new Set(connections.map(c=>c.node));
  const others = moves.filter(m=>!selected.has(m.node));
  function layoutStudy() {
    const mobile = compact.matches;
    book.style.display = mobile ? 'none' : '';
    mobileBook.style.display = mobile ? '' : 'none';
    connections.forEach((c,i)=>{
      const x = 295+c.slot%12*30;
      c.fromX = mobile ? 14+.93*x : x;
      c.fromY = 258+Math.floor(c.slot/12)*22;
      c.x = mobile ? 110 : 358;
      c.y = mobile ? 182+77*i : 85+90*i;
      c.path.setAttribute('d',mobile ? 'M63 127V'+c.y+'H100' :
        'M273 265C312 265 306 '+c.y+' 348 '+c.y);
      c.label.setAttribute('x',c.x+(mobile ? 27 : 19));
      c.label.setAttribute('y',c.y+(mobile ? 13 : 9));
      c.label.setAttribute('font-size',mobile ? 39 : 25);
      c.label.setAttribute('font-weight',i<2 ? 'bold' : 'normal');
      c.path.setAttribute('stroke-width',i<2 ? 3 : 1.5);
    });
  }
  let studyActive = false;
  function study(t) {
    studyCopy.style.opacity = travel ? ease((t-.51)/.09) : 1;
    if(t<=0 && !studyActive) return;
    studyActive = t>0;
    const isolate = ease(t/.18);
    const focus = ease((t-.18)/.27);
    const spread = ease((t-.45)/.3);
    const draw = ease((t-.75)/.22);
    priorityCopy.style.opacity *= 1-ease((t-.4)/.09);
    numbers.style.opacity *= 1-isolate;
    links.style.opacity = t>0 ? 1 : 0;
    book.style.opacity = mobileBook.style.opacity = spread;
    book.setAttribute('transform','translate('+(-55*(1-spread))+' 0)');
    for(const {node} of others) {
      node.style.visibility = t>0 && spread===1 ? 'hidden' : '';
      node.style.fillOpacity = t>0 ?
        (1-.87*(node.dataset.priority==='2' ? focus : isolate))*(1-spread) : '';
    }
    connections.forEach((c,i)=>{
      const active = i<2;
      const amount = active ? isolate : focus;
      c.node.style.visibility = amount===1 ? 'hidden' : '';
      c.point.style.opacity = amount;
      const x = c.fromX+(c.x-c.fromX)*spread;
      const y = c.fromY+(c.y-c.fromY)*spread;
      c.point.setAttribute('transform','translate('+x+' '+y+')');
      const color = active ? '#9e493e' : '#191917';
      c.point.firstElementChild.setAttribute('stroke',color);
      c.point.lastElementChild.setAttribute('fill',color);
      c.label.style.opacity = ease((t-.58)/.17);
      c.path.style.strokeDashoffset = 1-draw;
      c.path.style.opacity = draw;
      const ink = active && t>.86 ? '#2346db' : '#191917';
      c.path.style.stroke = ink;
      c.label.style.fill = ink;
    });
  }
  // E10: the writing branch starts second in the bibliography but ends on top.
  const filterCopy = section.querySelector('.fp-filter');
  const tracks = section.querySelector('.fp-tracks');
  const base = tracks.querySelector('.fp-track-base');
  const lanes = [...tracks.querySelectorAll('.fp-track')];
  let filtering = false;
  function filterStudy(t) {
    filterCopy.style.opacity = travel ? ease((t-.1)/.1) : 1;
    if(t<=0 && !filtering) return;
    filtering = t>0;
    tracks.style.opacity = filtering ? 1 : 0;
    if(!filtering) return;
    const retract = ease(t/.16);
    const split = ease((t-.04)/.16);
    studyCopy.style.opacity = 1-ease(t/.09);
    book.style.opacity = mobileBook.style.opacity = 1-retract;
    base.style.opacity = ease((t-.14)/.06);
    connections.forEach((c,i)=>{
      c.path.style.strokeDashoffset = retract;
      c.path.style.opacity = 1-retract;
      c.label.style.opacity = 1-retract;
      if(i>=2) {
        c.point.style.opacity = 1-retract;
        c.point.setAttribute('transform','translate('+
          (c.x+(465-c.x)*retract)+' '+(c.y+(36-c.y)*retract)+')');
        return;
      }
      const lane = 1-i;
      const arc = (lane ? 1 : -1)*48*4*split*(1-split);
      const x = c.x+(56-c.x)*split+arc;
      const y = c.y+(110+190*lane-c.y)*split;
      c.point.setAttribute('transform','translate('+x+' '+y+')');
    });
    lanes.forEach((lane,i)=>{
      const start = i ? .48 : .2;
      lane.firstElementChild.style.opacity = ease((t-.12)/.08);
      [...lane.children[1].children].forEach((glyph,j)=>{
        const show = ease((t-start-.055*j)/.09);
        glyph.style.opacity = show;
        glyph.setAttribute('transform','translate('+(-20*(1-show))+' 0)');
      });
      lane.lastElementChild.style.opacity = ease((t-start-.16)/.08);
    });
  }
  // E11. Recompose the same two lines and citation on a single sheet.
  const draft = section.querySelector('.fp-draft');
  const sheet = tracks.querySelector('.fp-article-paper');
  const heading = tracks.querySelector('.fp-article-head');
  const reference = base.lastElementChild;
  let composing = false;
  function composeArticle(t) {
    draft.style.opacity = travel ? ease((t-.51)/.09) : 1;
    if(t<=0 && !composing) return;
    composing = t>0;
    const align = ease(t/.28);
    const set = ease((t-.28)/.37);
    const unfold = ease((t-.65)/.31);
    filterCopy.style.opacity *= 1-ease((t-.4)/.09);
    base.firstElementChild.style.opacity = 1-align;
    base.children[1].style.opacity = 1-align;
    reference.setAttribute('y',505-23*unfold);
    sheet.style.opacity = ease((t-.65)/.08);
    sheet.setAttribute('transform','translate(0 268) scale(1 '+unfold+') translate(0 -268)');
    heading.style.opacity = ease((t-.88)/.1);
    lanes.forEach((lane,i)=>{
      const [title,symbols,comment] = lane.children;
      connections[1-i].point.style.opacity *= 1-align;
      title.setAttribute('x',82-13*align);
      title.setAttribute('y',(54-i*13)*set);
      title.setAttribute('font-size',34+5*set);
      const size = 1-.34*set;
      const middle = 412+22*set;
      const baseline = 55+(i ? -14 : -1)*set;
      symbols.setAttribute('transform','translate('+middle+' '+baseline+') scale('+size+') translate(-412 -55)');
      comment.setAttribute('y',(i ? 105 : 108)+(i ? -11 : -5)*set);
      comment.setAttribute('font-size',(i ? 28 : 29)-(i ? 2 : 1)*set);
    });
  }
  // E12. Lay out the entire paraphrase once. Show the qualification before the verb.
  const synthesisCopy = section.querySelector('.fp-synthesis');
  const phrases = tracks.querySelector('.fp-phrases');
  const paraphrase = heading.querySelector('.fp-paraphrase');
  const parts = [...phrases.querySelectorAll('span')];
  const starts = [.44,.56,.50,.36,.22,.29];
  let writing = false;
  function synthesize(t) {
    synthesisCopy.style.opacity = travel ? ease((t-.09)/.1) : 1;
    if(t<=0 && !writing) return;
    writing = t>0;
    draft.style.opacity *= 1-ease(t/.08);
    const lift = ease(t/.16);
    const statement = ease((t-.13)/.09);
    phrases.style.opacity = statement;
    paraphrase.style.opacity = statement;
    heading.querySelector('path').setAttribute('d','M68 85H650M68 '+(262-42*lift)+'H650M68 439H650');
    lanes.forEach((lane,i)=>{
      lane.setAttribute('transform','translate(0 '+((i?309:119)-(i?81:44)*lift)+')');
      lane.lastElementChild.style.opacity *= 1-ease(t/.08);
      lane.children[1].setAttribute('font-size',76-20*lift);
    });
    parts.forEach((part,i)=>part.style.opacity=ease((t-starts[i])/.08));
    parts[3].style.setProperty('--fp-mark-width',ease((t-.64)/.16));
  }
  // E13: measure the underline in the local coordinates of the paraphrase.
  const checkCopy = section.querySelector('.fp-check');
  const comparison = tracks.querySelector('.fp-comparison');
  const trace = comparison.querySelector('.fp-trace');
  const original = comparison.querySelector('.fp-original');
  const statementBox = phrases.lastElementChild;
  function layoutTrace() {
    const word = parts[3];
    const x = 68+word.offsetLeft;
    const y = 93+word.offsetTop+word.offsetHeight-1.5;
    trace.setAttribute('d',compact.matches ?
      'M49 '+y+'V273H60' : 'M'+x+' '+y+'H49V273H60');
  }
  let tracing = false;
  function traceSource(t) {
    checkCopy.style.opacity = travel ? ease((t-.51)/.09) : 1;
    if(t<=0 && !tracing) return;
    tracing = t>0;
    const fade = ease(t/.18);
    const lift = ease((t-.18)/.3);
    const reveal = ease((t-.75)/.22);
    synthesisCopy.style.opacity *= 1-ease((t-.4)/.09);
    heading.style.opacity *= 1-fade;
    for(const node of [...lanes,phrases.firstElementChild]) {
      node.style.opacity = tracing ? 1-fade : '';
    }
    statementBox.setAttribute('y',285-192*lift);
    comparison.style.opacity = lift;
    trace.style.strokeDashoffset = 1-ease((t-.48)/.27);
    trace.style.opacity = 1-reveal;
    original.style.opacity = reveal;
    original.setAttribute('transform','translate(0 '+(14*(1-reveal))+')');
  }
  // E14. Preserve the E13 underline at entry and hold the last 28% still.
  const verdict = section.querySelector('.fp-verdict');
  const places = tracks.querySelectorAll('.fp-place');
  const periods = tracks.querySelectorAll('.fp-period');
  const originalWord = original.querySelector('.fp-caution');
  function compareClaims(t) {
    const place = ease((t-.22)/.16);
    const period = ease((t-.42)/.14);
    const certainty = ease((t-.60)/.12);
    checkCopy.style.opacity *= 1-ease((t-.42)/.09);
    verdict.style.opacity = travel ? ease((t-.52)/.08) : 1;
    for(const node of places) node.style.setProperty('--fp-line',100*place*(1-certainty)+'%');
    for(const node of periods) node.style.setProperty('--fp-line',100*period*(1-certainty)+'%');
    originalWord.style.setProperty('--fp-mark-width',certainty);
    if(t>0) parts[3].style.setProperty('--fp-mark-width',1-ease((t-.12)/.1)+certainty);
  }
  // E15. Let the sticky container release naturally into the source link.
  const signature = tracks.querySelector('.fp-signoff');
  const rule = signature.querySelector('path');
  function closeArticle(t) {
    const gather = ease((t-.25)/.37);
    const settle = ease((t-.62)/.23);
    if(t>0) {
      for(const word of [parts[3],originalWord]) {
        word.style.setProperty('--fp-mark-width',1-gather);
      }
    }
    signature.style.opacity = gather;
    rule.style.strokeDashoffset = 1-gather;
    rule.style.opacity = 1-settle;
    sheet.firstElementChild.style.opacity = .09*(1-settle);
    reference.setAttribute('x',360+12*settle);
  }
  // Each tick plays through the end of one scene. Manual scrolling stays native.
  const stops = [0,.35,1,1.3,2.1,2.4,3.1,3.45,4.35,4.65,5.55,5.85,6.6,7,7.95,8.3];
  const titles = ['Titelbladet','Källorna','Två frågor','Grammatikträdet','Läroboken',
    'Bild till text','Läsplanen','Arbetsordningen','Fem artiklar','Skrift och ljud',
    'Artikeln','Formuleringen','Tillbaka till källan','Jämförelsen','Avslutningen'];
  const controls = section.querySelector('.fp-steps');
  const [back,next] = controls.querySelectorAll('button');
  const counter = controls.querySelector('span');
  let playing = 0, destination = null, shown = -1;
  function cancelPlay() {
    cancelAnimationFrame(playing);
    playing = 0;
    destination = null;
  }
  function position() {
    return Math.max(0,Math.min(8.3,8.3*(scrollY-start)/travel));
  }
  function playTo(n) {
    if(!travel || n<0 || n>15) return;
    cancelPlay();
    destination = n;
    const from = scrollY;
    const to = Math.round(start+travel*stops[n]/8.3);
    const duration = Math.min(2100,700+Math.abs(to-from)/travel*8300);
    const begin = performance.now();
    function step(now) {
      const t = (now-begin)/duration;
      window.scrollTo({top:from+(to-from)*ease(t),behavior:'instant'});
      if(t<1) playing = requestAnimationFrame(step);
      else cancelPlay();
    }
    playing = requestAnimationFrame(step);
  }
  const ticks = titles.map((title,i)=>{
    const tick = document.createElement('button');
    tick.type = 'button';
    tick.title = (i+1)+' · '+title;
    tick.setAttribute('aria-label','Etapp '+(i+1)+' av 15, '+title);
    tick.addEventListener('click',()=>playTo(i+1));
    controls.querySelector('.fp-ticks').append(tick);
    return tick;
  });
  function navigate(direction) {
    if(!travel) return;
    const p = position();
    const n = destination!==null ? destination+direction :
      direction>0 ? stops.findIndex(v=>v>p+.002) : stops.findLastIndex(v=>v<p-.002);
    if(direction>0 && n===-1) {
      section.nextElementSibling.querySelector('a').focus({preventScroll:true});
      section.nextElementSibling.scrollIntoView({behavior:'smooth'});
    } else playTo(n);
  }
  back.addEventListener('click',()=>navigate(-1));
  next.addEventListener('click',()=>navigate(1));
  for(const event of ['wheel','touchstart','pointerdown','keydown']) {
    window.addEventListener(event,e=>{
      if(!controls.contains(e.target) || event==='wheel' || event==='touchstart' ||
        (event==='keydown' && e.key!=='Enter' && e.key!==' ')) cancelPlay();
    },{passive:true});
  }
  function updateSteps(progress) {
    if(!travel) return;
    const n = Math.max(1,stops.findIndex(v=>v>=Math.min(8.3,progress)-.002));
    const atEnd = progress>=8.298;
    const state = n*4+(atEnd?2:0)+(progress<=.002?1:0);
    if(state===shown) return;
    shown = state;
    counter.textContent = String(n).padStart(2,'0')+' / 15';
    ticks.forEach((tick,i)=>{
      if(i+1===n) tick.setAttribute('aria-current','step');
      else tick.removeAttribute('aria-current');
      tick.classList.toggle('fp-past',i+1<n);
    });
    back.setAttribute('aria-disabled',String(progress<=.002));
    next.title = atEnd ? 'Till källan och projektet' : 'Nästa etapp';
    next.setAttribute('aria-label',next.title);
  }
  function render() {
    frame = 0;
    const progress = travel ? 8.3*(scrollY-start)/travel : .35;
    updateSteps(progress);
    const t = progress/.35;
    const shrink = 1-ease((t-.2)/.45);
    thorn.setAttribute('transform', 'translate('+(350+10*shrink)+' '+(290+46*shrink)+') scale('+(1+4.4*shrink)+')');
    corners.style.strokeDasharray = '1';
    corners.style.strokeDashoffset = 1-ease((t-.2)/.45);
    const opening = ease((t-.65)/.2);
    sheets[0].style.opacity = opening;
    sources((progress-.35)/.65,opening);
    // A rounded scroll offset at the E02 stop still belongs to the title page.
    questions(progress<=1.002 ? 0 : (progress-1)/.3);
    grammar((progress-1.3)/.8);
    textbook((progress-2.1)/.3);
    scan((progress-2.4)/.7);
    readingPlan((progress-3.1)/.35);
    priorities((progress-3.45)/.9);
    study((progress-4.35)/.3);
    filterStudy((progress-4.65)/.9);
    composeArticle((progress-5.55)/.3);
    synthesize((progress-5.85)/.75);
    traceSource((progress-6.6)/.4);
    compareClaims((progress-7)/.95);
    closeArticle((progress-7.95)/.35);
  }
  function measure() {
    cancelPlay();
    const canPlay = !reduce.matches && innerHeight >= 600;
    button.hidden = !canPlay;
    root.toggleAttribute('data-fp', canPlay && !paused);
    if(stage.scrollHeight > stage.clientHeight+1) root.removeAttribute('data-fp');
    layoutFork();
    layoutMap();
    layoutStudy();
    layoutTrace();
    start = stage.parentElement.getBoundingClientRect().top + scrollY + section.clientTop;
    travel = root.hasAttribute('data-fp') ? section.clientHeight-stage.offsetHeight : 0;
    if(!paused && !travel) button.hidden = true;
    if(frame) cancelAnimationFrame(frame);
    render();
  }
  button.addEventListener('click', () => {
    paused = !paused;
    button.textContent = paused ? 'Visa med rörelse' : 'Läs utan rörelse';
    measure();
    stage.scrollIntoView({block:'start',behavior:'instant'});
  });
  addEventListener('scroll', () => {
    if(travel && !frame) frame = requestAnimationFrame(render);
  }, {passive:true});
  for(const name of ['load','resize','pageshow']) addEventListener(name,measure);
  reduce.addEventListener('change',measure);
  document.fonts.ready.then(measure);
  measure();
})();
