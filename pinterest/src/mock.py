import random
G="#1f8a4c"; G2="#7fc79a"; G3="#cfe9d8"
def heatmap(seed=1):
    r=random.Random(seed); months="Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    rows=""
    for m in months:
        cells="".join(f'<i style="background:{r.choice(["#e9eee9",G3,G2,G,G])}"></i>' for _ in range(31))
        rows+=f'<div class="hr"><b>{m}</b>{cells}</div>'
    return f'''<div class="sheet"><div class="st">Year heatmap <span>2027</span></div><div class="ss">Every green square = a day you posted</div>
<div class="hm">{rows}</div><div class="legend">Less <i style="background:#e9eee9"></i><i style="background:{G3}"></i><i style="background:{G2}"></i><i style="background:{G}"></i> More</div></div>'''
def calendar():
    days="Mon Tue Wed Thu Fri Sat Sun".split()
    head="".join(f"<th>{d}</th>" for d in days)
    tags=[("IG · Reel","#f6d3dc"),("LinkedIn","#d5e3f7"),("Pinterest","#f7dcd0"),("TikTok","#e2e2e2"),("Blog","#dff0d8"),("Newsletter","#efe3f7")]
    r=random.Random(3); body=""; d=-3
    for w in range(5):
        body+="<tr>"
        for c in range(7):
            d+=1
            if 1<=d<=31:
                t="".join(f'<em style="background:{x[1]}">{x[0]}</em>' for x in r.sample(tags,r.choice([0,1,1,2])))
                body+=f"<td><u>{d}</u>{t}</td>"
            else: body+="<td class=x></td>"
        body+="</tr>"
    return f'<div class="sheet"><div class="st">January 2027 <span>Month view</span></div><table class="cal"><tr>{head}</tr>{body}</table></div>'
def goals():
    g=[("Earn $60,000 this year",64,"On track"),("Raise my rate by 15%",100,"Done"),("Land 3 retainer clients",67,"Behind"),("Post weekly on LinkedIn",45,"On track"),("Launch a digital product",30,"On track"),("Take 4 weeks off",50,"On track"),("Read 12 business books",58,"On track"),("Build an email list of 500",22,"Behind")]
    col={"On track":("#e3f3e8",G),"Done":("#e6ecf6","#3459a8"),"Behind":("#fbe4e1","#c2412f")}
    rows="".join(f'<div class="gr"><span>{n}</span><div class="bar"><i style="width:{p}%"></i></div><b>{p}%</b><em style="background:{col[s][0]};color:{col[s][1]}">{s}</em></div>' for n,p,s in g)
    q="".join(f'<div class="q"><b>Q{i}</b><span>Review</span></div>' for i in range(1,5))
    return f'<div class="sheet"><div class="st">2027 goals <span>8 goals · 4 reviews</span></div>{rows}<div class="qs">{q}</div></div>'
def dashboard():
    bars="".join(f'<i style="height:{h}%"></i>' for h in [35,48,30,55,62,50,70,66,58,75,80,92])
    kp=[("Earned so far","$56,450"),("% of yearly goal","94%"),("Avg per month","$3,550"),("Best month","December"),("Top client","Lumen Apps"),("Hourly rate","$48.20")]
    k="".join(f'<div class="kp"><span>{a}</span><b>{b}</b></div>' for a,b in kp)
    return f'<div class="sheet"><div class="st">Dashboard <span>2027</span></div><div class="kps">{k}</div><div class="ss">Goal vs earned by month</div><div class="bars">{bars}</div><div class="mo">J F M A M J J A S O N D</div></div>'
def decks():
    names=[("Proposal","#2e5d4b"),("Pitch","#c8673a"),("Kickoff","#3b4f86"),("Monthly report","#7a3e6e"),("Webinar","#2f6f86")]
    s="".join(f'<div class="dk" style="background:{c}"><small>DECK {i+1}</small><b>{n}</b><span></span><span style="width:60%"></span><div class="dkm"><i></i><i></i><i></i></div></div>' for i,(n,c) in enumerate(names))
    return f'<div class="sheet dark"><div class="st">Deck library <span>5 decks · Google Slides</span></div><div class="dks">{s}<div class="dk more"><b>Example content included</b></div></div></div>'
