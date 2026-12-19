"""생활 계산기 페이지 (사이트의 중심, 2026-11-08). 계산은 브라우저 JS, 값은 주소(?a=..)에 담겨 공유된다.

요금 기준은 근사치다: 한전 주택용 저압 기타계절(11월 기준) 누진 3단계, 기후환경요금 9원/kWh,
연료비조정 5원/kWh, 부가세 10%, 전력기금 2.7%. 실제 고지서와 다를 수 있다고 화면에 밝힌다.
"""
from __future__ import annotations

COMMON_JS = r"""
const $=s=>document.querySelector(s);
const fmt=n=>Math.round(n).toLocaleString('ko-KR')+'원';
// 한전 주택용 저압, 기타계절 근사
function bill(kwh){kwh=Math.max(0,kwh);
 const t=[[200,910,120.0],[400,1600,214.6],[1e9,7300,307.3]];let e=0,prev=0,base=910;
 for(const [lim,b,r] of t){if(kwh>prev){base=b;e+=(Math.min(kwh,lim)-prev)*r;}prev=lim;}
 const sub=base+e+kwh*9+kwh*5;return Math.floor((sub+Math.floor(sub*0.1/10)*10+Math.floor(sub*0.027/10)*10)/10)*10;}
function readQS(ids){const q=new URLSearchParams(location.search);ids.forEach(i=>{if(q.has(i))$('#'+i).value=q.get(i)});}
function shareURL(ids){const q=new URLSearchParams();ids.forEach(i=>q.set(i,$('#'+i).value));return location.origin+location.pathname+'?'+q;}
function bindShare(ids){$('#share').addEventListener('click',async()=>{const u=shareURL(ids);
 try{await navigator.clipboard.writeText(u);$('#shareMsg').textContent='링크를 복사했어요. 카톡이나 스레드에 붙여 넣으세요.';}
 catch(e){$('#shareMsg').textContent=u;}});}
"""

