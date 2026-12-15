/* 인생 모드 1장 「스물다섯, 바닥」 — 4막 "선택" (91~120일)
 *
 * ── 앞 막에서 받기로 한 플래그 (1~3막 작가·리드가 맞춰 주세요) ──
 *  1막  c1_dongsu_friend   동수와 친구가 됐다
 *       c1_dongsu_hurt     동수와 틀어졌다(의심·외면)
 *       c1_park_trust      고시원 총무 박씨가 믿어 준다
 *       c1_kim_regular     고물상 김 사장 단골
 *  2막  c1_job_office      정식 직장에 들어갔다 (오 팀장 밑)
 *       c1_stall_owner     노점·작은 사업을 차렸다
 *       c1_oh_mentor       오 팀장과 사이가 좋다
 *       c1_oh_clash        오 팀장과 부딪혔다
 *       c1_phished         보이스피싱에 당했다
 *  3막  c1_seoyun_dating   서윤과 사귀는 중 (3막 실제: c1_sy_dating · c1_sy_kept · c1_q_sy_done)
 *       c1_seoyun_apart    서윤과 헤어졌다
 *       c1_bro_guarantee   형 가게 보증을 섰다
 *       c1_bro_refused     형 보증을 거절했다
 *       c1_dongsu_stall    동수가 포장마차(어묵·붕어빵)를 차렸다
 *       c1_jihun_beaten    지훈을 이겼다
 *       c1_jihun_ahead     지훈에게 밀렸다
 *       c1_mom_bill_paid   엄마 병원비를 마련했다 (3막 메인 성공)
 *       c1_mom_bill_fail   엄마 병원비를 못 맞췄다 (3막 메인 실패)
 *
 *  ※ 1·3막 파일을 읽고 실제 이름도 함께 받게 묶어 두었다(아래 dongsuFriend·syDating 등).
 *    1막: c1_met_dongsu, c1_dongsu_trust/close/brother, c1_refused_dongsu, c1_wary_dongsu,
 *         c1_park_friend, c1_park_boiler_q_done, c1_kim_honest, c1_kim_300_q_done, c1_scammed_once
 *    3막: c1_sy_dating/kept/break/distant, c1_bro_guarantor/safe/refused, c1_jh_won/lost/yielded,
 *         c1_mom_bill_paid, c1_q_mombill_done, c1_bill_unpaid
 *    2막 파일이 아직 없어 c1_job_office / c1_stall_owner / c1_oh_mentor / c1_oh_clash 는 약속 이름 그대로.
 *
 * ── 이 막이 만드는 플래그 (5장·결말이 읽음) ──
 *  c1_lease_signed (내 이름으로 계약), c1_a4_lease_jeonse / c1_a4_lease_wolse,
 *  c1_a4_scam_victim, c1_a4_scam_dodged, c1_a4_jobless, c1_a4_bro_room,
 *  c1_a4_dongsu_partner, c1_a4_seoyun_promise, c1_a4_seoyun_end, c1_a4_last_call_*
 */