def invoice():
    items=[("Website copy — 5 pages","1","$1,200.00"),("Brand voice guide","1","$450.00"),("Revisions (hours)","3","$180.00")]
    rows="".join(f"<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>" for a,b,c in items)
    return f'''<div class="sheet inv"><div class="ih"><div><b>Your Studio Name</b><small>hello@yourstudio.com</small></div><div class="it">INVOICE<small>#2027-014</small></div></div>
<div class="ib"><div><small>Bill to</small><b>Client Co.</b></div><div><small>Issued</small><b>Jan 12, 2027</b></div><div><small>Due</small><b>Jan 26, 2027</b></div></div>
<table class="itab"><tr><th>Item</th><th>Qty</th><th>Amount</th></tr>{rows}</table><div class="itot">Total <b>$1,830.00</b></div>
<div class="trk"><span class="paid">Paid</span><span class="due">Due in 4 days</span><span class="over">Overdue</span></div></div>'''
MOCK={"heatmap":heatmap,"calendar":calendar,"goals":goals,"dashboard":dashboard,"decks":decks,"invoice":invoice}
def slide(title, kind, accent="#2e5d4b"):
    if kind=="tiers":
        inner="".join(f'<div class="tier{" hi" if i==1 else ""}"><small>{n}</small><b>{p}</b><span></span><span></span><span></span></div>' for i,(n,p) in enumerate([("Starter","$1,500"),("Growth","$3,200"),("Partner","$5,800")]))
        body=f'<div class="tiers">{inner}</div>'
    elif kind=="market":
        body='<div class="mk"><div class="c1">TAM<br><b>$4.2B</b></div><div class="c2">SAM<br><b>$610M</b></div><div class="c3">SOM<br><b>$38M</b></div></div>'
    elif kind=="timeline":
        st=["Kickoff","Discovery","Design","Approval","Build","Launch"]
        body='<div class="tl">'+"".join(f'<div><i class="{ "ap" if s=="Approval" else ""}"></i><small>{s}</small></div>' for s in st)+'</div>'
    elif kind=="report":
        bars="".join(f'<i style="height:{h}%"></i>' for h in [40,52,47,60,72,85])
        body=f'<div class="rp"><div class="rk"><div><small>Sessions</small><b>18.4k</b><em>+12%</em></div><div><small>Leads</small><b>236</b><em>+9%</em></div><div><small>Conv. rate</small><b>3.1%</b><em>+0.4</em></div></div><div class="rb">{bars}</div></div>'
    elif kind=="agenda":
        body='<div class="ag">'+"".join(f'<div><b>{i:02d}</b>{t}</div>' for i,t in enumerate(["Welcome & intro","Section 1","Section 2","Section 3","Recap","Offer","Q&A"],1))+'</div>'
    else: body=""
    return f'<div class="slide" style="--ac:{accent}"><div class="sh"><small>{title.upper()}</small><span></span></div>{body}<div class="sf"><i></i><i></i></div></div>'
DECKS={"proposal":("Pricing options","tiers","#2e5d4b"),"pitch":("Market size","market","#c8673a"),"kickoff":("Timeline & approvals","timeline","#3b4f86"),"report":("This month in numbers","report","#7a3e6e"),"webinar":("Today's agenda","agenda","#2f6f86")}
def deck(k):
    t,kind,ac=DECKS[k]
    return f'<div class="deckstack"><div class="ghost g2" style="background:{ac}"></div><div class="ghost g1" style="background:{ac}"></div>{slide(t,kind,ac)}</div>'
for _k in DECKS: MOCK["deck_"+_k]=(lambda k=_k: deck(k))