CALCS = [
    {
        "slug": "electric",
        "title": "전기요금 계산기 (1kWh 가격·누진제 반영)",
        "h1": "이 가전, 한 달 전기요금 얼마 늘까?",
        "lede": "1kWh 가격은 우리 집 사용량에 따라 약 150원에서 360원까지 달라요. 소비전력과 사용 시간만 넣으면 누진제를 반영해 한 달에 늘어나는 요금을 계산합니다.",
        "form": """
<label>소비전력 (W)<input id="w" type="number" inputmode="numeric" value="300" min="0"></label>
<label>하루 사용 시간<input id="h" type="number" inputmode="decimal" value="8" min="0" max="24" step="0.5"></label>
<label>한 달 사용 일수<input id="d" type="number" inputmode="numeric" value="30" min="0" max="31"></label>
<label>우리 집 평소 월 사용량 (kWh, 고지서)<input id="base" type="number" inputmode="numeric" value="300" min="0"></label>""",
        "ids": ["w", "h", "d", "base"],
        "js": """
function run(){const add=$('#w').value*$('#h').value*$('#d').value/1000, base=+$('#base').value;
 const before=bill(base), after=bill(base+add), diff=after-before;
 $('#out').innerHTML=`<div><span>이 가전 사용량</span><span>${add.toFixed(1)} kWh</span></div>
 <div><span>평소 요금</span><span>${fmt(before)}</span></div><div><span>가전 추가 후</span><span>${fmt(after)}</span></div>
 <div class="sum"><span>한 달 늘어나는 요금</span><span>${fmt(diff)}</span></div>
 <div><span>1kWh당 실제 단가</span><span>${add>0?fmt(diff/add):'-'}</span></div>`;
 const avg=300, pct=Math.round((base-avg)/avg*100);
 $('#cmp').textContent= Math.abs(pct)<5?`우리 집 사용량은 가구 평균(약 ${avg}kWh)과 비슷해요. 이미 200kWh를 넘어서 이 가전 전기는 1kWh에 214.6원 이상 구간에서 계산됩니다.`: pct>=0?`우리 집 사용량은 가구 평균(약 ${avg}kWh)보다 ${pct}% 많아요. 200·400kWh를 넘는 순간 단가가 뛰어서, 같은 가전도 더 비싸게 듭니다.`
  :`우리 집 사용량은 가구 평균(약 ${avg}kWh)보다 ${-pct}% 적어요. 200kWh 안쪽이면 가장 싼 단가 구간이에요.`;}""",
        "body": """<h2>1kWh 가격은 얼마예요?</h2>
<p>한 가지 값이 아니라 <b>우리 집이 한 달에 몇 kWh를 쓰느냐</b>에 따라 달라요. 전력량요금에 기후환경요금·연료비조정(합쳐서 1kWh에 14원)을 더하고, 부가세 10%와 전력기금 2.7%까지 붙이면 실제로 내는 1kWh 가격은 이 정도예요.</p>
<table class="ctable"><tr><th>한 달 사용량 구간</th><th>전력량요금</th><th>세금까지 붙인 1kWh 가격</th></tr>
<tr><td>200kWh까지</td><td>120원</td><td>약 151원</td></tr>
<tr><td>201~400kWh</td><td>214.6원</td><td>약 258원</td></tr>
<tr><td>400kWh 초과</td><td>307.3원</td><td>약 362원</td></tr></table>
<p>기본요금은 따로예요. 200kWh 이하 910원, 400kWh 이하 1,600원, 400kWh를 넘으면 7,300원이라 400kWh 경계를 넘는 달은 기본요금만 5,700원이 더 붙어요. 위 계산기의 '1kWh당 실제 단가' 줄은 기본요금 변화까지 넣어서, 이 가전 때문에 늘어난 요금을 늘어난 kWh로 나눈 값이에요.</p>
<h2>삼촌의 설명</h2>
<p>전기요금은 쓴 만큼 똑같이 오르지 않습니다. 한 달 200kWh까지는 1kWh에 120원이지만, 200kWh를 넘는 부분은 214.6원, 400kWh를 넘는 부분은 307.3원입니다. 그래서 평소 350kWh를 쓰는 집에 가습기를 들이면, 가습기가 쓰는 전기는 214.6원 구간에서 계산되고 400kWh를 넘기면 307.3원 구간으로 넘어갑니다.</p>
<p>소비전력은 제품 뒷면 스티커나 상세페이지의 "정격 소비전력"을 보세요. 최대값이 적혀 있으니 실제 요금은 보통 계산보다 조금 적게 나옵니다.</p>""",
        "category": "humidify",
    },
    {
        "slug": "aliexpress",
        "title": "알리익스프레스 관세 계산기 (직구 면세 한도 150달러·부가세)",
        "h1": "알리에서 사면 진짜 얼마일까?",
        "lede": "알리 직구 관세는 물품가가 150달러(미국 발송은 200달러)를 넘을 때만 붙어요. 원화 가격과 환율을 넣으면 달러로 한도를 넘는지, 넘으면 관세·부가세가 얼마인지 계산해서 국내가와 비교합니다.",
        "form": """
<label>알리 상품가 (원, 수량 포함)<input id="p" type="number" inputmode="numeric" value="180000" min="0"></label>
<label>배송비 (원)<input id="s" type="number" inputmode="numeric" value="0" min="0"></label>
<label>달러 환율 (원)<input id="fx" type="number" inputmode="numeric" value="1400" min="1"></label>
<label>관세율 (%)<input id="duty" type="number" inputmode="decimal" value="8" min="0" step="0.5"></label>
<label>국내 최저가 (원, 쿠팡 등)<input id="kr" type="number" inputmode="numeric" value="259000" min="0"></label>""",
        "ids": ["p", "s", "fx", "duty", "kr"],
        "js": """
function run(){const p=+$('#p').value,s=+$('#s').value,fx=+$('#fx').value,r=$('#duty').value/100,kr=+$('#kr').value;
 const usd=p/fx, over=usd>150; let tax=0;
 if(over){const cv=p+s, d=Math.floor(cv*r), vat=Math.floor((cv+d)*0.1); tax=d+vat;}
 const total=p+s+tax, diff=kr-total;
 $('#out').innerHTML=`<div><span>상품가 (달러 환산)</span><span>$${usd.toFixed(0)}</span></div>
 <div><span>면세 한도 $150</span><span>${over?'넘음':'안 넘음'}</span></div>
 <div><span>관세 + 부가세</span><span>${fmt(tax)}</span></div>
 <div class="sum"><span>알리 실제가</span><span>${fmt(total)}</span></div>
 <div><span>국내가와 차이</span><span>${diff>=0?fmt(diff)+' 쌈':fmt(-diff)+' 비쌈'}</span></div>`;
 $('#cmp').textContent= over?`면세 한도를 $${(usd-150).toFixed(0)} 넘었어요. 세금 ${fmt(tax)}이 붙어서 차액이 줄었습니다.`
  : usd>130?`면세 한도까지 $${(150-usd).toFixed(0)} 남았어요. 같은 날 도착하는 다른 주문과 합쳐지면 세금이 붙을 수 있어요.`
  :'면세 한도 안이에요. 세금 없이 상품가와 배송비만 내면 됩니다.';}""",
        "body": """<h2>원화 가격과 달러 가격, 왜 따로 봐야 하나요?</h2>
<p>알리 화면에는 원화로 보여도 <b>면세 한도는 달러로 따져요.</b> 그래서 같은 원화 가격이라도 환율에 따라 한도를 넘기도 하고 안 넘기도 해요.</p>
<table class="ctable"><tr><th>환율 (1달러)</th><th>150달러를 원화로</th></tr>
<tr><td>1,350원</td><td>약 202,500원</td></tr>
<tr><td>1,400원</td><td>약 210,000원</td></tr>
<tr><td>1,450원</td><td>약 217,500원</td></tr></table>
<p>장바구니 합계가 20만 원 언저리라면 그날 환율로 위 계산기에 넣어 보세요. 환율 칸만 바꿔도 결과가 '안 넘음'에서 '넘음'으로 바뀌는 걸 볼 수 있어요.</p>
<h2>삼촌의 설명</h2>
<p>해외에서 개인이 쓸 물건을 살 때는 물품가격이 미화 150달러(미국 발송은 200달러) 이하면 관세와 부가세가 면제됩니다. 넘으면 상품가와 배송비를 더한 금액에 관세(품목마다 다르고 보통 8% 안팎)가 붙고, 거기에 다시 부가세 10%가 붙습니다.</p>
<p>주의할 점은 합산과세입니다. 같은 날 한국에 도착한 물건은 따로 주문했어도 합쳐서 한도를 따질 수 있습니다. 환율이 오르면 같은 원화 가격도 달러로는 한도에 더 가까워집니다. 정확한 관세율은 관세청 "관세율 조회"에서 품목별로 확인하세요.</p>
<h2>알리 결제, 원화로 낼까 달러로 낼까?</h2>
<p>결제 화면에서 통화를 고를 수 있다면 <b>달러(현지 통화)로 내는 쪽이 보통 덜 듭니다.</b> 해외 가맹점에서 원화로 결제하면 '해외 원화결제(DCC)'가 되어, 카드 해외 수수료와 별도로 원화 환산 수수료가 약 3~8% 더 붙을 수 있어요(금융감독원 안내).</p>
<table class="ctable"><tr><th>결제 통화</th><th>붙는 비용</th></tr>
<tr><td>달러</td><td>카드 해외 결제 수수료(보통 1%대)</td></tr>
<tr><td>원화(해외 원화결제)</td><td>위 수수료 + 원화 환산 수수료 약 3~8%</td></tr></table>
<p>카드사 앱이나 고객센터에서 '해외 원화결제 차단'을 신청해 두면 실수로 원화 결제가 되는 걸 막을 수 있어요. 알리 화면에 처음부터 원화로 표시된 가격과 결제 단계에서 고르는 통화는 다를 수 있으니, 결제 직전 화면과 카드 명세서를 한 번 확인하세요.</p>""",
        "category": "",
    },
    {
        "slug": "heater",
        "title": "라디에이터·온풍기·전기요 전기세 비교 계산기",
        "h1": "전기요 vs 온풍기 vs 라디에이터, 한 달에 얼마?",
        "lede": "라디에이터 전기세는 평균 1,000W를 하루 4시간 쓰면 평소 250kWh 집에서 한 달 약 3만 원이에요. 전기요·온풍기·라디에이터를 같은 조건으로 놓고 우리 집 누진 구간에서 한 달 요금을 비교합니다.",
        "form": """
<label>하루 사용 시간<input id="h" type="number" inputmode="decimal" value="8" min="0" max="24" step="0.5"></label>
<label>한 달 사용 일수<input id="d" type="number" inputmode="numeric" value="30" min="0" max="31"></label>
<label>우리 집 평소 월 사용량 (kWh)<input id="base" type="number" inputmode="numeric" value="300" min="0"></label>
<label>전기요 (W)<input id="w1" type="number" inputmode="numeric" value="100" min="0"></label>
<label>온풍기 (W)<input id="w2" type="number" inputmode="numeric" value="2000" min="0"></label>
<label>라디에이터 (W, 평균)<input id="w3" type="number" inputmode="numeric" value="1000" min="0"></label>""",
        "ids": ["h", "d", "base", "w1", "w2", "w3"],
        "js": """
function run(){const hd=$('#h').value*$('#d').value/1000, base=+$('#base').value, b0=bill(base);
 const rows=[['전기요',+$('#w1').value],['온풍기',+$('#w2').value],['라디에이터',+$('#w3').value]].map(([n,w])=>[n,bill(base+w*hd)-b0,w*hd]);
 $('#out').innerHTML=rows.map(([n,c,k])=>`<div><span>${n} (${k.toFixed(0)} kWh)</span><span>${fmt(c)}</span></div>`).join('');
 const lo=rows.reduce((a,b)=>a[1]<b[1]?a:b), hi=rows.reduce((a,b)=>a[1]>b[1]?a:b);
 $('#cmp').textContent=`${hi[0]} 대신 ${lo[0]}를 쓰면 한 달 ${fmt(hi[1]-lo[1])} 아낍니다. 온풍기는 방 공기를, 전기요는 몸 닿는 곳만 데운다는 차이가 있어요.`;}""",
        "body": """<h2>삼촌의 설명</h2>
<p>전기 난방기기 요금은 소비전력이 거의 전부를 정합니다. 전기요는 100W 안팎이라 밤새 켜도 부담이 적지만, 온풍기는 2,000W 안팎이라 한 시간에 전기요 스무 시간 분량을 씁니다. 라디에이터는 온도에 도달하면 꺼졌다 켜지기를 반복해서 실제 평균은 최대 소비전력의 절반 정도로 잡았습니다.</p>
<p>난방기기는 누진 구간을 넘기기 쉬운 가전입니다. 겨울에 사용량이 400kWh를 넘기면 넘는 부분은 1kWh에 307원이 됩니다. 전기 안전을 위해 KC 인증 제품을 쓰고, 멀티탭 하나에 여러 난방기기를 꽂지 마세요.</p>""",
        "category": "heat",
    },
    {
        "slug": "heating",
        "title": "난방비 계산기 (보일러 온도 1도·외출 모드·온풍기 비교)",
        "h1": "보일러 1도 낮추면, 외출 모드 쓰면 한 달 얼마 아낄까?",
        "lede": "지난달 도시가스 고지서 금액만 넣으면 됩니다. 설정 온도를 낮출 때, 외출 모드를 쓸 때 아끼는 돈과 온풍기로 같은 열을 낼 때 드는 돈을 한 번에 계산합니다.",
        "form": """
<label>지난달 도시가스 요금 (원, 고지서)<input id="gb" type="number" inputmode="numeric" value="150000" min="0" step="1000"></label>
<label>설정 온도를 몇 도 낮출까요 (℃)<input id="dn" type="number" inputmode="decimal" value="1" min="0" max="5" step="0.5"></label>
<label>하루 외출 시간 (집이 비는 시간)<input id="oh" type="number" inputmode="decimal" value="9" min="0" max="24" step="0.5"></label>
<label>외출 중 낮추는 온도 (℃, 외출 모드)<input id="od" type="number" inputmode="decimal" value="3" min="0" max="10" step="0.5"></label>
<label>온풍기 소비전력 (W)<input id="hw" type="number" inputmode="numeric" value="2000" min="0"></label>
<label>온풍기 하루 사용 시간<input id="hh" type="number" inputmode="decimal" value="3" min="0" max="24" step="0.5"></label>
<label>우리 집 평소 월 전기 사용량 (kWh)<input id="base" type="number" inputmode="numeric" value="300" min="0"></label>
<label>보일러 효율 (%, 제품 표시값)<input id="eff" type="number" inputmode="numeric" value="90" min="50" max="110"></label>""",
        "ids": ["gb", "dn", "oh", "od", "hw", "hh", "base", "eff"],
        "js": """
// 서울도시가스 주택용 단가 22.5268원/MJ, 기본요금 월 1,250원(2026-11-01 단가표). 부가세 10%를 더해 계산.
// 정책브리핑(2017-12-06): 실내 온도 1도 낮추면 난방비 약 7% 절약 → 외출 시간만큼 비례해서 적용.
const GAS=22.5268, GBASE=1250, PER=0.07, won=n=>Math.round(n/10)*10;
function run(){const gb=+$('#gb').value, dn=Math.max(0,+$('#dn').value), oh=Math.min(24,Math.max(0,+$('#oh').value)), od=Math.max(0,+$('#od').value);
 const use=Math.max(0,gb/1.1-GBASE), mj=use/GAS, var1=use*1.1;
 const r1=Math.min(PER*dn,.5), r2=Math.min(PER*od*oh/24,.5), s1=var1*r1, s2=var1*r2, both=var1*Math.min(r1+r2,.6);
 const kwh=$('#hw').value/1000*$('#hh').value*30, base=+$('#base').value, eff=Math.max(.5,$('#eff').value/100);
 const elec=bill(base+kwh)-bill(base), gas=kwh*3.6/eff*GAS*1.1, x=gas>0?elec/gas:0;
 $('#out').innerHTML=`<div><span>지난달 가스 사용량 (추정)</span><span>${Math.round(mj).toLocaleString('ko-KR')} MJ</span></div>
 <div><span>설정 온도 ${dn}도 낮추기</span><span>−${fmt(won(s1))}</span></div>
 <div><span>외출 모드 (하루 ${oh}시간, ${od}도 낮춤)</span><span>−${fmt(won(s2))}</span></div>
 <div class="sum"><span>둘 다 하면 한 달</span><span>−${fmt(won(both))}</span></div>
 <div><span>겨울 4달(12~3월)이면</span><span>−${fmt(won(both*4))}</span></div>
 <div><span>온풍기 한 달 전기요금 (${kwh.toFixed(0)} kWh)</span><span>${fmt(elec)}</span></div>
 <div><span>같은 열을 보일러로 내면</span><span>${fmt(won(gas))}</span></div>`;
 $('#cmp').textContent= (dn>0?`설정 온도 ${dn}도만 낮춰도 한 달 ${fmt(won(s1))} 아껴요.`:`외출 모드만 써도 한 달 ${fmt(won(s2))} 아껴요.`)
  +(x>=1.2?` 같은 열이면 온풍기가 보일러보다 ${x.toFixed(1)}배 비싸요.`:'');}""",
        "body": """<h2>삼촌의 설명</h2>
<p>도시가스 요금은 쓴 양(MJ)에 단가를 곱하고 기본요금과 부가세를 더해서 나옵니다. 서울도시가스의 2026년 11월 1일 단가표를 보면 주택용(난방·취사)은 1MJ에 22.5268원, 기본요금은 한 달 1,250원입니다. 이 계산기는 고지서 금액에서 부가세 10%와 기본요금을 빼서 지난달에 쓴 가스양을 거꾸로 추정합니다.</p>
<p>정부 정책브리핑(2017년 12월 6일)은 "1도만 낮춰도 난방비의 7%를 절약할 수 있다"고 안내합니다. 겨울철 적정 실내 온도는 18~20도이고, 짧게 나갈 때는 2~3도 낮게 틀거나 외출 모드로 바꾸라고 합니다. 보일러를 완전히 껐다가 다시 켜면 집을 데우는 데 에너지가 많이 들기 때문이에요. 외출 모드 절약액은 이 7% 기준을 집이 비는 시간만큼 나눠 적용한 어림값입니다.</p>
<p>온풍기는 전기를 거의 그대로 열로 바꾸지만 전기요금 단가가 높고 누진제가 붙습니다. 그래서 같은 양의 열이라도 보일러로 내는 것보다 비싸게 듭니다. 방 하나만 잠깐 데울 때는 온풍기가 편하지만, 오래 켤수록 차이가 커져요. 전기요·라디에이터까지 비교하려면 <a href="heater.html">난방기기 전기요금 비교 계산기</a>를 써 보세요.</p>
<p>계산에 쓴 자료: <a href="https://www.seoulgas.co.kr/mobile/payment/gasPayTable" rel="nofollow noopener" target="_blank">서울도시가스 요금표</a>(2026-11-01 시행), <a href="https://www.korea.kr/briefing/policyBriefingView.do?newsId=148845570" rel="nofollow noopener" target="_blank">정책브리핑 '알쏭달쏭 난방비 절약법 Q&amp;A'</a>(2017-12-06), 전기요금은 한전 주택용 누진 요금 근사치. 경기·인천 등 다른 지역은 단가가 조금 다르고, 고지서에는 온수·취사에 쓴 가스도 섞여 있어서 실제 절약액은 이보다 적을 수 있습니다.</p>""",
        "category": "",
    },
    {
        "slug": "standby",
        "title": "대기전력 전기요금 계산기 (꽂아만 둔 가전)",
        "h1": "꽂아만 둔 가전, 1년에 얼마 샐까?",
        "lede": "끄고 꽂아 둔 가전의 대기전력을 넣으면, 우리 집 누진 구간에서 한 달·1년 요금이 얼마인지 계산합니다.",
        "form": """
<label>가전 1 대기전력 (W, 예: 셋톱박스)<input id="a" type="number" inputmode="decimal" value="10" min="0" step="0.1"></label>
<label>가전 2 대기전력 (W, 예: 컴퓨터·모니터)<input id="b" type="number" inputmode="decimal" value="3" min="0" step="0.1"></label>
<label>가전 3 대기전력 (W, 예: 꽂아 둔 충전기 여러 개)<input id="c" type="number" inputmode="decimal" value="2" min="0" step="0.1"></label>
<label>하루에 꺼져 있는 시간<input id="off" type="number" inputmode="decimal" value="20" min="0" max="24" step="0.5"></label>
<label>우리 집 평소 월 사용량 (kWh, 고지서)<input id="base" type="number" inputmode="numeric" value="300" min="0"></label>""",
        "ids": ["a", "b", "c", "off", "base"],
        "js": """
function run(){const w=(+$('#a').value)+(+$('#b').value)+(+$('#c').value), kwh=w*$('#off').value*30/1000, base=+$('#base').value;
 const month=bill(base)-bill(Math.max(0,base-kwh)), year=month*12;
 $('#out').innerHTML=`<div><span>대기전력 합계</span><span>${w.toFixed(1)} W</span></div>
 <div><span>한 달 대기 사용량</span><span>${kwh.toFixed(1)} kWh</span></div>
 <div><span>한 달 대기 요금</span><span>${fmt(month)}</span></div>
 <div class="sum"><span>1년이면</span><span>${fmt(year)}</span></div>`;
 $('#cmp').textContent= base>200&&base-kwh<=200?`대기전력만 줄여도 첫 구간(200kWh 이하)으로 내려갈 수 있어요. 그러면 전체 단가가 낮아집니다.`
  : w>=10?`대기전력 ${w.toFixed(0)}W는 전구 하나를 1년 내내 켜 둔 것과 비슷한 수준이에요. 개별 스위치 멀티탭으로 끄면 이만큼 아낍니다.`
  :'대기전력이 크지 않은 편이에요. 오래 안 쓰는 가전만 플러그를 뽑아도 충분합니다.';}""",
        "body": """<h2>삼촌의 설명</h2>
<p>대기전력은 가전을 껐는데도 플러그가 꽂혀 있어서 새는 전기입니다. 리모컨 신호를 기다리는 TV·셋톱박스, 시계가 켜진 전자레인지, 꽂아 둔 충전기가 대표적이에요. 한 대에 몇 와트라 작아 보여도 하루 20시간, 1년 내내 새기 때문에 합치면 눈에 띕니다.</p>
<p>대기전력은 제품마다 크게 달라서 직접 재 보는 게 가장 정확합니다. 전력량을 보여 주는 스마트 플러그나 전력 측정기를 콘센트와 가전 사이에 끼우고, 가전을 끈 상태의 숫자를 적어 넣으세요. 측정기가 없으면 제품 설명서의 '대기전력' 항목을 보면 됩니다. 위에 들어 있는 값은 계산을 보여 주기 위한 예시입니다.</p>
<p>누진제 때문에 같은 1kWh라도 집마다 값이 다릅니다. 이 계산기는 평소 사용량에서 대기전력만큼을 뺐을 때 요금이 얼마나 줄어드는지로 계산합니다.</p>
<h2>예시로 계산해 보면</h2>
<p>셋톱박스 10W, 컴퓨터·모니터 3W, 충전기 몇 개 2W를 합치면 15W입니다. 하루 20시간씩 30일이면 15W × 20시간 × 30일 = 9kWh가 한 달 동안 새요. 평소 300kWh를 쓰는 집(두 번째 누진 구간)이라면 세금과 기금까지 붙어 한 달 2천 원 안팎, 1년이면 2만 원대가 됩니다. 큰돈은 아니지만 스위치 하나로 줄일 수 있는 돈이에요.</p>
<h2>끄면 안 되는 것과 끄기 좋은 것</h2>
<p>냉장고·김치냉장고, 인터넷 공유기, 도어록·보안 장비처럼 늘 켜져 있어야 하는 가전은 계산에서 빼세요. 셋톱박스는 새벽에 업데이트를 받는 제품이 있어 매일 끄면 켤 때 오래 걸릴 수 있습니다. 반대로 거의 안 쓰는 방의 TV, 계절 가전, 충전이 끝난 충전기는 개별 스위치 멀티탭으로 끄기 좋은 대상입니다. 멀티탭 하나에 묶어 두면 외출할 때 한 번에 끌 수 있어요.</p>""",
        "category": "living",
    },
    {
        "slug": "humidifier",
        "title": "가습기 종류별 전기요금 비교 계산기",
        "h1": "초음파 vs 가열식 vs 복합식, 가습기 전기요금은?",
        "lede": "가습기는 방식에 따라 소비전력이 열 배 넘게 차이 납니다. 우리 집 누진 구간에서 한 달 요금을 나란히 비교합니다.",
        "form": """
<label>하루 사용 시간<input id="h" type="number" inputmode="decimal" value="10" min="0" max="24" step="0.5"></label>
<label>한 달 사용 일수<input id="d" type="number" inputmode="numeric" value="30" min="0" max="31"></label>
<label>우리 집 평소 월 사용량 (kWh)<input id="base" type="number" inputmode="numeric" value="300" min="0"></label>
<label>초음파식 (W)<input id="w1" type="number" inputmode="numeric" value="30" min="0"></label>
<label>가열식 (W)<input id="w2" type="number" inputmode="numeric" value="300" min="0"></label>
<label>복합식 (W, 평균)<input id="w3" type="number" inputmode="numeric" value="120" min="0"></label>""",
        "ids": ["h", "d", "base", "w1", "w2", "w3"],
        "js": """
function run(){const hd=$('#h').value*$('#d').value/1000, base=+$('#base').value, b0=bill(base);
 const rows=[['초음파식',+$('#w1').value],['가열식',+$('#w2').value],['복합식',+$('#w3').value]].map(([n,w])=>[n,bill(base+w*hd)-b0,w*hd]);
 $('#out').innerHTML=rows.map(([n,c,k])=>`<div><span>${n} (${k.toFixed(0)} kWh)</span><span>${fmt(c)}</span></div>`).join('');
 const lo=rows.reduce((a,b)=>a[1]<b[1]?a:b), hi=rows.reduce((a,b)=>a[1]>b[1]?a:b);
 $('#cmp').textContent=`${hi[0]} 대신 ${lo[0]}을 쓰면 한 달 ${fmt(hi[1]-lo[1])} 덜 냅니다. 대신 방식마다 세척 방법과 소음이 달라요.`;}""",
        "body": """<h2>삼촌의 설명</h2>
<p>가습기 전기요금은 물을 어떻게 수증기로 만드느냐에 달려 있습니다. 초음파식은 진동으로 물을 잘게 쪼개서 소비전력이 수십 와트 수준이고, 가열식은 물을 끓여서 수백 와트를 씁니다. 복합식은 물을 살짝 데운 뒤 초음파로 뿜는 방식이라 그 중간이에요.</p>
<p>위에 들어 있는 소비전력은 계산을 보여 주기 위한 예시입니다. 가지고 있거나 보고 있는 제품의 상세페이지에서 '정격 소비전력'을 찾아 바꿔 넣으세요. 가열식은 물이 끓기 시작한 뒤에는 전력을 조금 덜 쓰는 제품도 있어서 실제 요금은 계산보다 적을 수 있습니다.</p>
<p>요금만 보면 초음파식이 가장 싸지만, 물통과 진동판을 자주 씻어야 하고 수돗물 속 성분이 하얀 가루로 내려앉을 수 있습니다. 가열식은 요금이 더 나오는 대신 끓인 수증기를 내보냅니다. 겨울 내내 켜 둘 가습기라면 요금과 관리 시간을 같이 따져 보세요.</p>
<h2>예시로 계산해 보면</h2>
<p>하루 10시간, 한 달 30일 켜면 초음파식(30W)은 9kWh, 복합식(120W)은 36kWh, 가열식(300W)은 90kWh를 더 씁니다. 평소 300kWh를 쓰는 집이라면 세금과 기금을 포함해 초음파식은 한 달 2천 원 안팎, 가열식은 2만 원 안팎이 더 나와요. 같은 가습이라도 방식에 따라 한 겨울(4개월) 요금이 7만 원 안팎 벌어질 수 있습니다.</p>
<h2>요금을 줄이는 습관</h2>
<p>실내 습도는 40~60%면 충분하다고 알려져 있어요. 습도계를 하나 두고 그 범위에 들어오면 끄거나 약하게 돌리면 사용 시간이 줄어듭니다. 잘 때만 켜는 집이라면 하루 시간을 8시간으로 바꿔 넣어 보세요. 가열식은 타이머 기능을 쓰면 새벽에 불필요하게 끓이는 시간을 줄일 수 있습니다.</p>""",
        "category": "humidify",
    },
    {
        "slug": "installment",
        "title": "카드 할부 수수료 계산기 (할인 vs 수수료)",
        "h1": "할인받아 할부로 사면, 수수료가 할인을 다 먹을까?",
        "lede": "결제 금액·할부 개월·연 수수료율만 넣으면 총 할부 수수료와 매달 낼 돈을 계산하고, 받은 할인액과 비교합니다.",
        "form": """
<label>결제 금액 (원)<input id="amt" type="number" inputmode="numeric" value="300000" min="0"></label>
<label>할부 개월<input id="n" type="number" inputmode="numeric" value="6" min="1" max="36"></label>
<label>연 할부 수수료율 (%, 카드사 안내)<input id="r" type="number" inputmode="decimal" value="15" min="0" max="30" step="0.1"></label>
<label>무이자 개월 (부분 무이자면 그 개월 수, 없으면 0)<input id="free" type="number" inputmode="numeric" value="0" min="0" max="36"></label>
<label>이번 구매로 받은 할인액 (원)<input id="disc" type="number" inputmode="numeric" value="30000" min="0"></label>""",
        "ids": ["amt", "n", "r", "free", "disc"],
        "js": """
function run(){const a=+$('#amt').value, n=Math.max(1,Math.round(+$('#n').value)), r=$('#r').value/100/12, free=Math.max(0,+$('#free').value), disc=+$('#disc').value;
 const pr=Math.floor(a/n); let left=a, fee=0;
 for(let m=1;m<=n;m++){if(m>free) fee+=Math.floor(left*r+1e-6); left-= m<n?pr:left;}
 const first=pr+(free>=1?0:Math.floor(a*r+1e-6)), net=disc-fee;
 $('#out').innerHTML=`<div><span>매달 원금</span><span>${fmt(pr)}</span></div>
 <div><span>첫 달 청구 (원금+수수료)</span><span>${fmt(first)}</span></div>
 <div class="sum"><span>총 할부 수수료</span><span>${fmt(fee)}</span></div>
 <div><span>받은 할인</span><span>${fmt(disc)}</span></div>
 <div><span>할인 − 수수료</span><span>${net>=0?fmt(net)+' 이득':fmt(-net)+' 손해'}</span></div>`;
 $('#cmp').textContent= fee===0?'무이자 할부라 수수료가 없어요. 받은 할인이 그대로 남습니다.'
  : net<0?`할부 수수료가 할인보다 ${fmt(-net)} 커요. 일시불이나 무이자 개월 안으로 줄이는 게 낫습니다.`
  : fee>disc*0.5?`할인의 ${Math.round(fee/disc*100)}%가 수수료로 나가요. 개월 수를 줄이면 남는 돈이 늘어납니다.`
  :`수수료를 빼도 ${fmt(net)} 남아요. 그래도 개월이 길수록 수수료는 커집니다.`;}""",
        "body": """<h2>삼촌의 설명</h2>
<p>카드 할부 수수료는 보통 "남은 할부 원금 × 연 수수료율 ÷ 12"로 매달 붙습니다. 원금이 매달 줄어드니 수수료도 조금씩 줄어들고, 전체로는 대략 결제 금액 × 연 수수료율 × (개월 수 + 1) ÷ 24 정도가 됩니다. 30만 원을 연 15%로 6개월 할부하면 수수료가 1만 3천 원 안팎이에요.</p>
<p>세일 기간에 할인을 받아도 긴 할부로 나누면 그 할인이 수수료로 꽤 빠져나갑니다. 부분 무이자는 앞 몇 개월만 수수료가 없고 나머지 개월은 붙는 방식이라, 무이자 개월 칸에 그 숫자를 넣으면 됩니다.</p>
<p>수수료율은 카드사·회원 등급·개월 수마다 다릅니다. 위 15%는 계산을 보여 주기 위한 예시예요. 카드 앱이나 이용대금 명세서의 "할부 수수료율"을 확인해서 바꿔 넣으세요. 카드사마다 계산 방식이 조금 달라 실제 청구액과 몇백 원 차이 날 수 있습니다.</p>
<h2>예시로 계산해 보면</h2>
<p>30만 원짜리 물건을 3만 원 할인받고 연 15%로 6개월 할부하면 수수료가 약 1만 3천 원이라 1만 7천 원 정도가 남습니다. 같은 조건으로 12개월 할부하면 수수료가 약 2만 4천 원으로 늘어나 할인 대부분이 사라져요. 할인 금액이 같아도 개월 수에 따라 결과가 크게 달라집니다.</p>
<h2>수수료를 줄이는 방법</h2>
<p>카드사 무이자 할부 행사(보통 2~6개월)에 해당하는지 결제 전에 확인하세요. 이미 할부로 결제했다면 카드 앱에서 남은 할부금을 미리 갚는 '선결제'를 할 수 있고, 미리 갚은 원금에는 그 뒤 수수료가 붙지 않습니다. 매달 낼 돈이 부담돼 할부를 고르는 경우가 많은데, 위 계산기로 개월 수를 바꿔 가며 총 수수료를 먼저 확인하면 덜 새게 결정할 수 있어요.</p>""",
        "category": "",
    },
    {
        "slug": "salary",
        "title": "2026 연봉 실수령액 계산기 (4대보험·소득세)",
        "h1": "연봉 ○천이면 통장에 매달 얼마 들어올까?",
        "lede": "연봉과 비과세 식대, 부양가족 수만 넣으면 2026년 4대보험 요율로 공제액을 빼고 한 달 실수령액을 계산합니다.",
        "form": """
<label>연봉 (원, 퇴직금 별도)<input id="pay" type="number" inputmode="numeric" value="40000000" min="0" step="1000000"></label>
<label>비과세 식대 등 (월, 원)<input id="nt" type="number" inputmode="numeric" value="200000" min="0"></label>
<label>부양가족 수 (본인 포함)<input id="fam" type="number" inputmode="numeric" value="1" min="1" max="10"></label>""",
        "ids": ["pay", "nt", "fam"],
        "js": """
const f10=n=>Math.floor(n/10)*10;
function earnDed(g){const d=g<=5e6?g*.7:g<=1.5e7?3.5e6+(g-5e6)*.4:g<=4.5e7?7.5e6+(g-1.5e7)*.15:g<=1e8?1.2e7+(g-4.5e7)*.05:1.475e7+(g-1e8)*.02;return Math.min(d,2e7);}
function taxOn(x){const b=[[1.4e7,.06],[5e7,.15],[8.8e7,.24],[1.5e8,.35],[3e8,.38],[5e8,.40],[1e9,.42],[1e99,.45]];let t=0,p=0;for(const [l,r] of b){if(x>p)t+=(Math.min(x,l)-p)*r;p=l;}return t;}
function taxCredit(t,g){const c=t<=1.3e6?t*.55:715000+(t-1.3e6)*.3;
 const lim=g<=3.3e7?740000:g<=7e7?Math.max(660000,740000-(g-3.3e7)*.008):g<=1.2e8?Math.max(500000,660000-(g-7e7)/2):Math.max(200000,500000-(g-1.2e8)/2);return Math.min(c,lim);}
function run(){const pay=+$('#pay').value, nt=Math.min(+$('#nt').value,pay/12), fam=Math.max(1,+$('#fam').value);
 const m=pay/12, tm=m-nt;
 const np=f10(Math.min(Math.max(tm,410000),6590000)*.0475), hi=f10(tm*.03595), lt=f10(hi*.1314), ei=f10(tm*.009);
 const g=tm*12, ins=(np+hi+lt+ei)*12;
 const base=Math.max(0,g-earnDed(g)-1.5e6*fam-ins);
 const t0=taxOn(base), it=Math.max(0,t0-taxCredit(t0,g)-130000), mt=f10(it/12), lo=f10(mt*.1);
 const take=m-np-hi-lt-ei-mt-lo;
 $('#out').innerHTML=`<div><span>월 급여 (세전)</span><span>${fmt(m)}</span></div>
 <div><span>국민연금 4.75%</span><span>${fmt(np)}</span></div><div><span>건강보험 3.595%</span><span>${fmt(hi)}</span></div>
 <div><span>장기요양 (건보료의 13.14%)</span><span>${fmt(lt)}</span></div><div><span>고용보험 0.9%</span><span>${fmt(ei)}</span></div>
 <div><span>소득세 (연간 추정 ÷ 12)</span><span>${fmt(mt)}</span></div><div><span>지방소득세</span><span>${fmt(lo)}</span></div>
 <div class="sum"><span>한 달 실수령액</span><span>${fmt(take)}</span></div><div><span>1년 실수령액</span><span>${fmt(take*12)}</span></div>`;
 $('#cmp').textContent=`세전 월급의 ${Math.round(take/m*100)}%가 통장에 들어와요. 공제액 중 ${fmt(np+hi+lt+ei)}은 4대보험, ${fmt(mt+lo)}은 세금입니다.`;}""",
        "body": """<h2>삼촌의 설명</h2>
<p>2026년 근로자 부담 4대보험은 국민연금 4.75%(2025년 4.5%에서 올랐어요), 건강보험 3.595%, 장기요양보험은 건강보험료의 13.14%, 고용보험 0.9%입니다. 국민연금은 월 소득 41만~659만 원(2026년 7월~ 기준) 사이에서만 계산돼서, 월급이 그보다 많아도 연금 보험료는 더 오르지 않아요. 비과세 식대(월 20만 원까지)는 보험료와 세금 계산에서 빠집니다.</p>
<p>소득세는 회사가 매달 간이세액표로 떼고 다음 해 연말정산 때 맞춥니다. 이 계산기는 연말정산 방식(근로소득공제·인적공제 1인 150만 원·보험료 공제·근로소득세액공제·표준세액공제)으로 1년 세금을 추정해서 12로 나눴어요. 그래서 매달 떼는 금액과 몇만 원 다를 수 있고, 카드·의료비·자녀 공제는 넣지 않았습니다. 정확한 원천징수액은 국세청 홈택스 "근로소득 간이세액표"에서 확인하세요.</p>
<h2>실수령액이 계산과 다를 수 있는 이유</h2>
<p>회사마다 연봉을 나누는 방식이 다릅니다. 연봉에 퇴직금을 포함해 13으로 나누는 회사라면 매달 받는 돈은 연봉 ÷ 13이 기준이 되니, 위 칸에는 퇴직금을 뺀 금액을 넣으세요. 식대 외에 차량유지비·육아수당처럼 비과세로 처리되는 수당이 있으면 비과세 칸에 더해 넣으면 됩니다.</p>
<p>부양가족 수를 늘리면 인적공제가 커져 소득세가 줄어듭니다. 맞벌이 부부라면 자녀 공제를 한 사람에게 몰아 받는 쪽이 유리한지 연말정산 때 따져 보세요. 매달 떼는 세금이 많았다면 다음 해 2~3월 연말정산에서 돌려받고, 적었다면 더 냅니다. 이 계산기는 그 결과까지 미리 반영한 '1년 평균' 실수령액이라고 보시면 됩니다.</p>""",
        "category": "",
    },
    {
        "slug": "hourly",
        "title": "2027 최저시급 월급 계산기 (주휴수당 포함)",
        "h1": "시급 10,700원, 주 몇 시간 일하면 한 달에 얼마?",
        "lede": "시급과 주 근무시간만 넣으면 주휴수당을 넣은 한 달 월급(세전)을 계산합니다. 2027년 최저시급 10,700원이 기본값이에요.",
        "form": """
<label>시급 (원)<input id="w" type="number" inputmode="numeric" value="10700" min="0" step="10"></label>
<label>주 근무시간 (연장근로 빼고, 최대 40)<input id="h" type="number" inputmode="numeric" value="15" min="0" max="40" step="0.5"></label>""",
        "ids": ["w", "h"],
        "js": """
function run(){const w=Math.max(0,+$('#w').value), h=Math.min(40,Math.max(0,+$('#h').value));
 const jh=h>=15?h/40*8:0, mh=(h+jh)*209/48, pay=Math.round(w*mh), full=w*209;
 $('#out').innerHTML=`<div><span>주 근무시간</span><span>${h}시간</span></div>
 <div><span>주휴시간 (주 15시간 이상일 때)</span><span>${jh?jh.toFixed(1)+'시간':'없음'}</span></div>
 <div><span>한 달 유급 시간</span><span>약 ${mh.toFixed(1)}시간</span></div>
 <div class="sum"><span>한 달 월급 (세전)</span><span>${fmt(pay)}</span></div>
 <div><span>1년 (×12)</span><span>${fmt(pay*12)}</span></div>`;
 const over=+$('#h').value>40?'40시간 넘는 연장근로는 빼고 계산했어요(5인 이상 사업장이면 1.5배). ':'';
 let m;
 if(!w) m='시급을 넣어 주세요.';
 else if(!h) m='주 근무시간을 넣어 주세요.';
 else if(h<15) m=`주 15시간이 안 돼서 주휴수당이 없어요. 15시간으로 늘리면 주휴가 붙어 약 ${fmt(w*18*209/48)}이 됩니다.`;
 else if(h<40) m=`주 40시간(월 209시간)이면 ${fmt(full)}이에요. 지금 근무시간은 그 ${Math.round(pay/full*100)}%입니다.`;
 else m=w===10700?'월 209시간 기준 월급이에요. 고용노동부가 발표한 2027년 최저임금 월 환산액도 같은 2,236,300원입니다.'
  :'월 209시간 기준 월급이에요.';
 if(w&&w<10700) m+=' 2027년 최저시급(10,700원)보다 낮은 시급이에요. 최저시급이면 주 40시간 월 2,236,300원입니다.';
 $('#cmp').textContent=over+m;}""",
        "body": """<h2>삼촌의 설명</h2>
<p>2027년 최저시급은 10,700원이에요. 2026년 10,320원보다 380원(3.7%) 올랐고, 고용노동부가 2026년 8월 5일 고시했습니다. 주 40시간 일하면 월 209시간 기준 2,236,300원인데, 209시간은 주 40시간에 주휴 8시간을 더한 48시간을 한 달(약 4.345주)로 바꾼 값이에요.</p>
<p>이 계산기는 같은 방법을 그대로 씁니다. 주휴시간은 '주 근무시간 ÷ 40 × 8시간'이고, 주 15시간 이상 일하고 약속한 날을 다 나왔을 때만 붙어요. 그래서 주 15시간이면 주휴 3시간이 더해져 한 달 약 78시간, 시급 10,700원이면 약 84만 원(세전)입니다.</p>
<h2>실제 월급과 다를 수 있는 이유</h2>
<p>달마다 날짜 수가 달라서 실제 근무일로 계산하면 몇천 원씩 차이 날 수 있어요. 주 40시간을 넘긴 연장근로, 밤 10시~아침 6시 야간근로는 5인 이상 사업장에서 1.5배로 따로 계산하니 여기에는 넣지 않았습니다. 세금과 4대보험을 빼기 전 금액이고, 4대보험 공제가 궁금하면 연봉 실수령액 계산기에 '시급 계산 결과 × 12'를 넣어 보세요.</p>
<p>주휴수당을 못 받았거나 최저시급보다 적게 받았다면 고용노동부 상담(국번 없이 1350)에서 물어볼 수 있어요.</p>""",
        "category": "",
    },
    {
        "slug": "severance",
        "title": "퇴직금 계산기 (평균임금 × 30일 × 재직일수)",
        "h1": "지금 그만두면 퇴직금은 얼마일까?",
        "lede": "입사일·마지막 근무일과 최근 3개월 월급만 넣으면 법정 퇴직금(세전)을 계산합니다. 상여금·연차수당도 반영할 수 있어요.",
        "form": """
<label>입사일<input id="s" type="date" value="2023-03-02"></label>
<label>마지막 근무일<input id="e" type="date" value="2026-12-31"></label>
<label>최근 3개월 월평균 급여 (세전, 원, 수당 포함)<input id="m" type="number" inputmode="numeric" value="3500000" min="0"></label>
<label>최근 1년 상여금 합계 (원)<input id="b" type="number" inputmode="numeric" value="0" min="0"></label>
<label>최근 1년 연차수당 (원)<input id="a" type="number" inputmode="numeric" value="0" min="0"></label>""",
        "ids": ["s", "e", "m", "b", "a"],
        "js": """
function run(){const s=new Date($('#s').value), e=new Date($('#e').value), m=+$('#m').value, b=+$('#b').value, a=+$('#a').value;
 if(isNaN(s)||isNaN(e)||e<s){$('#out').innerHTML='<div><span>날짜를 확인해 주세요</span><span>-</span></div>';$('#cmp').textContent='';return;}
 const out=new Date(e.getTime()+864e5), days=Math.round((out-s)/864e5);
 const st=new Date(out); st.setMonth(st.getMonth()-3); const d3=Math.round((out-st)/864e5);
 const avg=(m*3+b*3/12+a*3/12)/d3, sev=days>=365?avg*30*days/365:0;
 $('#out').innerHTML=`<div><span>재직일수</span><span>${days.toLocaleString('ko-KR')}일 (약 ${(days/365).toFixed(1)}년)</span></div>
 <div><span>최근 3개월 일수</span><span>${d3}일</span></div>
 <div><span>1일 평균임금</span><span>${fmt(avg)}</span></div>
 <div class="sum"><span>퇴직금 (세전)</span><span>${fmt(sev)}</span></div>`;
 $('#cmp').textContent= days<365?`재직 1년이 안 돼서 법정 퇴직금 대상이 아니에요. ${365-days}일 더 다니면 받을 수 있습니다.`
  :`1년 더 다니면 퇴직금이 약 ${fmt(avg*30)} 늘어요. 퇴직소득세는 근속연수가 길수록 낮아집니다.`;}""",
        "body": """<h2>삼촌의 설명</h2>
<p>법정 퇴직금은 "1일 평균임금 × 30일 × 재직일수 ÷ 365"입니다. 1일 평균임금은 퇴직 전 3개월 동안 받은 임금 총액을 그 3개월의 날짜 수(89~92일)로 나눈 값이고, 1년 동안 받은 상여금과 연차수당은 3/12만큼 더합니다. 주 15시간 이상, 1년 이상 일했다면 정규직·계약직 모두 받을 수 있어요.</p>
<p>여기서 나온 금액은 세전입니다. 퇴직금에는 퇴직소득세가 붙는데 근속연수가 길수록 공제가 커져서, 일반 월급보다 세율이 훨씬 낮은 편이에요. IRP 계좌로 받아 연금으로 나눠 받으면 세금을 더 줄일 수 있습니다. 회사가 퇴직연금(DC형)에 가입돼 있다면 계좌 적립금이 기준이 되니 회사 담당자에게 확인하세요.</p>
<h2>예시로 계산해 보면</h2>
<p>3년(1,096일) 일하고 최근 3개월(92일) 동안 매달 350만 원을 받았다면, 1일 평균임금은 1,050만 원 ÷ 92일 = 약 11만 4천 원입니다. 여기에 30일과 재직일수 비율(1,096 ÷ 365)을 곱하면 퇴직금은 약 1,028만 원(세전)이에요. 같은 월급으로 1년을 더 다니면 약 340만 원이 늘어납니다.</p>
<h2>받기 전에 확인할 것</h2>
<p>회사는 퇴직한 날부터 14일 안에 퇴직금을 줘야 합니다(당사자끼리 합의하면 늦출 수 있어요). 최근 3개월에 무급 휴직이나 병가가 끼어 있으면 평균임금이 낮아질 수 있는데, 이런 기간은 법에서 계산에서 빼도록 정해 둔 경우가 있으니 회사나 고용노동부 상담(국번 없이 1350)으로 확인하세요. 퇴직 날짜를 정할 수 있다면 재직 1년이 되는 날을 넘겨서 그만두는지도 꼭 확인하세요.</p>""",
        "category": "",
    },
]