(function () {
  const W = typeof window !== "undefined" ? window : globalThis;
  const CH1 = (W.CH1 = W.CH1 || { events: [], quests: [] });
  CH1.events = CH1.events || [];
  CH1.quests = CH1.quests || [];

  const has = (s, f) => ((s && s.storyFlags) || []).includes(f);
  const any = (s, list) => list.some((f) => has(s, f));
  const flag = (s, f) => { s.storyFlags = s.storyFlags || []; if (!s.storyFlags.includes(f)) s.storyFlags.push(f); };
  const men = (s, n) => { s.mental = Math.max(0, Math.min(100, (s.mental || 0) + n)); };
  const stam = (s, n) => { s.stamina = Math.max(0, Math.min(s.maxStamina || 100, (s.stamina || 0) + n)); };
  const won = (n) => (typeof fmtKRW === "function" ? fmtKRW(n) : "₩" + n);
  const signed = (s) => has(s, "c1_lease_signed");
  const working = (s) => has(s, "c1_job_office") && !has(s, "c1_a4_jobless");
  const lowTier = (s) => ["street_box", "goshiwon"].includes(s.housingId);

  // 내 이름으로 계약: 옛 보증금은 돌려받고, 내 돈·대출로 새 보증금을 낸다.
  const moveIn = (s, deposit, loan, kind, paid) => {
    s.cash = Math.max(0, s.cash + (s.deposit || 0) - (deposit - loan - (paid || 0)));
    s.debt = (s.debt || 0) + loan;
    s.deposit = deposit;
    if (lowTier(s)) s.housingId = "oneroom";
    flag(s, "c1_lease_signed");
    flag(s, kind === "jeonse" ? "c1_a4_lease_jeonse" : "c1_a4_lease_wolse");
  };
  // 앞 막 플래그 묶음 (1·3막 실제 이름 + 처음 약속한 이름 둘 다 받는다)
  const dongsuFriend = (s) => any(s, ["c1_dongsu_friend", "c1_dongsu_trust", "c1_dongsu_close", "c1_dongsu_brother", "c1_gave_dongsu", "c1_cold_with_dongsu", "c1_dongsu_boots_q_done"]);
  const dongsuHurt = (s) => has(s, "c1_dongsu_hurt") || (any(s, ["c1_refused_dongsu", "c1_wary_dongsu", "c1_dongsu_boots_fail"]) && !dongsuFriend(s));
  const dongsuStall = (s) => has(s, "c1_dongsu_stall");
  const parkTrust = (s) => any(s, ["c1_park_trust", "c1_park_friend", "c1_park_boiler_q_done", "c1_park_boiler_done"]);
  const kimRegular = (s) => any(s, ["c1_kim_regular", "c1_kim_honest", "c1_kim_300_q_done"]);
  const phished = (s) => any(s, ["c1_phished", "c1_scammed_once"]);
  const syApart = (s) => any(s, ["c1_seoyun_apart", "c1_sy_break", "c1_sy_distant"]);
  const syDating = (s) => any(s, ["c1_seoyun_dating", "c1_sy_dating", "c1_sy_kept", "c1_q_sy_done"]) && !syApart(s);
  const broGuar = (s) => any(s, ["c1_bro_guarantee", "c1_bro_guarantor"]) && !has(s, "c1_bro_safe");
  const broRefused = (s) => has(s, "c1_bro_refused");
  const jhBeaten = (s) => any(s, ["c1_jihun_beaten", "c1_jh_won", "c1_q_jh_done"]);
  const jhAhead = (s) => any(s, ["c1_jihun_ahead", "c1_jh_lost", "c1_jh_yielded"]);
  const momPaid = (s) => any(s, ["c1_mom_bill_paid", "c1_q_mombill_done"]);
  const momFail = (s) => any(s, ["c1_mom_bill_fail", "c1_bill_unpaid"]) && !momPaid(s);
  const ownMoney = (s) => s.cash + (s.deposit || 0);
  const JEONSE = 30000000, JEONSE_LOAN = 27000000;
  const paidJ = (s) => (has(s, "c1_a4_deposit_down") ? 1000000 : 0);
  const needJ = (s) => JEONSE - JEONSE_LOAN - paidJ(s);
  const signJ = (s) => moveIn(s, JEONSE, JEONSE_LOAN, "jeonse", paidJ(s));

  CH1.events.push(
    /* ───────── 메인: 내 이름으로 된 방 ───────── */
    {
      id: "ch1a4_lease_listing", act: 4, minDay: 91, card: "housing",
      titleKo: "알림 하나",
      descKo: "부동산 앱 알림. '역 5분, 전세 3,000만 원. 시세보다 800 쌈. 청년 대출 됨.' 바로 밑에는 보증금 300에 월세 32짜리 반지하 원룸.",
      choices: [
        { labelKo: "싼 전세부터 보러 간다 (AP 2)", ap: 2, stam: -5, setFlags: ["c1_a4_path_jeonse"],
          fx: (s) => { if (rand() < 0.6) flag(s, "c1_a4_house_bad"); return "중개사가 '이런 건 하루면 나가요' 한다. 괜히 마음이 급해진다."; },
          chron: "역 앞 싼 전세를 보러 갔다" },
        { labelKo: "월세 원룸을 보러 간다 (AP 2)", ap: 2, men: -3, setFlags: ["c1_a4_path_wolse"],
          fx: (s) => { if (rand() < 0.15) flag(s, "c1_a4_house_bad"); return "창문 반이 땅에 걸려 있다. 대신 계산은 쉽다."; },
          chron: "반지하 원룸을 보러 갔다" },
        { labelKo: "올해는 지금 자리에서 버틴다", men: -8, setFlags: ["c1_a4_house_wait"],
          msgKo: "알림을 껐다. 통장 숫자는 그대로인데 마음 한쪽이 무겁다." }
      ]
    },
    {
      id: "ch1a4_library_lease", act: 4, minDay: 92, place: "library", card: "study",
      titleKo: "첫 집 계약 교실",
      descKo: "게시판에 구청 포스터. '처음 집 구하는 청년을 위한 계약 교실, 오늘 저녁 7시, 두 시간.' 오늘 밤 일감이랑 시간이 겹친다.",
      choices: [
        { labelKo: "끝까지 듣는다 (AP 3)", ap: 3, stam: -5, judg: 3, econ: 3, setFlags: ["c1_a4_lease_class"],
          msgKo: "갑구, 을구, 확정일자. 낯선 말들이 공책 두 장을 채웠다. 일감은 다른 사람이 가져갔다." },
        { labelKo: "자료집만 챙겨 간다 (AP 1)", ap: 1,
          fx: (s) => { if (rand() < 0.5) { flag(s, "c1_a4_lease_class"); s.judgment += 1; return "자기 전에 펴 봤다. 전세사기 체크리스트에 형광펜을 그었다."; } return "가방 밑에 깔린 채 일주일이 갔다."; } },
        { labelKo: "오늘은 일감부터 (+₩45,000)", cash: 45000, stam: -10,
          msgKo: "₩45,000을 벌었다. 포스터 날짜는 금방 지나갔다." }
      ]
    },
    {
      id: "ch1a4_registry", act: 4, minDay: 93, place: "community", card: "legal",
      when: (s) => any(s, ["c1_a4_path_jeonse", "c1_a4_path_wolse"]) && !any(s, ["c1_a4_reg_red", "c1_a4_reg_ok", "c1_a4_reg_skip"]) && !signed(s),
      titleKo: "등기부등본 한 통",
      descKo: (s) => "무인발급기 앞. 한 통 천 원 남짓. 화면에 '갑구', '을구'가 줄줄이 뜬다." + (has(s, "c1_a4_lease_class") ? " 계약 교실 공책을 꺼낸다." : " 뭐부터 봐야 할지 모르겠다."),
      choices: [
        { labelKo: "한 줄씩 다 읽는다 (AP 3, ₩1,000)", ap: 3, cash: -1000, men: -4,
          fx: (s) => {
            if (has(s, "c1_a4_house_bad")) { flag(s, "c1_a4_reg_red"); s.judgment += 2; return "을구에 근저당이 집값 거의 다 잡혀 있다. 내 보증금이 들어갈 자리가 없다."; }
            flag(s, "c1_a4_reg_ok");
            return has(s, "c1_a4_lease_class") ? "소유자 이름, 근저당, 압류. 공책이랑 대조해 봐도 깨끗하다. 한 시간이 갔다." : "깨끗해 보인다. 다만 반은 무슨 뜻인지 모르고 넘겼다.";
          } },
        { labelKo: "중개사가 보내 준 사진으로 대신한다", judg: -1, setFlags: ["c1_a4_reg_skip"],
          msgKo: "'깨끗해요' 한 마디가 붙은 사진. 시간은 아꼈다." },
        { labelKo: "아는 사람한테 찍어 보내 묻는다 (AP 1, ₩1,000)", ap: 1, cash: -1000,
          fx: (s) => {
            if (broGuar(s)) { flag(s, "c1_a4_reg_skip"); return "형 답장: '나 이런 거 보다 망한 사람이야.' 웃는 얼굴 하나. 그 뒤로 답이 없다."; }
            if (rand() < 0.55) { flag(s, has(s, "c1_a4_house_bad") ? "c1_a4_reg_red" : "c1_a4_reg_ok"); return has(s, "c1_a4_house_bad") ? "박씨가 전화했다. '을구 둘째 줄 봐. 이 집 위험해.'" : "박씨 답장: '이 정도면 괜찮다. 대신 계약서에 특약은 꼭 넣어.'"; }
            flag(s, "c1_a4_reg_skip");
            return "다들 '잘 모르겠는데'다. 결국 아무것도 못 정했다.";
          } }
      ]
    },
    {
      id: "ch1a4_broker_cafe", act: 4, minDay: 95, place: "cafe", card: "people",
      when: (s) => has(s, "c1_a4_path_jeonse") && !any(s, ["c1_a4_deposit_down", "c1_a4_jeonse_drop", "c1_a4_jeonse_lost"]) && !signed(s),
      titleKo: "오늘 안에 넣으셔야",
      descKo: (s) => "중개사가 커피를 시켜 놓고 기다린다. '가계약금 100만 원만 넣으면 잡아 드릴게요. 어제도 두 팀 보고 갔어요.' 집주인은 해외 출장 중이란다." + (has(s, "c1_a4_reg_red") ? " 등기부 을구 둘째 줄이 자꾸 떠오른다." : ""),
      choices: [
        { labelKo: "가계약금 100만 원을 보낸다", reqCash: 1000000, cash: -1000000, men: 4, setFlags: ["c1_a4_deposit_down"],
          msgKo: "송금 완료. 중개사가 '잘하신 거예요' 하며 웃는다. 이제 물러나면 이 돈은 없는 돈이다." },
        { labelKo: "집주인과 직접 통화부터 (AP 2)", ap: 2,
          fx: (s) => {
            if (rand() < 0.25) { flag(s, "c1_a4_jeonse_lost"); flag(s, "c1_a4_path_wolse"); men(s, -6); return "통화 연결을 기다리는 사이 다른 사람이 가계약을 넣었다. 처음부터 다시다."; }
            if (has(s, "c1_a4_house_bad")) { flag(s, "c1_a4_landlord_ghost"); return "끝내 연결이 안 됐다. 중개사가 '위임장 있어요' 하며 복사본을 보여 준다."; }
            flag(s, "c1_a4_landlord_ok"); return "집주인 목소리가 피곤하다. '빨리 정리하고 이사 가려고 싸게 내놨어요.'";
          } },
        { labelKo: "이 집은 접는다", men: -6, setFlags: ["c1_a4_jeonse_drop", "c1_a4_path_wolse"],
          msgKo: "아까운 마음이 오래 간다. 월세 매물을 다시 뒤진다." }
      ]
    },
    {
      id: "ch1a4_bank_loan", act: 4, minDay: 97, place: "bank", card: "bank",
      when: (s) => has(s, "c1_a4_path_jeonse") && !any(s, ["c1_a4_jeonse_drop", "c1_a4_jeonse_lost", "c1_a4_loan_ok"]) && !signed(s),
      titleKo: "청년 전세대출 창구",
      descKo: (s) => "번호표 47번. 직원이 서류를 넘긴다. '보증금 지켜 주는 보험은 따로 드셔야 해요. 이 집은 심사가 될지 봐야 하고요.'" + (!working(s) && !has(s, "c1_stall_owner") ? " 재직증명서가 없어서 한도가 확 깎일 수 있단다." : ""),
      choices: [
        { labelKo: "보증보험까지 신청한다 (AP 2, ₩120,000)", ap: 2, reqCash: 120000, cash: -120000,
          fx: (s) => {
            if (has(s, "c1_a4_house_bad")) { flag(s, "c1_a4_insure_denied"); men(s, -8); return "보증보험 거절. '앞에 잡힌 빚이 너무 많아요.' 수수료는 안 돌아온다."; }
            flag(s, "c1_a4_insured"); flag(s, "c1_a4_loan_ok"); return "대출 승인, 보험 가입. 서류만 열네 장에 사인했다.";
          } },
        { labelKo: "대출만 받고 보험은 건너뛴다 (AP 1)", ap: 1, setFlags: ["c1_a4_loan_ok", "c1_a4_no_insure"],
          msgKo: "수수료는 아꼈다. 직원이 잠깐 뭔가 말하려다 만다." },
        { labelKo: "대출 없이 되는 집을 다시 찾는다", men: -5, setFlags: ["c1_a4_jeonse_drop", "c1_a4_path_wolse"],
          fx: (s) => has(s, "c1_a4_deposit_down") ? (flag(s, "c1_a4_lost_deposit"), "가계약금 100만 원은 못 돌려받는단다. 창구 앞 의자에 한참 앉아 있었다.") : "번호표를 구겨 주머니에 넣었다." }
      ]
    },
    {
      id: "ch1a4_sign_jeonse", act: 4, minDay: 100, card: "legal",
      when: (s) => has(s, "c1_a4_loan_ok") && !any(s, ["c1_a4_jeonse_drop", "c1_a4_jeonse_lost"]) && !signed(s),
      titleKo: "도장 찍는 날",
      descKo: (s) => has(s, "c1_a4_house_bad") ? "집주인 대신 '대리인'이 나왔다. 위임장은 복사본, 인감은 사진이다. 중개사가 펜을 내민다." : "집주인이 직접 나왔다. 손에 이삿짐 업체 명함을 쥐고 있다. 중개사가 펜을 내민다.",
      choices: [
        { labelKo: "특약을 넣자고 한다: '잔금 다음 날까지 담보 설정 금지' (AP 2)", ap: 2,
          req: (s) => ownMoney(s) >= needJ(s),
          fx: (s) => {
            if (has(s, "c1_a4_house_bad") && rand() < 0.5) { flag(s, "c1_a4_jeonse_drop"); flag(s, "c1_a4_path_wolse"); flag(s, "c1_a4_scam_dodged"); if (has(s, "c1_a4_deposit_down")) flag(s, "c1_a4_lost_deposit"); men(s, -10); return "대리인이 '그런 건 안 돼요' 하더니 서류를 챙겨 나갔다. 가계약금 얘기는 아무도 안 꺼낸다."; }
            signJ(s); flag(s, "c1_a4_special_clause"); s.judgment += 2;
            return "특약 한 줄이 들어갔다. 대출 " + won(JEONSE_LOAN) + ". 내 이름이 계약서 맨 아래에 있다.";
          }, chron: "특약을 넣고 내 이름으로 전세 계약을 했다" },
        { labelKo: "그대로 도장을 찍는다",
          req: (s) => ownMoney(s) >= needJ(s),
          fx: (s) => { signJ(s); men(s, 8); return "십 분 만에 끝났다. 열쇠가 생각보다 가볍다."; },
          chron: "내 이름으로 전세 계약을 했다" },
        { labelKo: "원본 위임장과 신분증을 보여 달라고 한다 (AP 1)", ap: 1,
          fx: (s) => {
            if (has(s, "c1_a4_house_bad")) { flag(s, "c1_a4_jeonse_drop"); flag(s, "c1_a4_path_wolse"); flag(s, "c1_a4_scam_dodged"); s.judgment += 4; if (has(s, "c1_a4_deposit_down")) flag(s, "c1_a4_lost_deposit"); return "원본은 '내일 가져온다'더니 그 내일이 오지 않았다. 피했다. 대신 다시 집이 없다."; }
            if (ownMoney(s) < needJ(s)) { flag(s, "c1_a4_short_cash"); return "서류는 다 맞았다. 그런데 잔금이 모자란다. 집주인이 '일주일 기다려 줄게요' 한다."; }
            signJ(s); addRep(-2);
            return "서류는 다 진짜였다. 집주인 표정이 좀 상했다. 그래도 계약은 했다.";
          } }
      ]
    },
    {
      id: "ch1a4_wolse_viewing", act: 4, minDay: 98, card: "housing",
      when: (s) => has(s, "c1_a4_path_wolse") && !any(s, ["c1_a4_wolse_lost", "c1_a4_keep_looking"]) && !signed(s),
      titleKo: "반지하 할머니",
      descKo: "집주인 할머니가 창문을 연다. '보증금 300, 월세 32. 곰팡이는 환기하면 돼. 오래 살 사람이면 좋겠어.' 벽 모서리가 거뭇하다.",
      choices: [
        { labelKo: "보증금 300만 원으로 계약한다", req: (s) => ownMoney(s) >= 3000000,
          fx: (s) => { moveIn(s, 3000000, 0, "wolse"); stam(s, -5); return "할머니가 열쇠 두 개를 준다. '하나는 잃어버릴 거잖아.'"; },
          chron: "반지하 원룸을 내 이름으로 계약했다" },
        { labelKo: "보증금을 깎아 달라고 한다 (AP 2)", ap: 2, req: (s) => ownMoney(s) >= 2000000,
          fx: (s) => {
            if (rand() < 0.5) { moveIn(s, 2000000, 0, "wolse"); flag(s, "c1_a4_rent_up"); return "보증금은 200으로, 월세는 3만 원 올려서. 할머니가 '젊은 사람이 셈이 빠르네' 한다."; }
            flag(s, "c1_a4_wolse_lost"); men(s, -8); return "'그럼 다른 사람 보지.' 문이 닫혔다.";
          } },
        { labelKo: "곰팡이가 걸린다. 더 본다 (AP 2)", ap: 2, stam: -8, setFlags: ["c1_a4_keep_looking"],
          msgKo: "골목을 세 바퀴 돌았다. 다리는 아픈데 마음에 드는 집은 아직 없다." }
      ]
    },
    {
      id: "ch1a4_wolse_last", act: 4, minDay: 106, card: "moving",
      when: (s) => any(s, ["c1_a4_wolse_lost", "c1_a4_keep_looking", "c1_a4_jeonse_drop", "c1_a4_jeonse_lost", "c1_a4_short_cash", "c1_a4_house_wait"]) && !signed(s),
      titleKo: "볕 드는 방",
      descKo: "지상층, 남향. 오후에 바닥까지 볕이 들어온다. 보증금 500, 월세 38. 중개사가 '이번 주 안에요' 한다.",
      choices: [
        { labelKo: "계약한다", req: (s) => ownMoney(s) >= 5000000,
          fx: (s) => { moveIn(s, 5000000, 0, "wolse"); men(s, 10); return "바닥에 누워 봤다. 따뜻하다. 월세는 무겁다."; },
          chron: "볕 드는 방을 내 이름으로 계약했다" },
        { labelKo: "모자란 200만 원은 빌려서 (빚 +₩2,000,000)", req: (s) => ownMoney(s) >= 3000000 && (dongsuFriend(s) || broRefused(s) || parkTrust(s) || syDating(s)),
          fx: (s) => { s.cash += 2000000; s.debt += 2000000; moveIn(s, 5000000, 0, "wolse"); flag(s, "c1_a4_borrowed_room"); return "'천천히 갚아.' 그 말이 고마운데 계속 귀에 남는다."; },
          chron: "보증금을 빌려 방을 얻었다" },
        { labelKo: "이번엔 접는다", men: -10, setFlags: ["c1_a4_room_giveup"],
          msgKo: "중개사 사무실 문을 닫고 나왔다. 해가 벌써 졌다." }
      ]
    },
    {
      id: "ch1a4_move_report", act: 4, minDay: 101, card: "moving",
      when: (s) => signed(s) && !any(s, ["c1_a4_fixed_date", "c1_a4_late_report"]),
      titleKo: "마감 한 시간 전",
      descKo: "이삿짐을 다 내렸다. 동사무소 마감까지 한 시간. 전입신고랑 확정일자를 오늘 해야 보증금이 지켜진다는데, 빌린 트럭은 6시까지 돌려줘야 한다.",
      choices: [
        { labelKo: "트럭 반납을 늦추고 동사무소로 뛴다 (AP 2, ₩30,000)", ap: 2, cash: -30000, stam: -10, setFlags: ["c1_a4_fixed_date"],
          trust: { npc_scrap_boss: -5 }, msgKo: "도장 쾅. 김 사장은 '연체료는 받는다' 했다." },
        { labelKo: "트럭부터 반납, 신고는 다음 주에", setFlags: ["c1_a4_late_report"], men: 3,
          msgKo: "트럭은 제시간에 돌려줬다. 동사무소 불은 꺼져 있었다." },
        { labelKo: "트럭 반납을 친구에게 부탁한다 (AP 1)", ap: 1,
          req: (s) => (dongsuFriend(s) || syDating(s)),
          fx: (s) => { flag(s, "c1_a4_fixed_date"); if (rand() < 0.3) { s.cash = Math.max(0, s.cash - 80000); return "신고는 했다. 그런데 트럭 옆이 긁혔다. 수리비 ₩80,000. 미안하다는 문자가 세 통 왔다."; } return "신고도 반납도 끝. 저녁은 내가 사기로 했다."; } }
      ]
    },
    {
      id: "ch1a4_auction_notice", act: 4, minDay: 108, card: "crisis_lawsuit",
      when: (s) => signed(s) && has(s, "c1_a4_house_bad") && !has(s, "c1_a4_scam_victim"),
      titleKo: "문에 붙은 우편물",
      descKo: (s) => "'임의경매 개시 결정.' 집주인 번호는 없는 번호라고 나온다." + (has(s, "c1_a4_fixed_date") ? " 확정일자 도장 받은 계약서를 꺼내 본다." : " 전입신고를 아직 안 했다는 게 떠오른다."),
      choices: [
        { labelKo: "전세피해 지원센터에 간다 (AP 3)", ap: 3, setFlags: ["c1_a4_scam_victim"],
          fx: (s) => {
            const d = s.deposit || 0;
            if (has(s, "c1_a4_fixed_date") && !has(s, "c1_a4_reg_skip")) { s.deposit = Math.round(d * 0.6); flag(s, "c1_a4_partial_back"); return "상담사: '날짜가 빨라서 순서가 앞이에요.' 다 돌려받진 못해도 반은 넘게 지킬 수 있다."; }
            if (has(s, "c1_a4_fixed_date")) { s.deposit = Math.round(d * 0.4); flag(s, "c1_a4_partial_back"); return "순서는 앞인데 앞에 잡힌 빚이 너무 크다. 돌아올 돈은 절반이 안 된다."; }
            s.deposit = Math.round(d * 0.15); return "전입이 늦어 순서가 밀렸다. 상담사가 서류 묶음을 건넨다. '길게 보셔야 해요.'";
          }, chron: "전세사기 피해를 신고했다" },
        { labelKo: "중개사 사무실에 따지러 간다 (AP 2)", ap: 2, men: -12, setFlags: ["c1_a4_scam_victim"],
          fx: (s) => { const d = s.deposit || 0; if (rand() < 0.35) { s.deposit = Math.round(d * 0.5); flag(s, "c1_a4_partial_back"); return "문은 잠겨 있었지만 옆 가게 사장이 알려 줬다. '중개사 보증 공제라는 게 있어.' 서류를 냈다."; } s.deposit = Math.round(d * 0.2); return "간판이 떼어져 있다. 유리문에 같은 처지 사람들 쪽지가 붙어 있다."; } },
        { labelKo: "아무에게도 말하지 않고 혼자 알아본다", men: -20, judg: 2, setFlags: ["c1_a4_scam_victim", "c1_a4_scam_silent"],
          fx: (s) => { s.deposit = Math.round((s.deposit || 0) * (has(s, "c1_a4_fixed_date") ? 0.45 : 0.2)); return "밤마다 법 조문을 읽었다. 아는 건 늘었는데 잠은 줄었다."; } }
      ]
    },
    {
      id: "ch1a4_rent_rise", act: 4, minDay: 103, card: "housing",
      when: (s) => has(s, "c1_a4_house_wait") && !signed(s) && !any(s, ["c1_a4_path_jeonse", "c1_a4_path_wolse"]),
      titleKo: "방값 오릅니다",
      descKo: (s) => (s.housingId === "goshiwon" ? "박씨가 쪽지를 내민다. '다음 달부터 방값 2만 원 오른다. 나도 위에서 받은 거야.'" : "지금 사는 데서 다음 달부터 돈을 더 내란다.") + " 앱 알림을 다시 켤까 말까.",
      choices: [
        { labelKo: "올린 값 내고 버틴다 (₩80,000)", reqCash: 80000, cash: -80000, men: -4,
          fx: (s) => rand() < 0.3 ? (men(s, -4), "익숙한 천장이 낫다. 그런데 다음 달 공지가 또 붙었다. '관리비 별도.'") : "익숙한 천장이 낫다. 통장은 그만큼 얇아졌다." },
        { labelKo: "다시 집을 보러 다닌다 (AP 2)", ap: 2, stam: -6, setFlags: ["c1_a4_path_wolse", "c1_a4_keep_looking"],
          msgKo: "알림을 다시 켰다. 쉬는 날이 집 보는 날이 됐다." },
        { labelKo: "형에게 당분간 지내도 되냐고 묻는다", men: -6, setFlags: ["c1_a4_bro_room_ask"],
          msgKo: "보내기 버튼 누르는 데 십 분 걸렸다." }
      ]
    },

    /* ───────── 해고 통보 / 사업 위기 ───────── */
    {
      id: "ch1a4_layoff_rumor", act: 4, minDay: 92, place: "office", card: "office",
      when: (s) => has(s, "c1_job_office") && !any(s, ["c1_a4_hold_on", "c1_a4_jobless", "c1_a4_follow_oh"]),
      titleKo: "회의실 B",
      descKo: (s) => "구조조정 소문이 돈 지 일주일. 오 팀장이 회의실 B로 부른다." + (has(s, "c1_oh_mentor") ? " '너한테만 먼저 말하는 거야.'" : has(s, "c1_oh_clash") ? " 눈을 안 마주친다." : " 표정이 평소랑 다르다."),
      choices: [
        { labelKo: "희망퇴직을 받는다 (위로금 +₩2,000,000)", cash: 2000000, men: -10, setFlags: ["c1_a4_jobless", "c1_a4_crisis"],
          msgKo: "봉투가 생각보다 두껍다. 내일부터 갈 데가 없다.", chron: "희망퇴직 서류에 사인했다" },
        { labelKo: "버틴다. 명단에 안 오르길 바라며", men: -6, setFlags: ["c1_a4_hold_on", "c1_a4_crisis"],
          msgKo: "자리로 돌아와 모니터를 켰다. 옆자리 사람도 같은 얼굴이다." },
        { labelKo: "팀장이 옮기는 곳에 따라간다 (AP 2)", ap: 2, req: (s) => has(s, "c1_oh_mentor"), setFlags: ["c1_a4_follow_oh", "c1_a4_crisis"],
          fx: (s) => { if (rand() < 0.6) return "작은 회사다. 월급은 조금 깎였지만 자리는 생겼다."; flag(s, "c1_a4_jobless"); return "옮기려던 회사가 투자를 못 받았다. 팀장도 나도 갈 데가 없어졌다."; } }
      ]
    },
    {
      id: "ch1a4_layoff_notice", act: 4, minDay: 102, card: "crisis_crash",
      when: (s) => has(s, "c1_a4_hold_on") && !has(s, "c1_a4_jobless"),
      titleKo: "명단",
      descKo: "아침 9시 2분, 메일 한 통. 제목이 짧다.",
      choices: [
        { labelKo: "열어 본다", men: -4,
          fx: (s) => { if (rand() < 0.5) { flag(s, "c1_a4_jobless"); men(s, -15); return "권고사직. 한 달 치 월급이 더 나온다. 짐은 상자 하나에 다 들어갔다."; } flag(s, "c1_a4_paycut"); return "남았다. 대신 월급이 20% 깎인다. 빈자리 셋이 눈에 밟힌다."; } },
        { labelKo: "점심 먹고 연다 (AP 1)", ap: 1, stam: 5,
          fx: (s) => { if (rand() < 0.5) { flag(s, "c1_a4_jobless"); men(s, -10); return "밥은 맛있었다. 메일은 권고사직이었다."; } flag(s, "c1_a4_paycut"); return "남았다. 월급 20% 삭감. 소화가 안 된다."; } }
      ]
    },
    {
      id: "ch1a4_stall_crisis", act: 4, minDay: 92, place: "market", card: "work",
      when: (s) => has(s, "c1_stall_owner") && !any(s, ["c1_a4_stall_move", "c1_a4_stall_pay", "c1_a4_stall_fight"]),
      titleKo: "자리세",
      descKo: "시장 상인회 공지. '재정비 공사로 다음 달부터 노점 자리 정리. 남을 사람은 자리세 월 40만.' 옆 떡볶이 아주머니가 한숨을 쉰다.",
      choices: [
        { labelKo: "자리세를 낸다 (₩400,000)", reqCash: 400000, cash: -400000, setFlags: ["c1_a4_stall_pay", "c1_a4_crisis"],
          msgKo: "자리는 지켰다. 이제 하루에 몇 개를 더 팔아야 하는지 계산한다." },
        { labelKo: "공원 쪽으로 옮긴다 (AP 3)", ap: 3, stam: -10, setFlags: ["c1_a4_stall_move", "c1_a4_crisis"],
          fx: (s) => rand() < 0.5 ? (s.cash += 120000, "공원 앞이 의외로 사람이 많다. 첫날 ₩120,000.") : (flag(s, "c1_a4_stall_slump"), "첫날 손님 일곱 명. 단골들이 못 찾아온다.") },
        { labelKo: "상인들과 같이 구청에 민원을 넣는다 (AP 2)", ap: 2, setFlags: ["c1_a4_stall_fight", "c1_a4_crisis"],
          fx: (s) => { if (rand() < 0.4) { addRep(8); return "공사 기간 동안 임시 자리를 내준단다. 아주머니가 떡볶이 한 컵을 건넨다."; } men(s, -8); flag(s, "c1_a4_stall_slump"); return "'검토하겠습니다.' 그 사이 장사를 사흘 쉬었다."; } }
      ]
    },
    {
      id: "ch1a4_stall_slump", act: 4, minDay: 103, card: "crisis_crash",
      when: (s) => has(s, "c1_a4_stall_slump"),
      titleKo: "재료가 남는 날",
      descKo: "사흘째 재료가 남는다. 냉장고가 꽉 찼다. 거래처는 '현금 아니면 다음부터 못 준다'고 한다.",
      choices: [
        { labelKo: "싸게 넘겨 현금을 만든다", cash: 60000, men: -8, setFlags: ["c1_a4_stall_close"],
          msgKo: "₩60,000. 장사를 접는 셈이다. 손이 허전하다.", chron: "노점을 접었다" },
        { labelKo: "카드론으로 한 달만 더 버틴다 (빚 +₩1,300,000)", cash: 1000000, debt: 1300000, cred: -30,
          fx: (s) => rand() < 0.45 ? (s.cash += 500000, "날이 추워지자 손님이 돌아왔다. 한숨 돌렸다.") : (men(s, -10), flag(s, "c1_a4_stall_close"), "한 달을 더 버텼다. 빚만 남았다.") },
        { labelKo: "동수에게 같이 하자고 한다 (AP 2)", ap: 2, req: (s) => dongsuFriend(s),
          setFlags: ["c1_a4_dongsu_partner"],
          fx: (s) => { if (rand() < 0.4) { s.cash = Math.max(0, s.cash - 100000); return "'네 재료, 내 자리.' 동수가 바로 '콜' 했다. 남은 재료값 반 ₩100,000은 내가 떠안기로 했다."; } return "'네 재료, 내 자리.' 동수가 바로 '콜' 했다. 대신 벌이는 반으로 나눈다."; } }
      ]
    },
    {
      id: "ch1a4_wage_theft", act: 4, minDay: 94, card: "legal",
      when: (s) => !has(s, "c1_job_office") && !has(s, "c1_stall_owner") && (!has(s, "c1r_lane") || has(s, "c1r_labor") || has(s, "c1r_skill")),
      titleKo: "다음 주에 줄게",
      descKo: "현장 반장이 3주째 '다음 주'라고 한다. 밀린 일당이 ₩720,000. 오늘 아침엔 반장 전화가 꺼져 있다.",
      choices: [
        { labelKo: "노동청에 진정서를 낸다 (AP 3)", ap: 3, setFlags: ["c1_a4_crisis", "c1_a4_wage_claim"],
          fx: (s) => rand() < 0.55 ? (s.cash += 720000, "한 달 걸렸다. 돈은 다 들어왔다. 반장은 나를 다시 안 부른다.") : (men(s, -8), "조사는 시작됐는데 업체가 문을 닫았다. 기다리라는 문자만 온다.") },
        { labelKo: "다른 일꾼들과 현장에 찾아간다 (AP 2)", ap: 2, stam: -10, setFlags: ["c1_a4_crisis"],
          fx: (s) => rand() < 0.4 ? (s.cash += 400000, "반만 받아 냈다. 나머지는 '진짜 다음 주'래.") : (addRep(-3), "소리가 커졌다. 동네에 말이 돌았다.") },
        { labelKo: "잊고 다른 현장을 뛴다", cash: 150000, stam: -15, men: -10, setFlags: ["c1_a4_crisis"],
          msgKo: "새 현장 일당 ₩150,000. 밀린 돈은 마음속 장부에만 남았다." }
      ]
    },
    {
      id: "ch1a4_jobcenter", act: 4, minDay: 100, place: "jobcenter", card: "interview",
      when: (s) => any(s, ["c1_a4_jobless", "c1_a4_stall_close"]),
      titleKo: "번호표 112번",
      descKo: "고용센터. 앞에 기다리는 사람이 서른 명. 실업급여, 직업훈련, 오늘 오후 채용 상담. 셋 다 하기엔 하루가 짧다.",
      choices: [
        { labelKo: "실업급여부터 신청한다 (AP 2)", ap: 2,
          fx: (s) => { if (has(s, "c1_a4_stall_close") && !has(s, "c1_a4_jobless")) { men(s, -6); return "자영업은 따로 가입했어야 된단다. 서류만 들고 나왔다."; } s.cash += 600000; flag(s, "c1_a4_benefit"); return "첫 달 ₩600,000. 대신 구직 활동을 꼬박꼬박 증명해야 한다."; } },
        { labelKo: "6주짜리 직업훈련을 신청한다 (AP 3)", ap: 3, it: 4, setFlags: ["c1_a4_training"],
          fx: (s) => { if (rand() < 0.35) { s.cash = Math.max(0, s.cash - 100000); return "훈련비 자부담 ₩100,000이 있단다. 훈련은 2장 시작쯤 끝난다. 그동안 버는 돈은 거의 없다."; } return "훈련비는 전액 지원. 2장 시작쯤 끝난다. 그동안 버는 돈은 거의 없다."; } },
        { labelKo: "오후 채용 상담에 바로 들어간다 (AP 2)", ap: 2, men: -4,
          fx: (s) => rand() < 0.45 ? (flag(s, "c1_a4_new_job"), s.cash += 300000, "물류센터 야간직. 몸은 고되지만 다음 주부터 나간다.") : "'연락드릴게요.' 연락은 안 왔다." }
      ]
    },

    /* ───────── 서윤 ───────── */
    {
      id: "ch1a4_seoyun_future", act: 4, minDay: 96, place: "park", card: "date",
      when: (s) => syDating(s),
      titleKo: "벤치에서",
      descKo: "서윤이 붕어빵 봉지를 반으로 접는다. '우리 내년에 같이 살 집 알아볼래? 둘이 내면 반지하는 면할 텐데.'",
      choices: [
        { labelKo: "좋다고 한다. 다음 달부터 같이 적금 (₩100,000)", reqCash: 100000, cash: -100000, men: 10, setFlags: ["c1_a4_seoyun_promise"],
          msgKo: "서윤이 웃는다. 그런데 '내 이름으로 된 방'이라는 말이 목에 걸린다." },
        { labelKo: "내 방부터 혼자 해 보고 싶다고 한다", men: -6, setFlags: ["c1_a4_seoyun_wait"],
          fx: (s) => rand() < 0.5 ? "서윤이 '그 말 기다렸어' 한다. 둘 다 좀 놀랐다." : (flag(s, "c1_a4_seoyun_hurt"), "서윤이 봉지를 다시 접는다. 붕어빵이 식었다.") },
        { labelKo: "빚 얘기를 먼저 다 털어놓는다 (AP 2)", ap: 2, setFlags: ["c1_a4_seoyun_truth"],
          fx: (s) => { if (s.debt <= 0) return "털어놓을 빚이 없다. 대신 통장 잔고를 보여 줬다. 서윤이 박수를 쳤다."; if (rand() < 0.6) { men(s, 8); return "서윤이 한참 듣다가 계산기를 꺼낸다. '그럼 2년 계획 짜자.'"; } men(s, -12); flag(s, "c1_a4_seoyun_hurt"); return "'왜 이제 말해?' 집에 오는 길이 길었다."; } }
      ]
    },
    {
      id: "ch1a4_seoyun_parents", act: 4, minDay: 107, card: "parents",
      when: (s) => any(s, ["c1_a4_seoyun_promise", "c1_a4_seoyun_truth"]) && !has(s, "c1_a4_seoyun_hurt"),
      titleKo: "서윤네 저녁",
      descKo: (s) => "서윤 아버지가 묻는다. '요즘 무슨 일 하나?'" + (has(s, "c1_a4_jobless") ? " 지난주에 회사를 나왔다." : signed(s) ? " 이번 달에 방을 계약했다." : " 대답이 바로 안 나온다."),
      choices: [
        { labelKo: "있는 그대로 말한다", men: -5,
          fx: (s) => rand() < 0.55 ? (flag(s, "c1_a4_seoyun_family_ok"), "아버지가 고개를 끄덕인다. '바닥부터 해 본 사람이 오래 가.'") : (flag(s, "c1_a4_seoyun_family_cold"), "아버지가 국만 뜬다. 서윤 어머니가 화제를 돌렸다.") },
        { labelKo: "조금 부풀려 말한다", integ: -2, men: 3,
          fx: (s) => { flag(s, "c1_a4_seoyun_white_lie"); return "분위기는 좋았다. 서윤이 식탁 밑으로 발을 툭 쳤다."; } },
        { labelKo: "선물을 준비해 간다 (₩90,000)", reqCash: 90000, cash: -90000,
          fx: (s) => rand() < 0.5 ? (flag(s, "c1_a4_seoyun_family_ok"), "과일 상자를 받은 어머니가 웃는다.") : "아버지가 '이런 거 안 해도 돼' 하신다. 진심인지 모르겠다." }
      ]
    },
    {
      id: "ch1a4_seoyun_crossroad", act: 4, minDay: 113, card: "date",
      when: (s) => syDating(s) && (has(s, "c1_a4_seoyun_hurt") || has(s, "c1_a4_seoyun_white_lie") || has(s, "c1_a4_seoyun_family_cold")),
      titleKo: "할 말이 있어",
      descKo: (s) => has(s, "c1_a4_seoyun_white_lie") ? "서윤: '아빠가 너 회사에 전화해 보겠대. 그거 사실 아니잖아.'" : "서윤이 커피를 두 잔 시켜 놓고 기다린다. '우리 요즘 좀 멀어진 것 같아.'",
      choices: [
        { labelKo: "다 내려놓고 붙잡는다 (AP 3)", ap: 3, stam: -6,
          fx: (s) => { if (rand() < 0.55) { flag(s, "c1_a4_seoyun_promise"); men(s, 10); return "늦게까지 걸었다. '내년 봄에 다시 얘기하자.'"; } flag(s, "c1_a4_seoyun_end"); men(s, -18); return "서윤이 고개를 젓는다. '너 미워서 그러는 거 아니야.'"; } },
        { labelKo: "잠깐 떨어져 있자고 한다", men: -10, setFlags: ["c1_a4_seoyun_pause"],
          msgKo: "서윤이 '그래' 했다. 정말 괜찮은 건지는 모르겠다." },
        { labelKo: "헤어지자고 먼저 말한다", men: -15, setFlags: ["c1_a4_seoyun_end"],
          msgKo: "말하고 나서 한참 앉아 있었다. 서윤이 먼저 일어났다.", chron: "서윤과 헤어졌다" }
      ]
    },
    {
      id: "ch1a4_seoyun_again", act: 4, minDay: 102, place: "cafe", card: "people",
      when: (s) => syApart(s) || !syDating(s),
      titleKo: "창가 자리",
      descKo: (s) => syApart(s) ? "카페 창가에 서윤이 앉아 있다. 노트북 화면에 이력서 양식. 눈이 마주쳤다." : "옆자리 사람이 휴대폰 충전기를 빌려 달란다. 이름표에 '서윤'. 어디서 본 얼굴이다.",
      choices: [
        { labelKo: "먼저 인사한다 (AP 1)", ap: 1,
          fx: (s) => rand() < 0.5 ? (flag(s, "c1_a4_seoyun_reconnect"), men(s, 6), "어색하게 웃었다. 연락처는 그대로라고 한다.") : (men(s, -5), "'아, 응.' 그게 다였다.") },
        { labelKo: "모른 척 나간다", men: -4, msgKo: "문을 닫고 나서야 커피를 안 받았다는 걸 알았다." },
        { labelKo: "자리 하나 떨어져 앉아 내 일을 한다 (AP 2)", ap: 2, it: 2, msgKo: "두 시간 동안 집중했다. 서윤이 나갈 때 고개만 까딱했다." }
      ]
    },

    /* ───────── 형 ───────── */
    {
      id: "ch1a4_bro_notice", act: 4, minDay: 94, card: "crisis_lawsuit",
      when: (s) => broGuar(s),
      titleKo: "보증인 귀하",
      descKo: "형 가게가 문을 닫았다. 보증인인 나한테 독촉장이 왔다. 남은 돈 ₩6,000,000. 형은 전화를 안 받는다.",
      choices: [
        { labelKo: "나눠 갚겠다고 합의한다 (빚 +₩6,000,000)", debt: 6000000, cred: -20, men: -10, setFlags: ["c1_a4_bro_split"],
          msgKo: "한 달 ₩250,000씩 2년. 서명하고 나니 손이 떨린다.", chron: "형 가게 빚을 떠안았다" },
        { labelKo: "형을 찾아가 같이 법률 상담을 받는다 (AP 3)", ap: 3, stam: -8, setFlags: ["c1_a4_bro_together"],
          fx: (s) => { if (rand() < 0.5) { s.debt += 3000000; return "형이 반을 맡기로 했다. 남은 ₩3,000,000은 내 몫. 형이 처음으로 미안하다고 했다."; } s.debt += 6000000; men(s, -8); return "형은 울기만 했다. 결국 서류엔 내 이름만 남았다."; } },
        { labelKo: "형한테 해결하라고 넘기고 연락을 끊는다", men: -14, setFlags: ["c1_a4_bro_cut"],
          fx: (s) => { s.credit = Math.max(0, s.credit - 60); return "독촉장은 계속 온다. 신용점수가 뚝 떨어졌다. 형 프로필 사진이 사라졌다."; } }
      ]
    },
    {
      id: "ch1a4_bro_visit", act: 4, minDay: 104, place: "home", card: "family",
      when: (s) => !has(s, "c1_a4_bro_cut"),
      titleKo: "형이 왔다",
      descKo: (s) => (broGuar(s) ? "형이 귤 한 봉지를 들고 왔다. 독촉장 얘기는 서로 안 꺼낸다." : broRefused(s) ? "그때 보증 거절한 뒤로 처음이다. 형이 문 앞에 어색하게 서 있다." : "형이 연락도 없이 왔다.") + (has(s, "c1_a4_bro_room_ask") ? " '방 얘기 들었다. 우리 집 작은방 비어.'" : ""),
      choices: [
        { labelKo: "형네 작은방으로 들어가겠다고 한다", req: (s) => !signed(s), men: 4, rep: -3, setFlags: ["c1_a4_bro_room"],
          msgKo: "형수가 이불을 새로 꺼내 줬다. 방값은 안 받는대. 대신 조카 숙제 봐주기. 눈치는 공짜가 아니다.",
          chron: "형 집 작은방에 들어가기로 했다" },
        { labelKo: "앉혀 놓고 그동안 서운했던 걸 말한다 (AP 2)", ap: 2,
          fx: (s) => { if (rand() < 0.5) { flag(s, "c1_a4_bro_mended"); men(s, 12); return "형이 다 듣고 '내가 형 노릇 못 했다' 했다. 귤을 다 까먹었다."; } men(s, -10); flag(s, "c1_a4_bro_cold"); return "중간에 형이 일어섰다. '너도 잘한 거 없어.'"; } },
        { labelKo: "밥 한 끼만 같이 먹는다 (₩20,000)", reqCash: 20000, cash: -20000, men: 5,
          msgKo: "국밥 두 그릇. 별 얘기 안 했다. 그게 편했다." }
      ]
    },

    /* ───────── 동수 ───────── */
    {
      id: "ch1a4_dongsu_stall", act: 4, minDay: 95, place: "market", card: "community",
      when: (s) => (dongsuFriend(s) || dongsuStall(s)) && !dongsuHurt(s),
      titleKo: "동수네 포장마차",
      descKo: (s) => (dongsuStall(s) ? "동수네 어묵·붕어빵 포장마차. " : "동수가 시장 끝에 포장마차를 차렸다. 어묵이랑 붕어빵. ") + "'단속반이 다음 주에 온대. 허가 서류 좀 같이 봐 줄래?'",
      choices: [
        { labelKo: "서류 일을 같이 한다 (AP 3)", ap: 3, setFlags: ["c1_a4_dongsu_ask"],
          msgKo: "구청 사이트를 밤새 뒤졌다. 동수가 어묵 국물을 계속 채워 준다." },
        { labelKo: "돈으로 돕는다 (₩200,000)", reqCash: 200000, cash: -200000, setFlags: ["c1_a4_dongsu_ask", "c1_a4_dongsu_money"],
          msgKo: "동수가 봉투를 한참 보다가 받는다. '꼭 갚는다.'" },
        { labelKo: "지금은 내 코가 석 자라고 한다", men: -6, setFlags: ["c1_a4_dongsu_alone"],
          msgKo: "동수가 '알지' 하고 웃는다. 그 웃음이 계속 생각난다." }
      ]
    },
    {
      id: "ch1a4_dongsu_inspection", act: 4, minDay: 103, card: "work",
      when: (s) => any(s, ["c1_a4_dongsu_ask", "c1_a4_dongsu_alone"]),
      titleKo: "단속 날",
      descKo: (s) => "구청 단속반이 시장 끝까지 왔다." + (has(s, "c1_a4_dongsu_ask") ? " 서류 봉투는 동수 손에 있다." : " 동수 혼자 수레 손잡이를 쥐고 서 있다."),
      choices: [
        { labelKo: "옆에 서서 같이 설명한다 (AP 2)", ap: 2,
          fx: (s) => { const p = has(s, "c1_a4_dongsu_ask") ? 0.7 : 0.35; if (rand() < p) { flag(s, "c1_a4_dongsu_kept"); return "임시 허가 스티커가 붙었다. 동수가 수레를 두 번 두드렸다."; } flag(s, "c1_a4_dongsu_moved"); return "한 달 안에 자리를 옮기란다. 동수가 '괜찮아' 를 세 번 말했다."; } },
        { labelKo: "출근이 먼저다. 응원 문자만 보낸다", men: -3,
          fx: (s) => { if (rand() < (has(s, "c1_a4_dongsu_ask") ? 0.5 : 0.2)) { flag(s, "c1_a4_dongsu_kept"); return "저녁에 사진이 왔다. 스티커 붙은 수레."; } flag(s, "c1_a4_dongsu_moved"); return "저녁에 문자가 왔다. '자리 옮겨야 된대.'"; } }
      ]
    },
    {
      id: "ch1a4_dongsu_night", act: 4, minDay: 111, card: "people",
      when: (s) => any(s, ["c1_a4_dongsu_kept", "c1_a4_dongsu_moved", "c1_a4_dongsu_partner"]),
      titleKo: "어묵 국물",
      descKo: (s) => "장사 끝난 포장마차. 동수가 남은 어묵을 꼬치째 건넨다." + (has(s, "c1_a4_dongsu_moved") ? " '다음 자리는 버스 종점 앞이야.'" : "") + " '너 이거 같이 안 할래? 둘이면 겨울 하나는 넘긴다.'",
      choices: [
        { labelKo: "같이 하겠다고 한다", men: 8, stam: -5, setFlags: ["c1_a4_dongsu_partner"],
          fx: (s) => working(s) ? (flag(s, "c1_a4_two_jobs"), stam(s, -10), "퇴근하고 밤장사. 몸이 둘이어야 한다.") : "새벽 시장에서 재료를 같이 떼 오기로 했다.",
          chron: "동수와 포장마차를 같이 하기로 했다" },
        { labelKo: "주말에만 돕겠다고 한다", stam: -5, setFlags: ["c1_a4_dongsu_weekend"],
          msgKo: "동수가 '그거면 충분해' 한다. 정말 충분한지는 모르겠다." },
        { labelKo: "내 길은 따로 가겠다고 한다", men: -8, setFlags: ["c1_a4_dongsu_apart"],
          msgKo: "동수가 고개를 끄덕이고 불판을 닦는다. '그래도 붕어빵은 공짜다.'" }
      ]
    },
    {
      id: "ch1a4_dongsu_letter", act: 4, minDay: 109, card: "people",
      when: (s) => dongsuHurt(s) || (!dongsuFriend(s) && !dongsuStall(s) && has(s, "c1_met_dongsu")),
      titleKo: "짧은 문자",
      descKo: "모르는 번호. '나 동수. 다른 동네로 간다. 그때 일은 나도 잘한 거 없어. 잘 살아라.'",
      choices: [
        { labelKo: "전화를 건다 (AP 1)", ap: 1,
          fx: (s) => rand() < 0.5 ? (flag(s, "c1_a4_dongsu_reconcile"), men(s, 10), "신호가 몇 번 가고 동수가 받았다. 별 얘기 없이 웃기만 했다.") : (men(s, -5), "없는 번호라고 나온다. 공중전화였나 보다.") },
        { labelKo: "'너도'라고만 답한다", men: 2,
          fx: (s) => rand() < 0.3 ? (flag(s, "c1_a4_dongsu_reconcile"), men(s, 4), "한참 뒤 답이 왔다. '버스 종점 앞에서 붕어빵 한다. 지나가면 들러.'") : (men(s, -3), "답장은 오지 않았다. 보낸 게 잘한 건지 모르겠다.") },
        { labelKo: "답하지 않는다", men: -6, setFlags: ["c1_a4_dongsu_gone"],
          msgKo: "문자를 지우지도 못하고 화면을 껐다." }
      ]
    },

    /* ───────── 지훈 ───────── */
    {
      id: "ch1a4_jihun_offer", act: 4, minDay: 98, place: "cafe", card: "invest",
      titleKo: "지훈의 제안",
      descKo: (s) => (jhBeaten(s) ? "지훈이 먼저 연락했다. '그때 네가 이겼지. 인정.' " : jhAhead(s) ? "지훈이 여유 있게 웃는다. '요즘 힘들다며?' " : "지훈이 명함을 내민다. ") + "'우리 쪽으로 와. 월급 지금보다 30% 더. 대신 1년 계약직.'",
      choices: [
        { labelKo: "받아들인다", men: -4, setFlags: ["c1_a4_jihun_join", "c1_a4_jihun_offer"],
          fx: (s) => { s.cash += 500000; if (has(s, "c1_a4_jobless")) { s.storyFlags = s.storyFlags.filter((f) => f !== "c1_a4_jobless"); return "첫 달 선급금 ₩500,000. 다시 출근할 데가 생겼다. 상사가 지훈이다."; } return "첫 달 선급금 ₩500,000. 상사가 지훈이다. 아직 실감이 안 난다."; },
          chron: "지훈 밑으로 들어갔다" },
        { labelKo: "정규직이면 가겠다고 버틴다 (AP 2)", ap: 2, setFlags: ["c1_a4_jihun_offer"],
          fx: (s) => { if (rand() < 0.35) { flag(s, "c1_a4_jihun_join"); flag(s, "c1_a4_jihun_respect"); s.storyFlags = s.storyFlags.filter((f) => f !== "c1_a4_jobless"); return "지훈이 한참 생각하다 손을 내민다. '너 이런 거 할 줄 알았냐.'"; } flag(s, "c1_a4_jihun_no"); return "'그럼 없던 걸로.' 지훈이 계산서를 들고 일어섰다."; } },
        { labelKo: "거절한다", men: 4, setFlags: ["c1_a4_jihun_no", "c1_a4_jihun_offer"],
          msgKo: "지훈이 어깨를 으쓱한다. 돌아오는 길, 통장 잔고가 자꾸 떠오른다." }
      ]
    },
    {
      id: "ch1a4_jihun_rooftop", act: 4, minDay: 112, card: "people",
      when: (s) => has(s, "c1_a4_jihun_offer"),
      titleKo: "지훈의 속사정",
      descKo: (s) => (has(s, "c1_a4_jihun_join") ? "야근 끝난 옥상. " : "편의점 앞에서 지훈을 마주쳤다. ") + "지훈이 먼저 말을 꺼낸다. '나도 사실 부모님 빚 갚느라 바닥 찍었었어. 그래서 너 보면 화났나 봐.'",
      choices: [
        { labelKo: "나도 그랬다고 털어놓는다 (AP 1)", ap: 1, men: 6, setFlags: ["c1_a4_jihun_truce"],
          fx: (s) => rand() < 0.5 ? (flag(s, "c1_a4_jihun_friend"), "둘이 처음으로 같은 쪽을 보고 웃었다.") : "지훈이 '그래도 내가 앞서 있는 건 맞다' 했다. 그래, 그건 맞다." },
        { labelKo: "그래서 어쩌라는 거냐고 한다", men: -4, setFlags: ["c1_a4_jihun_cold"],
          msgKo: "지훈이 피식 웃었다. 둘 다 그 말을 기다린 것 같았다." },
        { labelKo: "들어만 준다 (AP 1)", ap: 1, judg: 2,
          fx: (s) => rand() < 0.3 ? (flag(s, "c1_a4_jihun_truce"), "지훈이 혼자 한참 얘기했다. 헤어질 때 '들어 줘서 고맙다' 했다.") : "지훈이 혼자 한참 얘기했다. 내일 회의에서 둘 다 모른 척할 것이다." }
      ]
    },

    /* ───────── 엄마·동네 사람들 ───────── */
    {
      id: "ch1a4_mom_call", act: 4, minDay: 93, card: "parents",
      titleKo: "엄마 전화",
      descKo: (s) => (momPaid(s) ? "엄마 목소리가 밝다. '검사 결과 괜찮대. 네 덕이다.' " : momFail(s) ? "엄마가 기침을 참으며 말한다. '수술은 좀 미뤘어. 걱정 마.' " : "엄마가 오랜만에 전화했다. ") + "'김치 보낼 테니 주소 불러.'",
      choices: [
        { labelKo: "주소를 불러 준다", fx: (s) => signed(s) ? (men(s, 10), "새 주소를 처음 소리 내어 말해 봤다. 엄마가 받아 적는 소리가 들린다.") : (men(s, -4), flag(s, "c1_a4_mom_worry"), "주소를 듣던 엄마가 잠깐 조용해졌다. '고시원이야?'") },
        { labelKo: "이번 주말에 직접 내려간다 (AP 4, ₩60,000)", ap: 4, reqCash: 60000, cash: -60000, stam: -8, setFlags: ["c1_a4_mom_visit"],
          msgKo: "엄마가 반찬통 열한 개를 싸 줬다. 버스에서 계속 무릎 위에 두고 왔다." },
        { labelKo: "괜찮다고, 보내지 말라고 한다", men: -6,
          msgKo: "'알았어.' 엄마가 먼저 끊었다. 다음 날 택배가 왔다." }
      ]
    },
    {
      id: "ch1a4_mom_hospital", act: 4, minDay: 105, place: "hospital", card: "health",
      when: (s) => (momPaid(s) || momFail(s) || has(s, "c1_a4_mom_worry")),
      titleKo: "정기 검진",
      descKo: (s) => "엄마 정기 검진 날. 대기실 의자에서 엄마가 내 손을 만지작거린다." + (momFail(s) ? " 미뤘던 수술 얘기가 나올 것 같다." : ""),
      choices: [
        { labelKo: "진료실까지 같이 들어간다 (AP 3)", ap: 3, setFlags: ["c1_a4_mom_visit"],
          fx: (s) => { if (momFail(s)) { if (rand() < 0.5) { s.cash = Math.max(0, s.cash - 500000); return "의사가 다음 달 수술을 권한다. 예약금 ₩500,000은 내가 냈다."; } return "의사가 '조금 더 지켜보자' 한다. 엄마가 내 얼굴을 먼저 봤다."; } men(s, 8); return "'아주 좋아요.' 엄마가 의사한테 아들 자랑을 했다."; } },
        { labelKo: "밖에서 서류랑 수납만 처리한다 (AP 1)", ap: 1, setFlags: ["c1_a4_mom_visit"],
          fx: (s) => { if (rand() < 0.4) { men(s, -5); return "엄마는 혼자 들어갔다 나왔다. '괜찮대.' 나중에 처방전을 보니 약이 하나 늘어 있었다."; } return "엄마는 혼자 들어갔다 나왔다. '괜찮대.' 그 말을 믿기로 했다."; } },
        { labelKo: "일 때문에 못 간다고 한다", men: -10, cash: 80000,
          msgKo: "하루 일당 ₩80,000을 벌었다. 엄마 문자: '잘 다녀왔어. 밥 먹어.'" }
      ]
    },
    {
      id: "ch1a4_park_farewell", act: 4, minDay: 102, place: "home", card: "people",
      when: (s) => signed(s) || has(s, "c1_a4_bro_room"),
      titleKo: "박씨의 마지막 정산",
      descKo: (s) => "짐을 빼는 날, 박씨가 장부를 편다." + (parkTrust(s) ? " '보증금은 다 돌려준다. 그리고 이거.' 낡은 전기장판이다." : " '방 상태 보고 보증금 정산한다.'"),
      choices: [
        { labelKo: "방을 같이 청소하고 나간다 (AP 2)", ap: 2, hyg: -5, trust: { npc_goshiwon_mgr: 10 },
          fx: (s) => parkTrust(s) ? (flag(s, "c1_a4_park_blessing"), "박씨가 '들어올 때보다 깨끗하네' 한다. 처음 칭찬이다.") : "박씨가 말없이 장부에 '이상 없음'이라고 쓴다." },
        { labelKo: "빨리 정리하고 나간다", men: 2,
          fx: (s) => rand() < 0.35 ? (s.cash = Math.max(0, s.cash - 30000), "벽지 얼룩 값 ₩30,000을 뗐다. 따지기엔 시간이 없다.") : "박씨가 손만 흔든다. 그게 다였다." },
        { labelKo: "박씨에게 밥을 산다 (₩25,000)", reqCash: 25000, cash: -25000, trust: { npc_goshiwon_mgr: 15 }, setFlags: ["c1_a4_park_blessing"],
          msgKo: "제육볶음 두 개. 박씨가 '여기 다시 오지 마라' 한다. 좋은 뜻이다." }
      ]
    },
    {
      id: "ch1a4_kim_fridge", act: 4, minDay: 101, place: "scrapyard", card: "money",
      titleKo: "김 사장의 냉장고",
      descKo: (s) => "김 사장이 턱으로 가리킨다. '저 냉장고 돌아간다. 이사하면 필요할 거 아냐.'" + (kimRegular(s) ? " '너니까 반값.'" : " 가격표엔 ₩150,000."),
      choices: [
        { labelKo: "산다", req: (s) => s.cash >= (kimRegular(s) ? 75000 : 150000),
          fx: (s) => { s.cash -= kimRegular(s) ? 75000 : 150000; if (rand() < 0.25) return "사흘 만에 소리가 이상하다. 김 사장은 '원래 그래'란다."; flag(s, "c1_a4_fridge"); return "윙 소리가 정겹다. 엄마 김치 넣을 데가 생겼다."; } },
        { labelKo: "일해서 갚겠다고 한다 (AP 3)", ap: 3, stam: -12, trust: { npc_scrap_boss: 8 }, setFlags: ["c1_a4_fridge"],
          msgKo: "구리선 벗기기 세 시간. 손이 까졌다. 냉장고는 내 거다." },
        { labelKo: "아직 놓을 데가 없다고 사양한다", men: -2,
          msgKo: "김 사장이 '그래, 다음에' 한다. 다음 주에 팔렸다." }
      ]
    },
    {
      id: "ch1a4_bank_cardloan", act: 4, minDay: 99, place: "bank", card: "bank",
      titleKo: "한도 상향 안내",
      descKo: (s) => "창구 직원이 화면을 돌린다. '고객님 신용이 좀 올라서요. 지금 받으시면 금리 우대.' 한도 ₩3,000,000." + (phished(s) ? " 그때 그 전화 목소리가 떠오른다." : ""),
      choices: [
        { labelKo: "받아 둔다. 보증금 모자랄 때를 대비해 (빚 +₩3,300,000)", cash: 3000000, debt: 3300000, cred: -15, setFlags: ["c1_a4_cardloan"],
          msgKo: "통장이 두꺼워졌다. 갚을 날짜도 달력에 생겼다." },
        { labelKo: "금리랑 상환표를 다 받아 와서 따져 본다 (AP 2)", ap: 2, econ: 3,
          fx: (s) => rand() < 0.5 ? (s.judgment += 2, "합치면 연 15%가 넘는다. 안 받기로 했다. 머리가 좀 아프다.") : (flag(s, "c1_a4_cardloan_later"), "따져 보니 괜찮은 조건이다. 그런데 오늘 마감이 지났다.") },
        { labelKo: "됐다고 하고 나온다", men: -2, msgKo: "문을 나서면서 '혹시' 하는 생각이 따라 나온다." }
      ]
    },
    {
      id: "ch1a4_burnout", act: 4, minDay: 105, place: "hospital", card: "health",
      when: (s) => (s.stamina || 0) < 40 || has(s, "c1_a4_two_jobs"),
      titleKo: "어지럼증",
      descKo: "계단에서 눈앞이 하얘졌다. 의사가 차트를 본다. '잠을 언제 제대로 주무셨어요?'",
      choices: [
        { labelKo: "검사를 다 받는다 (₩120,000, AP 2)", ap: 2, reqCash: 120000, cash: -120000, stam: 20,
          fx: (s) => rand() < 0.7 ? "큰 이상은 없다. 의사가 '이대로면 다음엔 크게 와요' 한다." : (flag(s, "c1_a4_health_warn"), "빈혈 수치가 낮다. 약을 석 달 먹어야 한단다.") },
        { labelKo: "수액만 맞고 일하러 간다 (₩40,000)", reqCash: 40000, cash: -40000, stam: 10, men: -4,
          fx: (s) => rand() < 0.3 ? (stam(s, -12), "팔에 반창고 붙인 채 출근했다. 오후에 또 어지러웠다. 수액 값만 날렸다.") : "팔에 반창고 붙인 채 출근했다. 아무도 몰랐다." },
        { labelKo: "그냥 이틀 푹 잔다 (AP 4)", ap: 4, stam: 30, men: 6,
          fx: (s) => rand() < 0.4 ? (s.cash = Math.max(0, s.cash - 100000), "잘 잤다. 그사이 놓친 일당이 ₩100,000쯤.") : "잘 잤다. 세상은 이틀 동안 별일 없었다." }
      ]
    },

    /* ───────── 장 마지막: 회고 ───────── */
    {
      id: "ch1a4_retro_box", act: 4, minDay: 118, card: "luck",
      titleKo: "가방 밑바닥",
      descKo: (s) => "짐을 정리하다 가방 밑에서 접힌 박스 조각이 나왔다. 첫날 밤 깔고 잤던 거다." + (s.housingId === "street_box" ? " 지금도 쓰고 있는 것과 똑같이 생겼다." : " 이제 이걸 깔 일은 없다."),
      choices: [
        { labelKo: "버리지 않고 벽에 붙여 둔다 (AP 1)", ap: 1, men: 8, setFlags: ["c1_a4_keep_box"],
          msgKo: "누가 보면 이상하게 볼 거다. 상관없다.", chron: "첫날 밤의 박스 조각을 벽에 붙였다" },
        { labelKo: "고물상에 가져다준다 (AP 1)", ap: 1, cash: 300, trust: { npc_scrap_boss: 3 },
          msgKo: "₩300. 김 사장이 '이거 너 첫날 가져온 거랑 똑같네' 한다." },
        { labelKo: "그 박스 위에 앉아 지난 넉 달을 적어 본다 (AP 2)", ap: 2, judg: 3,
          fx: (s) => s.debt > 0 ? (men(s, -3), "빚 숫자를 적다가 손이 멈췄다. 그래도 끝까지 적었다.") : (men(s, 6), "적어 놓고 보니 생각보다 많이 왔다.") }
      ]
    },
    {
      id: "ch1a4_retro_call", act: 4, minDay: 119, card: "people",
      titleKo: "누구에게 전화할까",
      descKo: "내일이면 120일째. 휴대폰 연락처를 내린다. 지금 이 기분을 말하고 싶은 사람은 한 명이다. 통화는 길어질 테고, 내일 일은 이른 아침이다.",
      choices: [
        { labelKo: "엄마", stam: -4, setFlags: ["c1_a4_last_call_mom"],
          fx: (s) => { men(s, 8); return has(s, "c1_a4_mom_visit") ? "엄마가 반찬통 돌려보내라고 한다. 둘 다 웃었다." : "엄마가 '밥은?' 하고 묻는다. 넉 달 동안 같은 질문이다."; } },
        { labelKo: "동수 또는 형", stam: -4, setFlags: ["c1_a4_last_call_friend"],
          fx: (s) => { if (any(s, ["c1_a4_dongsu_partner", "c1_a4_dongsu_kept", "c1_a4_bro_mended", "c1_a4_dongsu_reconcile"])) { men(s, 10); return "'뭐야, 갑자기.' 그래도 끊지 않고 한 시간을 떠들었다."; } men(s, -3); return "신호만 가다 끊겼다. 십 분 뒤 '왜?' 한 글자가 왔다."; } },
        { labelKo: "서윤", stam: -4, setFlags: ["c1_a4_last_call_seoyun"],
          fx: (s) => { if (has(s, "c1_a4_seoyun_promise") || (syDating(s) && !has(s, "c1_a4_seoyun_end"))) { men(s, 10); return "서윤이 '내일 뭐 해?' 묻는다. 내일 할 일이 하나 늘었다."; } if (has(s, "c1_a4_seoyun_reconnect")) { men(s, 4); return "서윤이 받았다. 어색하게 안부만 묻고 끊었다. 나쁘지 않았다."; } men(s, -6); return "번호를 누르다 말았다. 휴대폰을 엎어 놨다."; } }
      ]
    },
    {
      id: "ch1a4_retro_ledger", act: 4, minDay: 120, card: "money",
      titleKo: "가계부 첫 장",
      descKo: (s) => "120일째 아침. 가계부 첫 장을 편다. 첫 줄: '빈 병 ₩5,000.' 오늘 줄: 현금 " + won(s.cash) + ", 빚 " + won(s.debt) + ".",
      choices: [
        { labelKo: "빚 갚는 계획부터 새로 짠다 (AP 2)", ap: 2, econ: 2, setFlags: ["c1_a4_plan_debt"],
          fx: (s) => s.debt > 0 ? "한 달 얼마, 몇 달. 숫자가 무섭지만 끝이 보이긴 한다." : "갚을 게 없다. 대신 비상금 칸을 만들었다." },
        { labelKo: "오늘 일감부터 잡는다", cash: 60000, stam: -10, setFlags: ["c1_a4_plan_work"],
          msgKo: "₩60,000. 가계부는 저녁에 쓰기로 했다. 아마 안 쓸 거다." },
        { labelKo: "오늘 하루는 쉰다 (AP 3)", ap: 3, men: 12, stam: 15, setFlags: ["c1_a4_plan_rest"],
          msgKo: "늦잠을 잤다. 넉 달 만이다. 창밖 소리가 다 들린다." }
      ]
    }
  );

  CH1.quests.push(
    {
      id: "ch1q_a4_my_room", act: 4, type: "main", npc: "없음",
      titleKo: "내 이름으로 된 방",
      descKo: "등기부등본을 떼고, 보증금을 지키고, 계약서 맨 아래 내 이름을 쓴다. 싼 집엔 이유가 있다.",
      goal: { kind: "flag", key: "c1_lease_signed", value: 1 },
      deadline: 120,
      rewardKo: "정신 +20, 평판 +10. 2장을 내 방에서 시작한다.",
      reward: { men: 20, rep: 10, chron: "내 이름으로 된 방을 얻었다" },
      failKo: "120일 안에 계약하지 못했다. 2장은 다른 곳에서 시작한다.",
      fail: { men: -15, chron: "끝내 내 방을 계약하지 못했다" },
      doneFlag: "c1_q_my_room_done", failFlag: "c1_q_my_room_fail"
    },
    {
      id: "ch1q_a4_crisis", act: 4, type: "side", npc: "오 팀장",
      titleKo: "비상금 150만 원",
      descKo: "회사든 장사든 흔들린다. 무슨 일이 생겨도 한 달은 버틸 돈을 손에 쥐고 있자.",
      startFlag: "c1_a4_crisis",
      goal: { kind: "cash", key: "cash", value: 1500000 },
      deadline: 115,
      rewardKo: "정신 +12, 판단력 +3",
      reward: { men: 12, judg: 3 },
      failKo: "통장이 바닥난 채 장 끝을 맞는다.",
      fail: { men: -10, setFlags: ["c1_a4_broke_end"] },
      doneFlag: "c1_q_crisis_done", failFlag: "c1_q_crisis_fail"
    },
    {
      id: "ch1q_a4_dongsu_winter", act: 4, type: "side", npc: "동수",
      titleKo: "동수네 포장마차 지키기",
      descKo: "단속 날까지 허가 서류를 같이 준비한다. 자리를 지키면 겨울 하나는 넘긴다.",
      startFlag: "c1_a4_dongsu_ask",
      goal: { kind: "flag", key: "c1_a4_dongsu_kept", value: 1 },
      deadline: 110,
      rewardKo: "정신 +10, 동수가 2장에서 함께한다.",
      reward: { men: 10, rep: 5 },
      failKo: "동수는 자리를 옮긴다. 그래도 연락은 이어진다.",
      fail: { men: -6, setFlags: ["c1_a4_dongsu_far"] },
      doneFlag: "c1_q_dongsu_done", failFlag: "c1_q_dongsu_fail"
    },
    {
      id: "ch1q_a4_bro_knot", act: 4, type: "side", npc: "형",
      titleKo: "형과 매듭짓기",
      descKo: "보증이든 거절이든, 형과 한 번은 제대로 마주 앉는다.",
      goal: { kind: "flag", key: "c1_a4_bro_mended", value: 1 },
      deadline: 118,
      rewardKo: "정신 +15. 형이 2장의 든든한 뒷배가 된다.",
      reward: { men: 15 },
      failKo: "형과는 어색한 채로 해를 넘긴다.",
      fail: { men: -5, setFlags: ["c1_a4_bro_distant"] },
      doneFlag: "c1_q_bro_done", failFlag: "c1_q_bro_fail"
    },
    {
      id: "ch1q_a4_seoyun_spring", act: 4, type: "side", npc: "서윤",
      titleKo: "내년 봄 이야기",
      descKo: "서윤과 앞으로를 이야기한다. 같이 살 집, 빚, 일. 듣기 좋은 말만으로는 안 된다.",
      startFlag: "c1_sy_dating",
      goal: { kind: "flag", key: "c1_a4_seoyun_promise", value: 1 },
      deadline: 116,
      rewardKo: "정신 +15. 서윤이 2장의 동반자가 된다.",
      reward: { men: 15 },
      failKo: "약속은 미뤄졌다. 2장에서 다시 만날 수도, 아닐 수도 있다.",
      fail: { men: -8 },
      doneFlag: "c1_q_seoyun_done", failFlag: "c1_q_seoyun_fail"
    },
    {
      id: "ch1q_a4_mom_visit", act: 4, type: "side", npc: "엄마",
      titleKo: "엄마 얼굴 보기",
      descKo: "전화 말고, 한 번은 직접. 집에 내려가든 병원에 같이 가든.",
      goal: { kind: "flag", key: "c1_a4_mom_visit", value: 1 },
      deadline: 112,
      rewardKo: "정신 +10, 체력 +10",
      reward: { men: 10, stam: 10 },
      failKo: "이번에도 못 갔다. 엄마는 괜찮다고만 한다.",
      fail: { men: -8 },
      doneFlag: "c1_q_mom_done", failFlag: "c1_q_mom_fail"
    },
    {
      id: "ch1q_a4_jihun_answer", act: 4, type: "side", npc: "지훈",
      titleKo: "지훈에게 답하기",
      descKo: "지훈의 제안에 답하고, 그 뒤 한 번은 속 얘기를 나눈다.",
      startFlag: "c1_a4_jihun_offer",
      goal: { kind: "flag", key: "c1_a4_jihun_truce", value: 1 },
      deadline: 118,
      rewardKo: "판단력 +3, 평판 +5",
      reward: { judg: 3, rep: 5 },
      failKo: "지훈과는 끝까지 맞수로 남는다.",
      fail: { setFlags: ["c1_a4_jihun_rival_forever"] },
      doneFlag: "c1_q_jihun_done", failFlag: "c1_q_jihun_fail"
    }
  );

  /* ───────── 1장 결말 (priority 높은 것부터 검사, 처음 맞는 것) ───────── */
  const allies = (s) => [
    any(s, ["c1_a4_dongsu_partner", "c1_a4_dongsu_kept", "c1_a4_dongsu_weekend", "c1_a4_dongsu_reconcile"]),
    any(s, ["c1_a4_bro_mended", "c1_a4_bro_room", "c1_a4_bro_together"]),
    any(s, ["c1_a4_seoyun_promise"]) || (syDating(s) && !has(s, "c1_a4_seoyun_end")),
    has(s, "c1_a4_jihun_friend")
  ].filter(Boolean).length;

  // 결말 그림(card)은 내용과 맞춘다: 거리=박스 골목, 빚=서류, 동수=새벽 시장, 혼자=빈 방, 내 방=이삿짐, 얹혀사는 봄=남의 집 문간
  CH1.endings = (CH1.endings || []).concat([
    {
      id: "c1end_street", priority: 100, titleKo: "다시 거리", card: "street",
      when: (s) => s.housingId === "street_box",
      epiKo: "120일째 밤, 다시 박스를 편다. 첫날보다 박스 고르는 눈은 좋아졌다. 아는 얼굴도 몇 생겼다. 2장은 거리에서, 하지만 처음보다는 덜 혼자서 시작한다."
    },
    {
      id: "c1end_debt", priority: 90, titleKo: "빚과 함께 2장으로", card: "legal",
      // 길에서 이기거나 자리를 지킨 판은 길 결말이 먼저다(빚은 그 결말 글 끝에 한 줄)
      when: (s) => !(s.storyFlags || []).some((f) => /^c1r_(labor|skill|trade|study|core)_(win|steady)$/.test(f)) && (calcNetWorth() < -2000000 || (has(s, "c1_a4_scam_victim") && calcNetWorth() < 3000000)),
      epiKo: "계약서도, 독촉장도 내 이름이다. 서류 묶음은 두껍고 갚을 날은 길다. 그래도 이제 등기부 읽는 법은 안다. 2장은 빚을 안고 시작한다."
    },
    {
      id: "c1end_dongsu", priority: 75, titleKo: "동수와 포장마차", card: "market",
      when: (s) => has(s, "c1_a4_dongsu_partner") && !has(s, "c1_a4_dongsu_apart"),
      epiKo: "새벽 네 시 시장, 동수가 어묵 상자를 들고 기다린다. 벌이는 반이지만 버티는 힘은 두 배다. 2장은 작은 수레 하나와 동업자 하나로 시작한다."
    },
    {
      id: "c1end_alone", priority: 70, titleKo: "혼자 우뚝", card: "housing",
      when: (s) => has(s, "c1_lease_signed") && allies(s) === 0,
      epiKo: "방도 있고 통장도 있다. 열쇠는 하나, 칫솔도 하나. 조용한 방에서 밥을 먹다 문득 휴대폰을 본다. 2장은 혼자 선 자리에서, 누군가를 다시 찾는 데서 시작한다."
    },
    {
      id: "c1end_my_room", priority: 60, titleKo: "내 이름의 방", card: "moving",
      when: (s) => has(s, "c1_lease_signed"),
      epiKo: "문패는 없지만 계약서 맨 아래에 내 이름이 있다. 엄마 김치가 냉장고에 있고, 저녁에 올 사람이 있다. 2장은 내 방에서 시작한다."
    },
    {
      id: "c1end_bro_spring", priority: 10, titleKo: "얹혀사는 봄", card: "neighbor",
      when: (s) => !has(s, "c1_lease_signed"),
      epiKo: "내 방은 아직 없다. 형네 작은방이든 고시원 304호든, 남의 지붕 아래서 봄을 맞는다. 눈치는 보이지만 굶진 않는다. 2장은 '이번엔 꼭'이라는 말로 시작한다."
    }
  ]);
})();