CALC_CSS = """
.ctable{border-collapse:collapse;width:100%;margin:12px 0;font-size:15px;font-variant-numeric:tabular-nums}.ctable th,.ctable td{padding:10px 8px;border-bottom:1px solid var(--line);text-align:left}.ctable th{font-size:13px;color:var(--muted);font-weight:500}
.calc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:16px}
@media (max-width:680px){.calc{grid-template-columns:minmax(0,1fr)}}
.calc form{display:grid;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px;box-shadow:var(--shadow)}
.calc label{display:grid;gap:4px;font-size:14px;color:var(--muted)}
.calc input{font:16px var(--mono);padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);width:100%}
.calc input:focus-visible{outline:2px solid var(--green);outline-offset:1px}
.cmp{font-weight:600;color:var(--green);margin:10px 0 0;max-width:62ch}
#share{margin-top:14px;font:700 15px var(--body);padding:12px 20px;border-radius:12px;border:0;background:var(--coin);color:var(--coin-ink);cursor:pointer}
#share:focus-visible{outline:3px solid var(--coin);outline-offset:2px}
.tools{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;margin-top:16px}
.tool{display:flex;flex-direction:column;gap:8px;padding:22px;border-radius:18px;background:var(--card);border:1px solid var(--line);color:var(--ink);text-decoration:none;box-shadow:var(--shadow);transition:transform .15s,border-color .15s}
.tool:hover,.tool:focus-visible{border-color:var(--green);transform:translateY(-2px);outline:none}
.tool i{display:grid;place-items:center;width:48px;height:48px;border-radius:14px;background:var(--greenbg);color:var(--green)}
.tool b{font:22px/1.3 var(--display);font-weight:400}
.tool span{font-size:14px;color:var(--muted);line-height:1.6}
.tool u{text-decoration:none;font-weight:700;color:var(--green);font-size:15px;margin-top:auto}
@media (prefers-reduced-motion:reduce){.tool{transition:none}.tool:hover{transform:none}}
"""
