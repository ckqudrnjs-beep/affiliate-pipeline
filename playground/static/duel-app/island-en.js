// 에잇섬 영어 화면 층(12/25). 게임 코드는 한국어 그대로 두고, 화면에 나온 글만 영어로 바꿔 보여 준다.
//  - 언제 받나: island.html 머리의 짧은 코드가 고른 말이 영어일 때만 이 파일을 받는다(한국어면 받지도 돌지도 않음).
//  - 서버로 보내는 값(무기 id·별명·방 코드)은 안 건드린다. 봇 이름·총 이름도 그릴 때만 바뀐다.
//  - D = 똑같은 글 → 영어. P = 틀: {n} 숫자, {s} 아무 글(다시 번역함). CV = 그림판(자랑 카드·인식표). PL = 곳 이름(지도 글자와 화면 글자에만, 섬의 간판은 한국어 그대로).
//  - 글 앞뒤 빈칸은 그대로 둔다. 번역이 "\b"로 시작하면 앞 빈칸을 없앤다. 열쇠 끝 "|b" = 문장 속 굵은 글자일 때만, "|w" = 처치 알림의 총일 때만, 앞 "=" = 빈칸까지 똑같을 때만.
//  - 새 한국어 글을 넣으면 여기에도 넣는다: node tools/isle_en_left.js static 이 빠진 글을 알려 준다.
(() => {
  "use strict";
  const D = {
    // 방식·맵·규칙·날씨
    "랜덤": "Random", "한낮": "Noon", "새벽": "Dawn", "노을": "Sunset", "비안개": "Rain fog",
    "판마다 시간·날씨가 바뀌어요": "Time and weather change every match", "맑은 늦은 오후": "Clear late afternoon", "푸르스름한 새벽 · 옅은 안개": "Blue dawn, light mist",
    "주황 노을 · 긴 그림자": "Orange sky, long shadows", "흐리고 비 · 안개가 짙음(120m 는 보여요)": "Rain and thick fog (you can still see 120m)",
    "섬": "Island", "열대 섬 · 언덕·숲·바닷가": "Tropical island: hills, woods, beaches", "평지 바닷가 마을 · 골목·장터·2층 집·옥상": "Flat harbor town: alleys, market, rooftops",
    "소금장터 마당 · 밸런스": "Market square, balanced", "물결중학교 4층 옥상 · 중거리 엄폐전": "School roof, mid range with cover",
    "바닷바람 목욕탕 1층 · 근거리 + 30m 복도": "Public bath, close range plus a 30m hall", "바닷바람탕 1층 · 근거리 + 30m 복도": "Public bath, close range plus a 30m hall",
    "느티나무 마당·학교 옥상·목욕탕 중 무작위": "Any of the three arenas",
    "맵": "Map", "결투장": "Arena", "규칙": "Rules", "날씨": "Weather", "혼자": "Solo", "듀오": "Duos", "4대4": "4v4", "결투": "Duel", "결투 1대1": "Duel 1v1", "결투 2대2": "Duel 2v2",
    "8명 각자": "8 players, everyone for themselves", "2명씩 4팀": "4 teams of 2", "4명씩 2팀": "2 teams of 4", "1대1 · 먼저 4승": "1v1, first to 4", "2대2 · 먼저 4승": "2v2, first to 4",
    "8명 각자 · 마지막 한 사람": "8 players, last one standing", "2명씩 4팀 · 봇이 내 동료": "4 teams of 2, with a bot teammate", "4명씩 2팀 · 봇 3명이 내 동료": "2 teams of 4, with 3 bot teammates",
    "결투장 1대1 · 먼저 4라운드 승리": "1v1 arena, first to 4 rounds", "결투장 2대2 · 봇 동료와 4라운드 승리": "2v2 arena with a bot, first to 4 rounds",
    "보통": "Standard", "빠른 밀물": "Fast tide", "저격수 섬": "Snipers", "늘 하던 판": "The regular match", "밀물이 1.5배 빨리 · 짧고 굵게": "Tide rises 1.5x faster, shorter match", "저격총·카빈·권총만 · 멀리서 겨루기": "Snipers, carbines and pistols only",
    // 봇 단계(12/27)
    "봇 단계": "Bot level", "새내기": "Rookie", "고수": "Veteran", "봇이 늦게 쏘고 덜 아파요": "Bots shoot later and hurt less", "봇이 제대로 싸워요": "Normal strength", "봇이 빨리, 정확히 쏴요": "Bots shoot fast and straight",
    "새내기에서 한 번 이기면 열려요": "Win once on Rookie to unlock", "보통에서 한 번 이기면 열려요": "Win once on Standard to unlock", "새내기로 하기": "Play Rookie", "보통으로 하기": "Play Standard", "고수로 하기": "Play Veteran", "구리": "Bronze", "은": "Silver", "금": "Gold",
    // 총·물건
    "누르고 있으면 당기고 놓으면 쏴요": "Hold to draw, release to shoot", "끝까지 당길수록 멀리, 세게 날아가요": "A full draw flies farther and hits harder",
    "바다매": "Sea Falcon", "지정사수소총": "Marksman rifle", "소나기": "Cloudburst", "경기관총": "Light MG", "잔물결": "Ripple", "기관권총": "Machine pistol", "돌풍": "Squall", "두발 산탄총": "Double-barrel", "초승달": "Crescent", "활": "Bow", "물살": "Riptide", "배 젓는 노": "Boat oar", "화살": "Arrows", "섬광탄": "Flashbang", "섬광": "Flash", "섬광탄 없음": "No flashbangs", "화살 메기는 중": "Nocking an arrow",
    "총 무늬": "Gun skin", "벼락": "Lightning", "여의주 용": "Pearl Dragon", "홀로그램": "Hologram", "도깨비불": "Will-o'-wisp", "손에 익음": "Familiar", "능숙": "Skilled", "명수": "Expert", "달인": "Master", "처음": "New", "숙련": "Mastery", "매듭": "knot charm",
    "한 방": "Damage", "빠르기": "Fire rate", "거리": "Range", "소리 작기": "Quiet", "탄창": "Magazine", "이동": "Mobility", "내 것": "Owned", "제약 없음": "No limit", "무기": "Weapons", "시작 무기로 고르기": "Set as starting weapon", "시작 무기로 골랐어요": "Your starting weapon", "레벨 보상 코인": "Level-up coins",
    "샀어요. 이제 팀전과 결투를 이 무기로 시작해요": "Yours! You now start team matches and duels with it", "샀어요. 모든 총에 입혔어요": "Yours! Applied to all your guns", "샀어요. 바로 입었어요": "Yours! Now equipped", "코인이 모자라요": "Not enough coins", "지금은 살 수 없어요. 잠시 뒤 다시 해 주세요": "Can't buy right now. Please try again shortly", "코인: 5락실 출석·미션과 레벨 보상으로 모아요": "Coins: earned from daily visits, missions and leveling up",
    "고른 무기로 팀전과 결투를 시작해요 · 섬에서는 누구나 주워서 쓰고, 사격장에서 먼저 쏴 볼 수 있어요 · 코인은 출석·미션·레벨 보상으로만 모아요": "You start team matches and duels with the weapon you pick. On the island anyone can pick these up, and you can try them at the shooting range. Coins only come from visits, missions and leveling up",
    "맨손": "Fists", "참새": "Sparrow", "권총": "Pistol", "벌떼": "Swarm", "기관단총": "SMG", "파도": "Breaker", "돌격소총": "Assault rifle", "물총새": "Kingfisher", "카빈": "Carbine", "바위깨기": "Rocksplitter", "산탄총": "Shotgun",
    "소라": "Conch", "리볼버": "Revolver", "너울": "Swell", "전투소총": "Battle rifle", "수평선": "Horizon", "저격총": "Sniper rifle", "콩알탄": "Popper", "투척": "Throwable", "연막탄": "Smoke", "수류탄": "Grenade", "조약돌": "Pebble", "조개": "Shell", "산호": "Coral", "진주": "Pearl",
    "가벼운 탄": "Light ammo", "무거운 탄": "Heavy ammo", "산탄": "Shells", "붕대": "Bandage", "방어 조끼": "Body armor", "방어 조끼 50": "Body armor 50", "주무기": "Primary", "보조무기": "Secondary",
    "소총": "Rifle", "기관": "SMG", "저격": "Sniper", "지프": "Jeep", "오토바이": "Motorbike",
    // 봇
    "해무": "Sea Fog", "북서풍": "Northwester", "먹구름": "Raincloud", "샛별": "Daystar", "마파람": "Southwind", "된바람": "Norther", "검은여": "Black Reef", "갯바위": "Tide Rock", "밤물결": "Night Tide", "흰매": "White Hawk", "파수꾼": "Watchman", "새벽안개": "Dawn Mist", "솔개": "Kite", "까치놀": "Afterglow",
    "나": "You", "우리": "Us", "상대": "Them", "병사": "Soldier", "섬사람": "Islander",
    // 로딩·오류
    "준비 중": "Loading", "준비 중…": "Loading…", "시작": "Start", "시작!": "Go!", "새로 고침": "Reload page", "준비됐어요": "Ready", "화면을 누르면 바로 시작해요": "Tap the screen to start", "화면을 클릭하면 바로 시작해요": "Click the screen to start",
    "그래픽을 다시 불러오고 있어요. 잠시만요": "Restoring graphics, one moment", "그래픽이 복구되어 화질을 '높음'으로 유지합니다": "Graphics restored. Quality stays on High",
    "섬으로 가는 중…": "Heading to the island…", "섬 만드는 중…": "Building the island…", "사람과 물건 놓는 중…": "Placing players and loot…", "지도 그리는 중…": "Drawing the map…", "그림 준비 중…": "Preparing graphics…",
    "다 불러왔어요. 돌리면 바로 시작할 수 있어요": "Loaded. Turn your phone sideways to start", "게임 파일을 다 받지 못했어요. 새로 고침해 주세요.": "Some game files did not load. Please reload the page.", "게임 파일을 받지 못했어요. 새로 고침해 주세요.": "The game files did not load. Please reload the page.",
    "화면이 멈춰서 새 판으로 이어 드려요": "The screen froze, so we are starting a new match", "이 브라우저에서 3D 를 켤 수 없어요": "This browser cannot run 3D", "브라우저의 그래픽 가속이 꺼져 있어 많이 느려요": "Graphics acceleration is off, so the game will be slow",
    "크롬·엣지 설정 → 시스템 → ‘가능한 경우 그래픽 가속 사용’을 켜고 브라우저를 다시 열어 주세요.": "In Chrome or Edge, open Settings → System, turn on “Use graphics acceleration when available”, then restart the browser.", "3D 를 켤 수 없음": "3D unavailable",
    "맵을 만들지 못했어요. 인터넷 연결을 보고 다시 눌러 주세요.": "The map did not load. Check your connection and try again.", "프레임이 낮아져 화질을 '높음'으로 조정했어요": "Frame rate dropped, so quality was set to High",
    "폰을 가로로 돌려 주세요": "Turn your phone sideways", "게임을 불러오는 중…": "Loading the game…", "총 챙기는 중…": "Getting weapons ready…", "화면이 안 돌아가나요?": "Screen not rotating?", "아이폰: 오른쪽 위를 쓸어내려": "iPhone: swipe down from the top right and turn off", "세로 화면 고정": "Portrait Orientation Lock", "끄기": "\b",
    "안드로이드: 위쪽을 쓸어내려": "Android: swipe down from the top and turn on", "자동 회전": "Auto-rotate", "켜기": "\b", "다른 브라우저로 열기": "Open in another browser",
    // 설정
    "설정": "Settings", "닫기": "Close", "켜짐": "On", "꺼짐": "Off", "켬": "On", "끔": "Off", "배": "x", "이 기기에서는 자이로 센서를 지원하지 않아요": "This device has no gyro sensor", "자이로 센서 권한이 거부되었어요": "Gyro permission was denied", "자이로 센서 권한을 확인할 수 없어요": "Could not check gyro permission",
    "앞으로": "Forward", "뒤로": "Back", "왼쪽": "Left", "오른쪽": "Right", "달리기": "Sprint", "조용히 걷기": "Walk quietly", "점프": "Jump", "앉기": "Crouch", "왼쪽 기울이기": "Lean left", "오른쪽 기울이기": "Lean right", "줍기·문·타기·살리기 (길게: 오른쪽 기울이기)": "Pick up, door, ride, revive (hold: lean right)", "장전": "Reload",
    "큰 지도": "Full map", "FPS 표시": "Show FPS", "운전 시점": "Driving view", "마우스": "Mouse", "보기·사격/조준": "Look, fire / aim", "바꿀 동작의 키를 누른 뒤 새 키를 누르세요": "Click a key, then press the new one", "이미 쓰는 키면 서로 바뀌어요": "keys already in use swap places", "조작 키 처음대로": "Reset keys",
    "왼쪽 스틱": "Left stick", "이동 (안쪽 고리 = 조용히)": "Move (inner ring = quiet)", "오른쪽 끌기": "Drag right side", "시점·조준": "Look and aim", "좌우 기울이기": "Lean", "무기": "Weapon", "교체": "Swap",
    "화면 끌기 감도": "Touch sensitivity", "마우스 감도": "Mouse sensitivity", "조준할 때 감도": "Aim sensitivity", "조작 키": "Controls", "처음대로": "Reset", "알 수 없음": "Unknown", "자동": "Auto", "키를 누르세요": "Press a key",
    "높음": "High", "최상": "Ultra", "낮음": "Low", "아주 낮음": "Very low", "가장 낮음": "Lowest", "높음2": "High 2", "기기에 맞춰 알아서": "Picks what suits your device", "PC 전용 · 먼저 3초 재 봄": "PC only, runs a 3s test first", "30fps 고정": "Locked to 30fps", "FPS 숫자 보기": "Show FPS", "게임 중 F 키": "F key in game", "화질": "Quality", "음악": "Music", "감도·조작 설정": "Sensitivity and controls",
    "30 고정": "30 lock", "가벼운 섬": "Light island",
    // 첫 화면
    "조작": "Controls", "게시판": "Forum (Korean)", "마우스 보기": "Mouse: look", "왼클릭 쏘기": "Left click: fire", "우클릭 조준": "Right click: aim", "휠 무기 바꾸기": "Wheel: swap weapon", "휴대폰(가로)": "Phone (sideways)", "왼쪽 끌어서 이동(안쪽 고리 안에서 살살 = 조용히 걷기)": "Drag left to move (inner ring = walk quietly)", "오른쪽 끌어서 보기": "Drag right to look", "쏘기 버튼(양쪽)": "Fire buttons on both sides",
    "이어폰을 끼면 발소리 방향(앞뒤·위층)이 잘 들려요": "Wear headphones to hear where footsteps come from", "WASD 이동": "WASD: move", "마우스 사격/조준": "Mouse to fire and aim", "⚙ 설정에서 전체 조작 키 확인": "all keys are in ⚙ Settings",
    "에잇섬": "EIGHTSOME", "에잇섬 EIGHTSOME": "EIGHTSOME", "에잇섬 EIGHTSOME | 5락실": "EIGHTSOME | 5raksil",
    // 로딩 도움말
    "밀물은 바깥에서 안쪽으로 좁혀 와요. 지도의 점선 안으로 먼저 움직이세요.": "The tide closes in from the outside. Move inside the dotted circle early.", "뛰다가 던지면 콩알탄이 더 멀리 나가요.": "Throw a grenade while running and it flies farther.", "숨이 차면 조준이 흔들려요. 쏘기 전에 잠깐 멈추세요.": "Your aim sways when you are out of breath. Stop for a second before you shoot.",
    "시간이 지나면 낮은 길부터 물에 잠겨요. 물이 차기 전에 높은 자리를 잡으세요.": "Low paths flood first as time passes. Take high ground before the water rises.",
    "길가에 선 오토바이와 지프는 누구나 탈 수 있어요.": "Anyone can take the motorbikes and jeeps by the road.", "우리 편에게만 이름이 떠요. 이름이 없으면 적이에요.": "Only teammates show a name. No name means enemy.",
    // 판 안
    "생존 8": "Alive 8", "밀물까지": "Tide in", "축소까지": "Shrinks", "밀물 축소까지": "Zone shrinks in", "축소 중": "Shrinking", "밀물 축소 중": "Zone shrinking", "밀물 중": "Rising", "밀물 차오르는 중": "Tide rising", "마지막 밀물": "Final tide", "준비": "Ready", "라운드 종료": "Round over", "라운드 종료!": "Round over",
    "쓰러짐": "Down", "동료가 E를 4초 누르면 살아나요": "A teammate can hold E for 4s to revive you", "동료가 '살리기'를 4초 누르면 살아나요": "A teammate can hold Revive for 4s to get you up", "동료가 살리는 중…": "Being revived…", "그대로 있으면 곧 일어나요": "Stay still, almost up", "살리는 중": "Reviving", "처치됨": "Eliminated",
    "밀물 밖! 체력이 깎입니다 — 안쪽으로": "Outside the tide line! Get back inside", "착지 중… 가까운 빛기둥이 무기입니다": "Landing… light pillars mark weapons", "체력": "Health", "방탄": "Armor", "방탄 깨짐": "Armor broken",
    "쏘기": "Fire", "조준": "Aim", "줍기": "Pick up", "들기": "Take", "살리기": "Revive", "던지기": "Throw", "취소": "Cancel", "연막": "Smoke", "기울기": "Lean", "타기": "Ride", "열기": "Open", "문 열기": "Open door", "문 닫기": "Close door", "내리기": "Get out", "멈춤": "Brake", "가속": "Gas",
    "떼면 던짐 · 위를 볼수록 멀리 · 달리거나 점프하며 던지면 더 멀리 · 오른쪽 클릭 취소": "Release to throw · look up for distance · run or jump to throw farther · right click to cancel", "손 떼면 던짐 · 위를 볼수록 멀리 · 달리거나 점프하면 더 멀리": "Release to throw · look up, run or jump for distance",
    "마우스가 풀렸어요 · 화면을 클릭하면 다시 조준해요": "Mouse released. Click the screen to aim again", "화면을 한 번 더 클릭해 주세요 (마우스 잠금)": "Click the screen once more (mouse lock)", "왼쪽 클릭 누르고 겨눔 · 떼면 던짐 · 오른쪽 클릭 취소": "Hold left click to aim · release to throw · right click to cancel", "연막탄 없음": "No smokes left", "콩알탄 없음": "No grenades left", "도움닫기": "running throw",
    "앞쪽": "ahead", "뒤쪽": "behind", "왼쪽 앞": "front left", "오른쪽 앞": "front right", "왼쪽 뒤": "back left", "오른쪽 뒤": "back right", "밀물에 탈락": "Taken by the tide", "출혈로 탈락": "Bled out", "밀물": "Tide", "안전 구역 밖": "Outside the safe zone", "근처": "Nearby", "출혈": "Bleeding", "관통": "through cover", "지속 피해": "Damage over time", "머리 명중": "Headshot", "머리": "headshot", "누가": "By", "어디서": "Where", "맞은 총알": "Hits",
    // 12/27 밀물전 맵 셋
    "동료 시점": "Teammate view", "동료 시점으로 보는 중": "Watching your teammate", "우리 팀이 남아 있어요": "Your team is still in it", "앞 동료 보기": "Previous teammate", "다음 동료 보기": "Next teammate",
    "밀물전": "Rising Tide", "밀물전 4대4": "Rising Tide 4v4", "밀물전 맵 중 무작위": "Any of the tide maps", "4명씩 2팀 · 물이 차오르는 라운드전 · 먼저 3승": "4v4 rounds as the water rises \u00b7 first to 3", "4대4 · 물이 차오름 · 먼저 3승": "4v4 \u00b7 rising water \u00b7 first to 3", "먼저 3라운드 승리 · 물이 낮은 길부터 잠겨요": "First to 3 rounds \u00b7 low paths flood first", "자리 교대 · 5초 뒤 시작": "Sides swapped, starts in 5s", "다음 밀물까지": "Next tide in", "물이 다 찼어요": "Water at its peak", "힘이 빠져 체력이 깎여요 · 물 밖으로": "Exhausted, losing health \u00b7 get out of the water", "헤엄치는 중 · 총을 못 쏴요": "Swimming \u00b7 can't shoot", "여기는 곧 물에 잠겨요 · 높은 곳으로": "This spot floods soon \u00b7 go higher", "밀물전 승리!": "Tide victory!", "밀물전 무승부": "Tide draw", "밀물전 패배": "Tide defeat", "밀물전 승리": "Tide match won", "모래언덕 마을": "Dune Village", "사막 바닷가 흙집 마을 · 언덕·골목·마른 물길 세 층": "Desert seaside village \u00b7 dunes, alleys, dry riverbed", "우물 마당": "Well Yard", "언덕 마을": "Upper Village", "마른 물길": "Dry Riverbed", "모래톱": "Sandbar", "흙담집": "Mud House", "소금 창고": "Salt Store", "절벽 계단마을": "Cliff Steps", "바닷가 언덕의 다섯 단 골목 · 지붕이 윗동네 길": "Five terraces by the sea \u00b7 roofs are streets", "꼭대기 길": "Top Road", "지붕 골목": "Roof Lane", "마을 회관": "Town Hall", "어시장": "Fish Market", "선창": "Jetty", "멈춘 조선소": "Silent Shipyard", "마른 도크의 짓다 만 배 · 컨테이너와 크레인": "Half-built ship in a dry dock \u00b7 containers, crane", "짓다 만 배": "Unfinished Ship", "뱃머리": "Bow", "북쪽 마당": "North Yard", "철공소": "Iron Shop", "컨테이너": "Containers", "'봇과 바로 하기'를 누르면 같은 맵이 열려요": "Press Play vs bots to open the same map", "같은 맵에서 누가 더 잘하나 겨뤄 보세요": "See who does better on the same map", " · 다시 하면 같은 맵": " \u00b7 play again for the same map",
    "자리 교대 · 3초 뒤 시작": "Sides swapped, starts in 3s", "밀물에 휩쓸림": "taken by the tide", "탈락": "Eliminated", "밀물에 쓰러짐": "downed by the tide", "쓰러뜨림": "down", "= 탈락 ": " bled out ", "일어남": "back up",
    "운전석": "Driver", "운전 중엔 못 쏨 · 뒷자리는 쏠 수 있음": "Drivers cannot shoot, the back seat can", "뒷자리": "Back seat", "쏠 수 있음": "You can shoot from here", "밀물이 들어옵니다": "The tide is coming in", "다음 밀물 자리가 정해졌습니다": "Next safe zone is set", "동료가 살리기 전에 마무리": "Finish them before a teammate gets there", "한 판에 1번만 살릴 수 있어요": "Each teammate can be revived once per match", "다시 일어났어요!": "You are back up", "부활 완료 · 다음 쓰러짐은 바로 탈락": "Next time you go down, you are out",
    "북": "N", "북동": "NE", "동": "E", "남동": "SE", "남": "S", "남서": "SW", "서": "W", "북서": "NW", "두 손가락 확대": "pinch to zoom", "휠 / + -": "wheel / + -",
    "왼쪽을 끌면 걷고, 오른쪽을 끌면 둘러봐요": "Drag left to walk, drag right to look around", "왼쪽을 끌어 걷기": "Drag left to walk", "걷기": "to walk", "마우스로 둘러보기": "mouse to look around", "있어요": "\b", "'붕대'를 누르면 체력이 차요 · 숨어서 감으세요": "Tap the bandage to heal. Take cover first", "붕대 감기": "bandage up", "숨어서 감으세요": "take cover first", "붕대 감기 · 숨어서 감으세요": "to bandage up. Take cover first", "총알이 얼마 없어요 · '장전'": "Low ammo. Tap Reload", "총알이 얼마 없어요": "Low ammo",
    "빛기둥이 총이에요 · 다가가면 저절로 주워요": "Light pillars mark guns. Walk up to grab one", "'쏘기'로 쏘고 '조준'으로 크게 봐요": "Fire to shoot, Aim to zoom in", "왼쪽 클릭 쏘기 · 오른쪽 클릭 조준": "Left click to fire, right click to aim",
    "붕대 감는 중": "Bandaging", "장전 중": "Reloading", "누르고 있기": "Hold", "'살리기' 누르고 있기": "Hold Revive", "운전": "Driving", "막대 민 쪽으로 감": "steer with the stick", "가기": "go", "서기·뒤로": "brake, reverse", "꺾기": "steer", "멈춤(꺾으면서 누르면 미끄러짐)": "handbrake (tap in a turn to drift)", "마우스 둘러보기(놓으면 앞)": "mouse looks around", "1인칭": "first person", "3인칭": "third person", "뒷자리 · 쏠 수 있음": "Back seat, you can shoot",
    "여덟 명 중 마지막 한 사람 · 빛기둥 = 무기": "Eight drop in, one walks out · light pillars = weapons", "연습 판(순위에 안 올라가요) · 모두 같은 섬 · 여덟 명 중 마지막 한 사람": "Practice run, not ranked · same island for all", "모두 같은 섬": "Same island for everyone", "여덟 명 중 마지막 한 사람": "last one standing", "모두 같은 섬 · 여덟 명 중 마지막 한 사람": "Same island for everyone · last one standing", "연습 판(순위에 안 올라가요)": "Practice run (not ranked)", "동료 관전 중": "Watching your team", "우리 팀이 남아 있어요 · 끝까지 응원": "Your team is still in it", "잠깐 멈춤": "Paused", "화면을 클릭하면 이어서 해요": "Click the screen to continue",
    // 처치 알림의 총 종류(폰은 자리가 좁음)
    "돌격소총|w": "Rifle", "저격총|w": "Sniper", "돌격소총 · 머리|w": "Rifle · headshot", "저격총 · 머리|w": "Sniper · headshot",
    // 사격장(12/26)
    "사격장": "Range", "사격장 짓는 중…": "Setting up the range…", "탁자에서 총을 바꿔 들고 쏴 보세요 · 징을 쏘면 45초 도전": "Swap guns at the table · shoot the gong for a 45-second run", "쏴 보세요": "Take a shot", "몸통": "Body", "다리": "Legs",
    "탁자의 총을 바꿔 들 수 있어요": "Swap guns at the table", "그만두기": "Stop", "45초 도전": "45 s run", "총을 들고 기다리세요": "Get ready", "멀어요": "Far",
    "부표": "Buoy", "장독": "Jar", "탄착판": "Board", "여기까지가 사격장이에요": "The range ends here", "새 기록": "New best", "명중": "Hits", "첫 기록이에요": "First score", "쓰러뜨림": "Down",
    // 결과
    "처치": "Kills", "준 피해": "Damage", "버틴 시간": "Survived", "정확도": "Accuracy", "경기 시간": "Match time", "다시 하기": "Play again", "끝까지 보기": "Spectate", "나가기": "Leave", "재대결": "Rematch", "결투 승리!": "Duel won", "결투 무승부": "Duel drawn", "결투 패배": "Duel lost",
    "첫 처치!": "First elimination!", "가까운 총부터 주우세요 · 마지막까지 남으면 이겨요": "Grab the nearest gun · eight drop in, one walks out", "화면을 누르면 결과로": "Tap to see the results", "바로 새 판": "New match",
    "지도의 흰 선 안쪽에는 물이 안 들어와요": "Water never reaches inside the white line on the map", "수류탄이 구르는 소리가 나면 바로 멀리 뛰세요": "When you hear a grenade roll, run", "엔진 소리가 가까워지면 나무나 바위 뒤로 비켜서세요": "When an engine gets close, step behind a tree or rock",
    "장전하던 중이었어요. 가려진 곳에서 갈아 끼우세요": "You were reloading. Do it behind cover", "등 뒤에서 맞았어요. 발소리가 나는 쪽을 먼저 보세요": "Shot from behind. Turn toward footsteps first", "멀리서 머리를 맞았어요. 트인 곳에선 멈추지 마세요": "Headshot from far away. Keep moving in the open",
    "멀리서 맞았어요. 되쏘기 전에 가까운 엄폐물부터": "Shot from far away. Take cover before firing back", "산탄총은 바로 앞에서 가장 세요. 떨어져서 쏘세요": "Shotguns hit hardest up close. Fight from a distance",
    "쓰던 별명은 이미 다른 사람이 쓰고 있어 새 별명을 붙였어요.": "Someone else already uses your name, so we gave you a new one.", "방장의 연결을 기다리고 있어요": "Waiting for the host to reconnect", "연결되면 바로 이어져요": "The match resumes as soon as they are back", "이 기록 지키기": "Save this record", "저장하는 중": "Saving", "기록을 저장했어요": "Your record is saved", "바꾸기": "Change", "바꾸는 중": "Changing", "이미 누가 쓰는 이름이에요. 다른 이름을 골라 주세요.": "That name is taken. Pick another one.", "지금은 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.": "Could not change it now. Try again in a moment.", "이 브라우저에 저장돼 있던 기록을 찾아서 되살렸어요.": "We found your saved record in this browser and restored it.", "클릭하면 결과로": "Click to see the results",
    "지금 섬 주인은 나예요": "You are the island keeper", "넘을 기록": "To beat", "섬 주인 자리가 비어 있어요": "The keeper spot is open", "내 최고 기록을 넘었어요": "New personal best", "이제 내가 섬 주인이에요": "You are the island keeper now", "별명을 등록하면 다음 1등부터 섬 표지판에 이름이 걸려요": "Save a nickname and your next first place puts your name on the island sign", "모험가": "Adventurer",
    "우리 팀 승리!": "Your team wins", "우리 팀 탈락": "Your team is out", "아직 경기 중": "Match still on", "나는 탈락 · 동료는 싸우는 중": "You are out, your team fights on", "마지막 한 사람!": "Last soldier standing", "생존": "Alive", "밀물에 쓰러진 뒤 출혈로 탈락했습니다": "Downed by the tide, then bled out", "출혈로 탈락했습니다": "Bled out", "밀물에 휩쓸렸습니다": "Taken by the tide",
    // 같이 하기
    "같이 하기": "Play together", "방 고르기·코드": "Rooms / code", "같이 하기 방": "Play together", "봇과 바로 하기": "Play with bots", "아직 싸우는 사람이 있어요 · 판이 끝나면 한 판 더": "Others are still fighting. Another match after this one", "방장이 재대결을 누르면 바로 시작": "Starts when the host picks Rematch", "방장이 새 판을 열면 바로 시작": "Starts when the host opens a new match", "꽉 참": "Full", "붐빔": "Busy", "쾌적": "Open",
    "서버 고르기": "Pick a server", "서버 안에서 방을 만들거나 친구 방에 들어가요": "Make a room or join a friend's room", "사람 수를 못 불러왔어요 · 그래도 들어갈 수 있어요": "Player counts did not load, but you can still join", "사람 수를 불러오는 중…": "Loading player counts…", "지금은 모든 서버가 꽉 찼어요. 조금 뒤에 다시 와 주세요!": "All servers are full right now. Please try again soon.", "코드로 들어가기": "Enter a code", "이 서버는 꽉 찼어요. 다른 서버를 골라 주세요": "This server is full. Please pick another",
    "빠른 입장": "Quick join", "방 만들기": "Create room", "대기 중": "Waiting", "게임 중": "In match", "아직 방이 없어요 · 빠른 입장이나 방 만들기로 첫 방을 열어 보세요": "No rooms yet. Use Quick join or Create room to open one", "방 목록을 못 불러왔어요": "The room list did not load", "불러오는 중…": "Loading…", "같이 할 방을 찾는 중…": "Looking for a room…", "빈자리를 찾는 중…": "Looking for a free spot…",
    "링크를 복사했어요 · 친구에게 붙여 넣어 보내 주세요": "Link copied. Paste it to a friend", "친구가 알려 준 방 코드(4~6자)": "Room code from your friend (4 to 6 characters)", "들어가기": "Join", "코드는 영문·숫자 4~6자예요": "Codes are 4 to 6 letters or numbers", "한 판 더": "Another match", "초대 링크 보내기": "Send invite link", "방장": "Host", "정원 초과 · 다음 판 대기": "Room full, plays next match", "새로고침 필요 · 이번 판은 봇이 대신": "Needs to reload, a bot plays this match", "남은 자리": "Open spots:", "(팀 빈자리를 채움)": "(fill the teams)",
    "방장이 앞 판 결과를 보고 있어요 · '한 판 더'를 누르면 같이 시작해요": "The host is looking at the last result. You all start when they pick Another match", "방장이 시작하면 바로 시작합니다": "The match starts when the host starts it", "방을 만드는 중…": "Creating the room…", "들어가는 중…": "Joining…", "연결할 수 없어요": "Could not connect", "연결이 끊겼어요": "Connection lost", "방에 들어갈 수 없어요(방이나 서버가 꽉 찼거나, 이미 시작했거나, 서버가 꺼져 있음)": "Could not join. The room may be full or already playing, or the server is off.",
    "방장이 나가서 판이 끝났어요": "The host left, so the match ended", "방장이 나갔어요": "The host left", "방장과 게임 버전이 달라요 · 이 화면을 새로고침(당겨서 다시 불러오기)해 주세요": "Your game version differs from the host's. Please reload this page", "이번 판에 자리가 없었어요 · 다음 판을 기다려 주세요": "No spot this match. You are in for the next one", "방장 재대결 대기": "Waiting for host", "처음으로": "Main menu", "잠깐 멈칫할 수 있어요": "It may stutter for a moment", "방장이 나가서 내가 이어받았어요": "The host left, you are the host now", "판은 그대로 계속돼요": "The match goes on", "아직": "Still",
    // 레벨·꾸미기
    "한 판": "Match played", "순위": "Placement", "라운드 승리": "Rounds won", "결투 승리": "Duel won", "1위": "1st place", "도움": "Assists", "동료 살리기": "Revives", "오늘 첫 1위": "First win today", "군복": "Uniform", "헬멧": "Helmet", "총": "Gun", "칭호": "Title",
    "단청 군복": "Dancheong uniform", "단청 헬멧": "Dancheong helmet", "도깨비불 군복": "Will-o'-wisp uniform", "도깨비불 헬멧": "Will-o'-wisp helmet", "홀로그램 군복": "Hologram uniform", "홀로그램 헬멧": "Hologram helmet", "자개 군복": "Mother-of-pearl uniform", "자개 헬멧": "Mother-of-pearl helmet", "불씨 숯 군복": "Ember coal uniform", "불씨 숯 헬멧": "Ember coal helmet",
    "단에 두른 머리초와 등의 연꽃": "Painted hems and a lotus on the back", "단에서 오르는 푸른 불길": "Blue fire rising from the hems", "빛 따라 색이 도는 천과 얼음 박": "Color-shifting cloth and ice foil", "검은 비단에 나전 넝쿨": "Pearl vines on black silk", "단부터 타들어 가는 숯": "Charcoal smoldering from the hems", "머리초 띠와 정수리 연꽃": "Painted band and a lotus on top", "테에서 오르는 푸른 불길": "Blue fire rising from the brim", "깨진 얼음 박": "Cracked ice foil", "옻칠에 귀갑 자개 띠": "Lacquer with a pearl honeycomb band", "타들어 가는 숯과 불씨": "Smoldering coal and embers",
    "캐릭터": "Character", "어부": "Fisherman", "정비공": "Mechanic", "누구나": "Free for all", "노란 우비와 고무장화": "Yellow raincoat and rubber boots", "멜빵바지와 고글 털모자": "Overalls and a goggled beanie",
    "투척물": "Grenades", "이 기기에서는 가벼운 병사로 보여요": "This device shows the lighter Soldier", "못 받았어요 · 다음 판에 다시 받아요": "Download failed. It tries again next match", "받는 중이에요": "Downloading", "모래결 투척물": "Sand throwables", "야자잎 투척물": "Palm throwables", "물결 투척물": "Wave throwables", "단청 투척물": "Dancheong throwables", "호랑이 투척물": "Tiger throwables", "금넝쿨 투척물": "Gold vine throwables", "자개 투척물": "Mother-of-pearl throwables", "불씨 투척물": "Ember throwables", "바람이 그린 모래결": "Wind-drawn sand", "서리 앉은 가지": "Frosted branches", "은실로 짠 학과 구름": "Cranes and clouds in silver thread", "금실로 짠 넝쿨과 모란": "Vines and peonies in gold thread", "손으로 새긴 넝쿨": "Hand-engraved vines", "호랑이 털": "Tiger fur", "해 질 녘 구름": "Clouds at sundown", "금빛 테 용비늘": "Gold-edged dragon scales", "겹겹 물결": "Layered waves", "단청 연꽃": "Dancheong lotus", "숯 속 불씨": "Embers in charcoal", "갯골 물길": "Mudflat channels", "가죽끈 방풍 고글": "Wind goggles on a leather strap", "마른 풀을 꽂은 천": "Cloth with dry grass", "야자잎을 꽂은 천": "Cloth with palm leaves", "뱃밧줄 두 줄": "Two turns of ship rope", "그물 물결과 물안경": "Net ripples and swim goggles", "갯골 천과 갈대": "Mudflat cloth and reeds", "남색 줄무늬": "Navy stripe", "서리 천과 방풍 고글": "Frost cloth and wind goggles", "호랑이 털과 놋쇠 징": "Tiger fur and brass studs", "옻칠에 금넝쿨 띠": "Lacquer with a gold vine band", "용비늘과 등지느러미": "Dragon scales and a crest", "번쩍이는 벼락": "Flashing lightning", "구름 속 용": "Dragon in the clouds", "빛 따라 바뀌는 박": "Colour-shifting foil", "푸른 불길": "Blue fire", "옻칠에 박은 자개 넝쿨": "Mother-of-pearl vines in lacquer", "무늬": "Pattern",
    "사막 군복": "Desert uniform", "모래 헬멧": "Sand helmet", "사막 점박이 헬멧": "Desert speckle helmet", "사막 모래": "Desert sand", "섬 신병": "Island Rookie", "야자잎 군복": "Palm leaf uniform", "야자잎 헬멧": "Palm leaf helmet", "남색 헬멧": "Navy helmet", "숲 녹색": "Forest green", "갈대밭 군복": "Reed field uniform", "밤바다 군복": "Night sea uniform", "밤바다 헬멧": "Night sea helmet", "갯바위 군복": "Tide rock uniform", "갯벌 군복": "Mudflat uniform", "갯벌 헬멧": "Mudflat helmet", "귤밭 군복": "Tangerine uniform", "밀물 사냥꾼": "Tide Hunter", "청록 물결": "Teal wave", "은 도금": "Silver plate", "흰 헬멧": "White helmet", "설원 헬멧": "Snowfield helmet", "설원 군복": "Snowfield uniform", "단청": "Dancheong", "은빛 군복": "Silver uniform", "금 도금": "Gold plate", "호랑이 군복": "Tiger uniform", "호랑이 헬멧": "Tiger helmet", "자개 (나전)": "Mother-of-pearl", "에잇섬 고수": "Island Ace", "금테 헬멧": "Gold trim helmet", "황금 군복": "Golden uniform", "호랑이 무늬": "Tiger stripes", "용비늘 헬멧": "Dragon scale helmet", "노을 군복": "Sunset uniform", "용비늘 군복": "Dragon scale uniform", "불씨 숯": "Ember coal", "섬의 전설": "Island Legend",
    "갯벌": "Mudflat", "모래톱": "Sandbar", "방파제": "Breakwater", "등대": "Lighthouse", "섬지기": "Island Keeper", "첫 물때": "First Tide", "첫 물때: 공개 첫 2주(12/24~1/7)에 함께한 사람": "First Tide: played in the first two weeks (Dec 24 to Jan 7)", "최고 레벨": "Max level", "꾸미기": "Customize", "병사 등록 · 기록 지키기": "Register your soldier to keep your record",
    "기본 올리브": "Default olive", "기본 헬멧": "Default helmet", "기본": "Default", "칭호 없음": "No title", "야자잎 그림자": "Palm shadow", "마른 갈대": "Dry reeds", "그물 물결": "Net ripple", "젖은 바위": "Wet rock", "귤나무 잎": "Tangerine leaf", "야자잎 조각": "Palm pieces", "붓질 무늬": "Brush strokes", "물결 띠": "Wave bands", "고운 알갱이": "Fine grain", "각진 조각": "Angular shards", "금속 결": "Brushed metal", "호랑이 줄무늬": "Tiger stripe", "용 비늘": "Dragon scale", "금테 장식": "Gold trim", "자개 나전": "Mother-of-pearl", "단청 문양": "Dancheong pattern",
    "병사 미리보기": "Soldier preview", "끌어서 돌려 보기": "Drag to turn", "입는 중": "Equipped", "입어 보는 중": "Trying on", "겉모습만 바뀌어요 · 능력치·체력·총알은 모두 똑같아요 · 잠긴 것도 눌러서 입어 볼 수 있어요": "Looks only. Health, damage and ammo are the same for everyone. Tap locked items to try them on.", "총 스킨": "Gun finish", "헬멧 천": "Helmet cover", "얼룩무늬": "Camo", "팀 결과가 나오면 경험치가 들어와요": "XP comes in when your team's result is final", "휘장을 받았어요": "badge earned", "공개 첫 2주에 함께한 사람에게만 남아요": "Only for people who played in the first two weeks", "휘장을 달았어요": "badge earned",
    // 오늘의 섬
    "순위를 잠시 불러올 수 없어요.": "The ranking is unavailable for a moment.", "순위를 불러오지 못했어요.": "The ranking did not load.", "게임은 그대로 할 수 있어요.": "You can still play.", "오늘 순위": "Today's ranking", "최근 7일": "Last 7 days", "최근 7일 기록이 아직 없어요.": "No scores in the last 7 days yet.", "아직 기록이 없어요. 첫 기록의 주인공이 되어 보세요!": "No scores yet. The first one could be yours.", "테스터": "tester",
    "최근 7일 순위에는 프로필이 있는 사람 기록만 남아요.": "The 7 day ranking keeps registered players only.", "별명·기록 지키기": "Register", "7일 가운데 가장 높은 점수로 겨뤄요": "Your best score of the 7 days counts", "매일 0시(한국 시간)에 새 섬 · 하루 3번까지 기록": "New island daily at 00:00 KST (15:00 UTC) · 3 ranked runs a day",
    "오늘의 섬": "Daily island", "오늘은 모두 같은 섬 · 혼자 + 봇 7명": "Same map for all · you + 7 bots", "도전하기": "Ranked run", "연습으로 하기": "Practice run", "오늘 도전을 다 썼어요 · 순위에는 안 올라가요": "All ranked runs used today · not ranked", "방에서 나온 뒤 눌러 주세요": "Leave the room first", "오늘의 섬 순위": "Daily island ranking", "자랑하기": "Share",
    "아직 경기 중 · 판이 끝나면 점수가 나와요": "Match still on. Your score comes when it ends", "연습 판이라 순위에는 안 올라가요 · 내일 0시에 새 섬이 열려요": "Practice run, not ranked. A new island opens at 00:00 KST", "기록을 올리는 중…": "Submitting your score…", "오늘 도전 3번을 이미 다 써서 이 판은 순위에 안 올라가요": "You have used all 3 ranked runs today, so this one is not ranked", "날짜가 바뀌어 이 판은 순위에 안 올라가요 · 새 섬이 열렸어요": "The day changed, so this run is not ranked. A new island is open", "이 판은 순위에 올릴 수 없어요": "This run cannot be ranked", "지금은 순위 서버가 바빠요 · 기록은 이 기기에 두었다가 다음에 다시 올릴게요": "Ranking server is busy. Your score is saved and will be sent later", "오늘 내 최고 기록이에요": "Your best today", "연습으로 한 번 더": "Another practice run",
    "친구에게 도전장 보내기": "Challenge a friend", "도전장 보내기": "Challenge a friend", "'봇과 바로 하기'를 누르면 같은 섬이 열려요": "Press Play with bots to open the same island", "같은 섬에서 누가 더 잘하나 겨뤄 보세요": "See who does better on the same island", "같은 결투장에서 누가 더 잘하나 겨뤄 보세요": "See who does better in the same arena", "내가 이겼어요": "You did better", "비겼어요": "A tie", "아직 친구가 앞서요": "Still ahead of you", "다시 하면 같은 섬": "Retry on the same island", "다시 하면 같은 결투장": "Retry in the same arena", "'봇과 바로 하기'를 누르면 같은 결투장이 열려요": "Press Play with bots to open the same arena", "복사가 안 돼요": "Could not copy", "같은 상대와 붙어 봐": "Try the same opponents", "같은 섬에서 나를 이겨 봐": "Beat me on the same island", "자랑 카드": "Score card", "친구에게 보내면 오늘 같은 섬에서 내 기록에 도전할 수 있어요.": "Send it to a friend and they can try to beat your score on the same island today.", "보내기": "Send", "도전 링크 복사": "Copy challenge link", "링크를 복사했어요": "Link copied", "에잇섬 오늘의 섬": "EIGHTSOME daily island", "보냈어요": "Sent", "그림을 저장하고 도전 링크를 복사했어요": "Image saved and challenge link copied", "그림을 저장했어요": "Image saved",
    // 병사 등록
    "병사 등록": "Register soldier", "서버에 저장됐어요": "Saved on the server", "서버에 저장하는 중이에요. 이 기기에는 이미 저장돼 있어요": "Saving to the server. Already saved on this device", "5락실 에잇섬 페이지에서 열면 등록할 수 있어요.": "You can register from the EIGHTSOME page on 5raksil.", "에잇섬 페이지로 가기": "Go to the EIGHTSOME page", "이 브라우저에만": "only in this browser", "있어요. 별명만 정하면 기록이 서버에 저장돼서, 기기를 바꾸거나 브라우저를 지워도 그대로 이어져요.": "\b. Pick a nickname and it is stored on our server, so you keep it even if you change devices or clear the browser.", "별명만 정하면 기록이 서버에 저장돼서, 기기를 바꾸거나 브라우저를 지워도 그대로 이어져요.": "Pick a nickname and your record is stored on our server, so you keep it even if you change devices or clear the browser.",
    "별명": "Nickname", "한글·영문·숫자 2~10자": "2 to 10 letters or numbers", "등록하는 중": "Registering", "등록하기": "Register", "나중에": "Later", "이메일이나 전화번호는 받지 않아요.": "We never ask for an email or phone number.", "이미 등록했어요": "I already registered", "인식표가 나왔어요": "Your dog tag is ready", "인식표의": "The", "복구 코드|b": "recovery code", "복구 코드": "Recovery code", "가 기록을 되찾는 열쇠예요. 그림으로 저장하거나 나에게 보내 두세요.": " on the tag is the only way to get your record back. Save the image or send it to yourself.", "가 기록을 되찾는 열쇠예요. 그림으로 저장하거나 코드를 적어 두세요.": " on the tag is the only way to get your record back. Save the image or write the code down.",
    "그림 저장": "Save image", "코드 복사": "Copy code", "나에게 보내기": "Send to myself", "기록 불러오기": "Load a record", "인식표에 적힌": "Enter the", "를 넣어 주세요.": " from your dog tag.", "그래도 되살리기": "Restore anyway", "되살리기": "Restore", "불러오는 중": "Loading", "그래도 불러오기": "Load anyway", "불러오기": "Load", "코드를 잃어버렸나요?": "Lost your code?", "복구 요청 보내기": "Ask for help", "다른 기기에서 지운 프로필이에요. 지금 기록은": "This profile was deleted on another device. Your current record is", "이 기기에만": "only on this device", "있고, 30일 안에는 되살릴 수 있어요.": "\b, and you can restore the profile within 30 days.", "되살리는 중": "Restoring", "다른 기록 불러오기": "Load another record", "인식표를 아직 저장하지 않았어요. 브라우저를 지우면 복구 코드가 있어야 되찾을 수 있어요.": "You have not saved your dog tag yet. If you clear the browser, you will need the recovery code.", "인식표 보기": "View dog tag", "별명 바꾸기": "Change nickname",
    "다른 기록을 불러오면 지금 기록은 이 코드로만 되찾을 수 있어요. 먼저 저장해 주세요.": "If you load another record, this code is the only way back to the current one. Save it first.", "지금은 되살리지 못했어요. 잠시 뒤 다시 해 주세요.": "Could not restore it right now. Please try again soon.", "쓸 수 없는 말이 들어 있어요. 다른 별명을 골라 주세요.": "That nickname is not allowed. Please pick another.", "한글·영문·숫자로 2~10자를 써 주세요.": "Use 2 to 10 letters or numbers.", "이 브라우저에 저장돼 있던 기록을 찾아서 되살렸어요. 별명은 닫은 뒤 바꿀 수 있어요.": "Found and restored a record saved in this browser. You can change the nickname after closing this.", "지금은 등록하지 못했어요. 기록은 이 기기에 그대로 있으니 잠시 뒤 다시 해 주세요.": "Could not register right now. Your record is safe on this device, please try again soon.", "복구 코드는 12자리예요.": "Recovery codes have 12 characters.", "지금은 불러오지 못했어요. 잠시 뒤 다시 해 주세요.": "Could not load it right now. Please try again soon.",
    "복사했어요. 메모장이나 나와의 채팅에 붙여 넣어 두세요.": "Copied. Paste it somewhere safe, like a note to yourself.", "복사하지 못했어요. 그림을 저장해 주세요.": "Could not copy it. Please save the image.", "에잇섬 복구 코드": "EIGHTSOME recovery code", "보냈어요. 다른 사람에게는 보여 주지 마세요.": "Sent. Do not show it to anyone else.", "이 브라우저에서는 보내지 못해요. 코드를 복사해 주세요.": "This browser cannot send it. Please copy the code.", "저장했어요. 안 보이면 그림을 길게 눌러 저장하거나 코드를 복사해 주세요.": "Saved. If you cannot find it, press and hold the image to save it, or copy the code.", "저장하지 못했어요. 그림을 길게 눌러 저장하거나 코드를 복사해 주세요.": "Could not save it. Press and hold the image to save it, or copy the code.",
    "지운 프로필이에요. 되살리기": "Deleted profile. Restore", "기록이 서버에 저장돼요": "saved on the server", "인식표를 저장해 주세요": "save your dog tag", "이 기록은 아직 이 브라우저에만 있어요": "This record is only in this browser so far", "기록 지키기": "Keep my record", "다른 기기에서 지운 프로필이에요": "This profile was deleted on another device", "복구 코드를 아직 저장하지 않았어요": "You have not saved your recovery code yet", "기록이 서버에 저장됐어요": "Record saved on the server", "서버에 저장하는 중이에요": "Saving to the server",
    // 서버가 보내는 말(profile.js)
    "이미 누가 쓰는 이름이에요. 다른 이름을 골라 주세요.": "That name is taken. Please pick another.", "틀린 코드를 너무 많이 넣었어요. 내일 다시 해 주세요.": "Too many wrong codes. Please try again tomorrow.", "오늘 요청이 너무 많아요. 기록은 이 기기에 그대로 있으니 내일 다시 해 주세요.": "Too many requests today. Your record is safe on this device, please try again tomorrow.", "이 브라우저에 저장된 프로필이 있어요. 프로필 페이지를 새로 열면 되살아나요.": "This browser has a saved profile. Open the profile page again to restore it.", "복구 코드가 새로 나와서 이 코드는 더 쓸 수 없어요. 새로 받은 코드를 넣어 주세요.": "This code was replaced by a newer one. Please enter the new code.", "지운 지 30일이 지나 완전히 사라진 프로필이에요.": "This profile was deleted over 30 days ago and is gone.", "그런 복구 코드가 없어요. 다시 확인해 주세요.": "No such recovery code. Please check it again.", "오늘 저장을 너무 많이 했어요. 기록은 이 기기에 그대로 있어요.": "Too many saves today. Your record is safe on this device.",
  };
  const PL = {   // 곳 이름
    "소금장터": "Salt Market", "느티나무 마당": "Old Tree", "학교 옥상": "Rooftop", "목욕탕": "Bathhouse", "물결중학교 옥상": "Rooftop", "바닷바람 목욕탕": "Bathhouse",
    "빈등대": "Old Lighthouse", "소금부두": "Salt Pier", "갈매기 마을": "Gull Village", "봉우리 무전탑": "Radio Peak", "숨은굴": "Hidden Cave", "귤밭 농가": "Tangerine Farm", "돌깨는 골": "Quarry", "구름재 관측소": "Cloud Observatory",
    "얼음창고 부두": "Icehouse Pier", "어시장 지붕": "Fish Market", "윗골목": "Upper Alley", "양조장 골목": "Brewery Alley", "소금창고 거리": "Salt Store Street", "우체국 거리": "Post Office Street", "갯내 골목": "Seaside Alley", "돌담 골목": "Stone Wall Alley",
  };
  // 별명 자동 이름(빠른 수달 …)
  const ADJ = { "빠른": "Quick", "느긋한": "Easygoing", "용감한": "Brave", "졸린": "Sleepy", "배고픈": "Hungry", "신난": "Merry", "수줍은": "Shy", "똑똑한": "Clever", "엉뚱한": "Quirky", "반짝이는": "Shiny", "조용한": "Quiet", "씩씩한": "Sturdy", "날쌘": "Swift", "포근한": "Cozy", "명랑한": "Cheery", "꼼꼼한": "Careful" };
  const ANI = { "수달": "Otter", "고양이": "Cat", "강아지": "Puppy", "판다": "Panda", "펭귄": "Penguin", "다람쥐": "Squirrel", "여우": "Fox", "너구리": "Raccoon", "부엉이": "Owl", "고래": "Whale", "토끼": "Rabbit", "햄스터": "Hamster", "거북이": "Turtle", "사슴": "Deer", "오리": "Duck", "곰": "Bear" };
  const MON = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const ord = n => { const v = +String(n).replace(/,/g, ""), t = v % 100, o = v % 10; return n + (t > 10 && t < 14 ? "th" : o === 1 ? "st" : o === 2 ? "nd" : o === 3 ? "rd" : "th"); };
  const pl = (n, w) => `${n} ${w}${+n === 1 ? "" : "s"}`;
  const P = [
    // 봇 단계
    ["친구 도전장은 {s} 봇으로 겨뤄요", l => `This challenge uses ${l} bots`], ["{s} 봇 · {n}승 / {n}판", (l, w, n) => `${l} bots · ${pl(w, "win")} / ${n} played`], ["{s} 휘장을 받았어요", g => `${g} badge earned`], ["{s} 휘장까지 {n}승", (g, n) => `${pl(n, "win")} to ${g} badge`], ["최다 처치 새 기록 {n}명", n => `New best: ${pl(n, "kill")}`], ["최다 처치 {n}명", n => `Best: ${pl(n, "kill")}`], ["{s} 단계가 열렸어요", l => `${l} unlocked`],
    ["{s} · {n}승 / {n}판 · 최다 처치 {n}명", (d, w, n, k) => `${d} · ${pl(w, "win")} / ${n} played · best ${pl(k, "kill")}`],
    ["친구({s})의 기록 {n}위, 처치 {n}명 · {s} 봇", (w, x, y, l) => `Beat ${w}: ${ord(x)}, ${pl(y, "kill")} · ${l} bots`], ["친구({s})의 기록 {n} 대 {n} · {s} 봇", (w, x, y, l) => `Beat ${w}: ${x} to ${y} · ${l} bots`],
    // 친구 도전장
    ["에잇섬 결투 {n} 대 {n}", (x, y) => `EIGHTSOME duel ${x} to ${y}`], ["에잇섬 {n}위, 처치 {n}명", (x, y) => `EIGHTSOME: ${ord(x)} place, ${pl(y, "kill")}`],
    ["친구({s})의 기록 {n}위, 처치 {n}명", (w, x, y) => `Beat ${w}: ${ord(x)}, ${pl(y, "kill")}`], ["친구({s})의 기록 {n} 대 {n}", (w, x, y) => `Beat ${w}: ${x} to ${y}`], ["친구({s})는 {n}위, 처치 {n}명", (w, x, y) => `Your friend ${w}: ${ord(x)}, ${pl(y, "kill")}`], ["친구({s})는 {n} 대 {n}", (w, x, y) => `Your friend ${w}: duel ${x} to ${y}`], ["{s}의 기록 {n}위, 처치 {n}명", (w, x, y) => `Beat ${w}: ${ord(x)} place, ${pl(y, "kill")}`], ["{s}의 기록 {n} 대 {n}", (w, x, y) => `Beat ${w}: duel ${x} to ${y}`], ["{s} {n}위, 처치 {n}명", (w, x, y) => `${w}: ${ord(x)}, ${pl(y, "kill")}`], ["{s} {n} 대 {n}", (w, x, y) => `${w}: ${x} to ${y}`], ["{n}위, 처치 {n}명", (x, y) => `${ord(x)}, ${pl(y, "kill")}`], ["{n} 대 {n}", (x, y) => `${x} to ${y}`], ["{s}의 기록 {s}", (w, x) => `Beat ${w}: ${x}`], ["친구({s})의 기록 {s}", (w, x) => `Beat your friend ${w}: ${x}`], ["친구({s})는 {s}", (w, x) => `Your friend ${w}: ${x}`],
    ["{n}월 {n}일", (m, d) => `${MON[+m] || m} ${d}`],
    ["1위 {n}번", n => pl(n, "win")], ["{n}위", n => ord(n)], ["{n}위 팀 {s}", (n, s) => `${ord(n)} team: ${s}`], ["{n}위 {s}", (n, s) => `${ord(n)}: ${s}`], ["/ {n}팀", n => `/ ${n} teams`], ["{n}명", n => n], ["{n}/{n}명", (a, b) => `${a}/${b}`], ["{n}점", n => `${n} pts`], ["{n}초", n => `${n}s`], ["{n}배", n => `${n}x`],
    ["생존 {n}", n => `Alive ${n}`], ["처치 {n}", n => `Kills ${n}`], ["피해 {n}", n => `Damage ${n}`], ["팀 남음 {n}", n => `Teams ${n}`], ["팀 {n}", n => `Team ${n}`], ["붕대 {n}", n => `Bandage ${n}`], ["수류탄 {n}", n => `Grenade ${n}`], ["연막탄 {n}", n => `Smoke ${n}`], ["방탄복 {n}", n => `Armor ${n}`],
    ["씨앗 {n}", n => `Seed ${n}`], ["{s}급", s => s], ["병사{n}", n => `Soldier${n}`],
    // 첫 화면 조작 안내: "키 뜻"
    ["{s} 이동", k => `${k}: move`], ["{s} 달리기", k => `${k}: sprint`], ["{s} 조용히 걷기", k => `${k}: walk quietly`], ["{s} 점프", k => `${k}: jump`], ["{s} 앉기", k => `${k}: crouch`], ["{s} 기울이기", k => `${k}: lean`], ["{s} 장전", k => `${k}: reload`], ["{s} 줍기·차 타기", k => `${k}: pick up, get in`], ["{s} 주무기", k => `${k}: primary`], ["{s} 보조무기", k => `${k}: secondary`], ["{s} 수류탄", k => `${k}: grenade`], ["{s} 연막탄", k => `${k}: smoke`], ["{s} 섬광탄", k => `${k}: flashbang`], ["{s} 붕대(한 판 한 번)", k => `${k}: bandage (once a match)`], ["{s} 큰 지도", k => `${k}: full map`], ["{s} 운전 시점", k => `${k}: driving view`],
    // 설정
    ["기울여 조준(자이로) {s}", s => `Tilt to aim (gyro) ${s}`], ["위아래 반전 {s}", s => `Invert vertical ${s}`], ["자동 사격 {s}", s => `Auto fire ${s}`], ["그래픽: {s}", s => `GPU: ${s}`], ["화질 {s} {n}단계", (s, n) => `quality ${s === "high" ? "High" : s === "low" ? "Low" : s === "min" ? "Very low" : s}, step ${n}`], ["화질 {s}", s => `quality ${s === "Standard" ? "Medium" : s}`],
    ["최상 화질 성능 측정 중… {n}초", n => `Testing Ultra quality… ${n}s`], ["최상 화질 켜짐 (평균 {n}fps)", n => `Ultra quality on (average ${n}fps)`], ["이 PC 에서는 높음을 추천해요 (측정 평균 {n}fps)", n => `High is a better fit for this PC (average ${n}fps)`], ["팀전 시작 무기 · 두발 산탄총 {s}", n => `Starting weapon: ${n} (Double-barrel)`], ["팀전 시작 무기 · {s} {s}", (k, n) => `Starting weapon: ${n} (${k})`],
    // 판 안
    ["결투장 · {s}", s => `Arena · ${s}`], ["밀물전 · {s}", s => `Rising Tide · ${s}`], ["씨앗 {n} · 먼저 3라운드 승리 · 물이 낮은 길부터 잠겨요", n => `Seed ${n} · first to 3 rounds · low paths flood first`], ["에잇섬 밀물전 {n} 대 {n} · 같은 상대와 붙어 봐", (a, b) => `EIGHTSOME Rising Tide ${a} : ${b} · face the same rivals`], ["{s} · 먼저 4라운드 승리 · 30초 후 밀물 축소", s => `${s} · first to 4 rounds · zone shrinks after 30s`], ["오늘 {n}번째 도전", n => `Ranked run ${n} today`], ["에잇섬 · {s}", s => `EIGHTSOME · ${s}`], ["{n}팀 중 마지막 한 팀 · 청록 = 우리 편 · 빛기둥 = 무기", n => `Last team standing · ${n} teams · teal = your team · light pillars = weapons`],
    ["{n}m 도움닫기", n => `${n}m running`], ["{n}발 맞음", n => pl(n, "hit")], ["{n}발 (머리 {n})", (n, h) => `${pl(n, "hit")} (${h} to the head)`], ["{n}발 (머리 {n} · 다리 {n})", (n, h, l) => `${pl(n, "hit")} (${h} to the head, ${l} to the legs)`], ["{n}발 (다리 {n})", (n, l) => `${pl(n, "hit")} (${l} to the legs)`], ["(머리 {n})", h => `(${h} to the head)`], ["라운드 {n}", n => `Round ${n}`], ["라운드 승리 {n} : {n}", (a, b) => `Round won ${a} : ${b}`], ["라운드 무승부 {n} : {n}", (a, b) => `Round drawn ${a} : ${b}`], ["라운드 패배 {n} : {n}", (a, b) => `Round lost ${a} : ${b}`], ["상대 남은 체력 {n}", n => `They had ${n} health left`],
    ["이제 {n}명 남았어요", n => `${n} still standing`], ["{n}초 만에 첫 처치를 했어요", n => `First elimination in ${n}s`], ["첫 처치 {n}초 → {n}초", (a, b) => `First elimination ${a}s → ${b}s`], ["피해 {n}를 줬어요 · 상대 체력은 100이에요", n => `You dealt ${n} damage · everyone has 100 health`],
    ["섬 주인 {s}", s => `Island keeper: ${s}`], ["맞수 {s}", s => `Rival: ${s}`], ["최고 {n}위, 처치 {n}명", (p, k) => `best ${ord(p)}, ${pl(k, "kill")}`], ["내 최고 {n}위, 처치 {n}명", (p, k) => `your best ${ord(p)}, ${pl(k, "kill")}`],
    ["{s}의 등대", s => `${s}'s Lighthouse`], ["섬 주인 {s} · {n}점", (s, n) => `Island keeper: ${s} · ${n} pts`], ["지금 섬 주인은 나예요 · {n}점", n => `You are the island keeper · ${n} pts`], ["넘을 기록 · 내 최고 {n}위, 처치 {n}명", (p, k) => `Beat your best: ${ord(p)}, ${pl(k, "kill")}`], ["맞수 {s} · 최고 {n}위, 처치 {n}명", (s, p, k) => `Rival ${s} · best ${ord(p)}, ${pl(k, "kill")}`],
    ["맞수 {s}의 기록을 넘었어요", s => `You passed your rival ${s}`], ["맞수 {s}님과 같은 점수예요", s => `Tied with your rival ${s}`], ["맞수까지 {n}점", n => `${n} pts behind your rival`],
    ["처치! {s}", s => `${s} eliminated`], ["상대 {n}명 남음", n => `${pl(n, "enemy").replace("enemys", "enemies")} left`], ["{n}팀 남음", n => `${pl(n, "team")} left`], ["{n}명 남음", n => `${n} left`], ["{s} 부서짐", s => `${s} destroyed`], ["물이 {n}초 동안 차오릅니다 · 하얀 원 안으로", n => `Water rises for ${n}s · get inside the white circle`], ["{n}초 뒤 물이 차오릅니다 · 지도의 하얀 원", n => `Tide rises in ${n}s · white circle on the map`],
    ["쓰러뜨림! {s}", s => `${s} is down`], ["{s} 쓰러짐!", s => `${s} is down`], ["옆에서 E 를 {n}초 누르고 있으면 일어나요", n => `Hold E for ${n}s to revive`], ["옆에서 '살리기'를 {n}초 누르고 있으면 일어나요", n => `Hold Revive for ${n}s`], ["{s} 덕분", s => `by ${s}`], ["살렸어요! {s}", s => `${s} is back up`], ["팀 하나 탈락 · {n}팀 남음", n => `A team is out · ${pl(n, "team")} left`],
    ["총은 {s} {n}m 빛기둥에", (w, n) => `gun ${n}m ${w === "Left" ? "to the left" : w === "Right" ? "to the right" : w} at the light pillar`], ["달리기 · {s} 있어요", s => `to sprint · ${s}`], ["달리기 · 마우스로 둘러보기", () => "to sprint · mouse to look around"], ["{s} 있어요", s => s], ["지도의 하얀 원 안이 안전해요 · {s} {n}m", (w, n) => `The white circle on the map is safe · ${n}m ${w === "Left" ? "to the left" : w === "Right" ? "to the right" : w}`], ["총은 다가가면 저절로 주워요 · {s} {n}m", (w, n) => `Walk up to a gun to grab it · ${n}m ${w === "Left" ? "to the left" : w === "Right" ? "to the right" : w}`],
    ["{s} 운전", s => `${s}, driving`], ["{s} 뒷자리", s => `${s}, back seat`],
    ["쓰러짐 · 동료 쪽으로 기어가세요 {n}초", n => `Down · crawl to a teammate ${n}s`], ["({s}[과와] 바꾸기)", s => `(swap for ${s})`], ["빈 자리 {n}", n => `${pl(n, "seat")} free`], ["{s} {n}m", (s, n) => `${s} ${n}m`], ["({s})", s => `(${s})`], ["{s} ({s})", (a, b) => `${a} (${b})`],
    ["상대 {s}", s => `vs ${s}`], ["총 {n}라운드", n => pl(n, "round")], ["준 피해 {n}", n => `damage ${n}`], ["출혈로 탈락 · {s} ({s})에게 쓰러졌습니다", (a, w) => `Bled out · downed by ${a} (${w})`], ["출혈로 탈락 · {s}에게 쓰러졌습니다", a => `Bled out · downed by ${a}`], ["{s} 에서 당했습니다", s => `Eliminated by ${s}`], ["{s} · 쓰러짐", s => `${s} · down`], ["{s} · 탈락", s => `${s} · out`],
    // 같이 하기
    ["서버 {n} {s}", (n, s) => `Server ${n} ${s}`], ["서버 {n} 방 목록", n => `Server ${n} rooms`], ["서버 {n}", n => `Server ${n}`], ["에잇섬 같이 하자! 방 코드 {s}", c => `Play EIGHTSOME with me! Room code ${c}`], ["새로 온 친구 {n}명이 기다려요", n => `${pl(n, "new player")} waiting`], ["{s} ›", s => `${s} ›`], ["친구를 부르려면 링크를 보내거나 코드를 알려 주세요 · 최대 {n}명(빈 자리는 봇)", n => `Invite friends with the link or the code · up to ${n} players (bots fill empty spots)`],
    ["방식: {s}", s => `Mode: ${s}`], ["맵: {s}", s => `Map: ${s}`], ["결투장: {s}", s => `Arena: ${s}`], ["규칙: {s}", s => `Rules: ${s}`], ["날씨: {s}", s => `Weather: ${s}`], ["나는", () => "you are"], ["나는 팀 {n}", n => `you are team ${n}`], ["봇 {n}명", n => pl(n, "bot")], ["봇 {n}명 (팀 빈자리를 채움)", n => `${pl(n, "bot")} (fill the teams)`], ["남은 자리 봇 {n}명 (팀 빈자리를 채움)", n => `${pl(n, "bot")} (fill the teams)`], ["방 {s}", c => `Room ${c}`], ["사람 {n}명 + 봇 {n}", (a, b) => `${pl(a, "player")} + ${pl(b, "bot")}`], ["방장이 나가서 {s}님이 이어받았어요", s => `The host left, ${s} is the host now`],
    // 레벨·꾸미기
    ["{n}월 {n}일에 열림", (m, d) => `Opens ${MON[+m]} ${d}`], ["{n}월 {n}일 열림", (m, d) => `Opens ${MON[+m]} ${d}`], ["입어 보는 중 · {n}월 {n}일에 열림", (m, d) => `Trying on · opens ${MON[+m]} ${d}`], ["병사로 바꾸면 써요 · {s} 모자는 그대로", s => `Worn by the Soldier · the ${s} keeps their own hat`],
    ["동료 시점 {n}/{n}", (n, m) => `Teammate view ${n}/${m}`], ["{s} · 클릭이나 ←→ 로 바꾸기", w => `${w} · click or ←→ to switch`], ["자리 교대 · {n}초 뒤 시작", n => `Switching sides · starts in ${n}s`], ["허수아비 {n}m", n => `Dummy ${n}m`], ["새 맵 {s} · 밀물전 4대4로 바꿨어요", m => `New map ${m} · switched to Rising Tide 4v4`], ["코인 {n}개로 사기", n => `Buy for ${n} coins`], ["코인 {n}개 더 모으면 살 수 있어요", n => `${n} more coins needed`], ["코인 {n}", n => `${n} coins`], ["숙련 {s}", s => `Mastery: ${s}`], ["{n}/{n} 처치", (a, b) => `${a}/${b} kills`], ["{n} 처치", n => `${n} kills`], ["아까워요! 피해를 {n} 더 줬으면 이겼어요", n => `So close! Just ${n} damage short`], ["피해를 {n} 주고 졌어요. {n} 더 줘야 했어요", (a, b) => `You dealt ${a} damage. You needed ${b} more`], ["다음 보상 · Lv {n}까지 {n} XP", (n, x) => `Next reward · ${x} XP to Lv ${n}`], ["다음 보상 · Lv {n}", n => `Next reward · Lv ${n}`], ["다음 별까지 {n} XP", n => `${n} XP to the next star`], ["별 {n}개 · 별마다 코인 {n}", (a, b) => `${a} stars · ${b} coins per star`], ["별 {n}개", n => `${n} stars`],
    ["오늘 {n}번째 도전 · 모두 같은 섬 · 여덟 명 중 마지막 한 사람", n => `Ranked run ${n} · same island for all`], ["한 판 최대", () => "Match cap"], ["연승 {n}", n => `Win streak ${n}`], ["윗자리 {n}판 연속", n => `Top places ${n} in a row`], ["{s} 휘장", s => `${s} badge`], ["{s} 휘장을 달았어요", s => `${s} badge earned`], ["다음 {s} Lv {n}", (s, n) => `next ${s} at Lv ${n}`], ["Lv {n}에 열림", n => `Unlocks Lv ${n}`], ["다음 레벨까지 {n}", n => `${n} to next level`], ["레벨 업! Lv {n}", n => `Level up! Lv ${n}`], ["새 꾸미기: {s}", s => `new: ${s}`],
    // 오늘의 섬
    ["{s} 게임은 그대로 할 수 있어요.", s => `${s} You can still play.`], ["내 순위 {n}위 · {n}점 (기록 올린 때)", (r, p) => `Your rank ${ord(r)} · ${p} pts (when submitted)`], ["오늘 남은 도전 {n}/{n}", (a, b) => `${a}/${b} left today`], ["남은 도전 {n}/{n}", (a, b) => `ranked runs left ${a}/${b}`], ["내 최고 {n}점", n => `Your best ${n}`], ["{s}의 기록 {n}점에 도전", (s, n) => `Beat ${s}'s score of ${n}`], ["{s}의 도전장 · 오늘의 섬에서 겨뤄 보세요", s => `${s} challenged you on today's island`], ["오늘 1위 {s} · {n}점", (s, n) => `Today's best: ${s} · ${n} pts`], ["오늘의 섬 · {s}", s => `Daily island · ${s}`], ["오늘 {n}위", n => `${ord(n)} today`], ["기록을 올렸어요 · 오늘 내 최고 {n}점", n => `Score submitted · your best today ${n}`], ["다시 도전 ({n}번)", n => `Try again (${n} left)`], ["에잇섬 오늘의 섬 {n}점 · 같은 섬에서 내 기록 깨 봐", n => `EIGHTSOME daily island: ${n} pts. Beat my score on the same island`],
    // 병사 등록
    ["레벨 {n}", n => `level ${n}`], ["{n}판", n => pl(n, "match").replace("matchs", "matches")], ["지금까지의 기록(레벨 {n} · {n}판)은", (l, n) => `Your record so far (level ${l}, ${n} played) is`], ["를 넣어 주세요. 이 기기의 기록(레벨 {n})과 합쳐서 높은 쪽이 남아요.", l => ` from your dog tag. It is merged with the record on this device (level ${l}) and the higher one stays.`], ["를 넣어 주세요. 지금 별명 {s} 대신 그 기록으로 바뀌어요.", s => ` from your dog tag. It replaces the current record, ${s}.`], ["이 기기의 기록(레벨 {n})과 합쳐서 높은 쪽이 남아요.", l => `It is merged with the record on this device (level ${l}) and the higher one stays.`], ["지금 별명 {s} 대신 그 기록으로 바뀌어요.", s => `It replaces the current record, ${s}.`],
    ["인식표: 별명 {s}, 복구 코드 {s}", (a, c) => `Dog tag: nickname ${a}, recovery code ${c}`], ["{s} 그래도 불러올까요?", s => `${s} Load it anyway?`], ["지운 프로필이에요: {s} (레벨 {n}). 되살릴까요?", (s, n) => `Deleted profile: ${s} (level ${n}). Restore it?`], ["지운 프로필이에요: {s}. 되살릴까요?", s => `Deleted profile: ${s}. Restore it?`], ["{s}에 지운 프로필이에요. 30일 안에는 되살릴 수 있어요.", d => `This profile was deleted on ${d}. You can restore it within 30 days.`],
    ["에잇섬 {s} 복구 코드: {s}", (a, b) => `EIGHTSOME ${a}, recovery code: ${b}`],
    // 사격장(12/26). '{n}발' 은 몇 발이면 쓰러지는지 칸이라 숫자만
    ["{n}발", n => `${n}`], ["{n}번", n => `${n}`], ["{n}발 중 {n}발 맞힘 · {n}%", (a, b, c) => `${b} of ${a} hit · ${c}%`], ["최고 기록 {n}점", n => `Best ${n}`], ["지난 최고 {n}점", n => `Previous best ${n}`], ["쇠판 {n}cm", n => `Plate ${n} cm`], ["{s} · {n}m", (x, n) => `${x} · ${n}m`], ["들고 있는 총 · {s}", x => `Holding · ${x}`], ["들기 · {s}", x => `Take · ${x}`],
    // 줍기 알림: "+ 돌격소총 파도" · "+ 붕대 +1" · "+ 가벼운 탄 +20" · "+ 방어 조끼 50"
    ["+ {s}", x => `+ ${x}`], ["방어 조끼 {n}", n => `Armor vest ${n}`], ["{s} +{n}", (x, n) => `${x} +${n}`],
  ];
  const CV = {   // 자랑 카드·인식표
    "오늘의 섬": "EIGHTSOME · Daily island", "점": "pts", "여덟 명 중": "of eight", "오늘 순위": "today", "처치": "kills", "첫 물때": "First Tide", "섬사람": "Islander", "같은 섬에서 내 기록 깨 봐": "Beat my score today",
    "5raksil.com/games/eightsome": "5raksil.com/en/eightsome", "에잇섬 병사 인식표": "EIGHTSOME DOG TAG", "복구 코드": "RECOVERY CODE", "5raksil.com/profile 에 넣으면 기록이 돌아와요": "Enter it in the game to get your record back", "이 코드가 열쇠예요. 다른 사람에게 보여 주지 마세요.": "This code is your key. Do not show it to anyone.",
  };

  // 영어일 때만 쓰는 모양(로고 폭, 말 단추, 글이 길어진 칸)
  const CSS = `#start .logo svg { width: clamp(230px, 24vw, 430px); }
@media (max-height: 500px) { #start .logo svg { width: 190px; } #mode-seg button, #mode-seg button.on { font-size: 14px !important; padding-right: 11px !important; } }
@media (max-height: 330px) { #start .logo svg { width: 150px; } #net-btns button { padding: 0 8px !important; font-size: 14px !important; } }
#s-lang { align-self: center; min-height: 44px; padding: 0; border: 0; background: none; color: rgba(238, 240, 234, .7); font: inherit; font-size: 14.5px; font-weight: 500; cursor: pointer; } #s-lang:hover { color: #fff; }
body.mob #equip .eqg .tp { padding: 6px 7px; gap: 4px; } body.mob #equip .eqg .tp em { font-size: 12.5px; letter-spacing: -.01em; } body.mob #feed { max-width: max(30vw, 232px); } body.mob #feed .w { margin: 0 4px; }
body.mob:not(.duelm) #banner { left: calc((100vw - 180px) / 2); max-width: calc(100vw - 300px); }
body.mob #coach { left: calc((100vw - 180px) / 2); max-width: calc(100vw - 300px); white-space: normal; text-align: center; }
@media (max-width: 1100px) { body:not(.mob) #coach { left: calc((100vw - 232px) / 2); max-width: calc(100vw - 270px); font-size: 13px; padding: 6px 12px; white-space: normal; text-align: center; } }
#opt-row #map-btn, #opt-row #dmap-btn { flex-grow: 1.35; } #mode-box.team #opt-row .opt b { font-size: 14.5px; letter-spacing: -.01em; }
body.mob #mode-box.team #opt-row .opt { padding: 3px 4px 3px 6px; column-gap: 2px; } body.mob #mode-box.team #opt-row .opt b { font-size: 12px; letter-spacing: -.02em; } body.mob #mode-box.team #opt-row .opt small { font-size: 11px; }
#rg th:nth-child(2) { font-size: 0 !important; } #rg th:nth-child(2)::after { content: "Head"; font-size: 12px; } #rg-done .s small { display: none; } body.mob.rangem:not(.duelm) #banner { left: 50%; top: 58px; }
#rg-done .d span:nth-child(2) { font-size: 0; } #rg-done .d span:nth-child(2)::before { content: "Head "; font-size: 14px; }`;

  const KO = /[\u3131-\u318e\uac00-\ud7a3]/;
  const PR = P.map(([t, f]) => [new RegExp("^" + t.replace(/[.*+?^$()|\\/]/g, "\\$&").replace(/\{n\}/g, "([-\\d.,:]+)").replace(/\{s\}/g, "(.+?)") + "$"), f, (t.match(/[가-힣]/g) || []).length]);
  const cache = new Map(), miss = new Set();
  const nick = s => { const m = /^(\S+) (\S+?)( ?\d+)?$/.exec(s); return m && ADJ[m[1]] && ANI[m[2]] ? `${ADJ[m[1]]} ${ANI[m[2]]}${m[3] || ""}` : null; };
  // 똑같은 글이나 틀에 꼭 맞으면 영어, 아니면 null. 틀은 맞는데 속에 모르는 말(별명 등)이 남으면 part 에 담아 둠
  let part = null;
  function whole(s, depth) {
    if (!KO.test(s)) return s;
    let v = D[s]; if (v != null) return v; v = PL[s]; if (v != null) return v; v = nick(s); if (v) return v;
    { const q = s.lastIndexOf(" "), w = [s.slice(0, q), s.slice(q + 1)]; if (q > 0 && D[w[0]] && D[w[1]] && /^(권총|기관단총|돌격소총|카빈|산탄총|두발 산탄총|배 젓는 노|리볼버|전투소총|저격총|지정사수소총|경기관총|기관권총|활|투척)$/.test(w[0])) return D[w[0]] + " " + D[w[1]]; }   // 줍기 알림의 "종류 이름"
    let keep = null;
    if (depth < 4) for (const [re, f] of PR) {
      const m = re.exec(s); if (!m || m.slice(1).some(x => /^·|·$/.test(x))) continue;   // "검은여 · 수류탄"을 조작 안내 "{키} 수류탄"으로 읽어 "·:"가 나오던 것
      const a = m.slice(1).map(x => core(x, depth + 1) ?? x);
      if (!a.some(x => KO.test(x))) return f(...a);
      if (keep == null && a.every(x => !KO.test(x) || x.length <= 12)) keep = f(...a);
    }
    part = keep; return null;
  }
  // 글 하나(앞뒤 빈칸 없음)를 영어로. " · " 로 이은 글은 붙어 있는 조각을 길게 → 짧게 맞춰 봄. 모르면 null
  function core(s, depth) {
    let v = whole(s, depth); if (v != null) return v; const p0 = part;
    const g = (" " + s + " ").split(" · ").map(x => x.trim());
    if (g.length > 1) {
      const out = []; let hit = 0;
      for (let i = 0; i < g.length;) {
        let r = null, j = Math.min(g.length, i + 4);
        for (; j > i; j--) { if (j - i === g.length) continue; r = whole(g.slice(i, j).join(" · "), depth); if (r == null && j - i === 1) r = part; if (r != null) break; }
        if (r == null) { if (g[i].length > 12) return p0; r = g[i]; j = i + 1; miss.add(g[i]); } else if (g[i]) hit++;   // 짧은 모르는 말 = 별명
        out.push(r); i = j;
      }
      if (hit) return out.join(" · ").trim();
    }
    if (s.includes(", ")) { const b = s.split(", ").map(x => core(x, depth + 1) ?? (x.length <= 12 ? x : null)); if (b.every(x => x != null)) return b.join(", "); }
    return p0;
  }
  function T(s, ctx) {   // 화면 글자 하나. ctx = "b" 문장 속 굵은 글자 · "w" 처치 알림의 총 · "nm" 꾸미기 칸 이름(갈래 이름이 위에 있어 uniform/helmet 은 뺌)
    if (!s || !KO.test(s)) return s;
    const k = ctx ? s + "|" + ctx : s; let r = cache.get(k); if (r !== undefined) return r;
    const flat = s.replace(/\s+/g, " "), mid = flat.trim(), a = flat.startsWith(" ") ? " " : "", b = flat.endsWith(" ") ? " " : "";
    let v = D["=" + s]; if (v != null) { cache.set(k, v); return v; }
    if (ctx) v = D[mid + "|" + ctx]; if (v == null) v = core(mid, 0);
    if (v && ctx === "nm") v = v.replace(/ (uniform|helmet)$/, "");
    if (v == null) { miss.add(mid); r = s; } else r = v[0] === "\b" ? v.slice(1) + b : a + v + b;
    if (cache.size > 4000) cache.clear();
    cache.set(k, r); return r;
  }
  function TC(s) {   // 지도 말고 다른 그림판: 자랑 카드·인식표 글만. 간판은 그대로
    const v = CV[s]; if (v != null) return v; if (!KO.test(s)) return s;
    let m; if ((m = /^([\d,]+)위$/.exec(s))) return ord(m[1]); if ((m = /^(\d+)명$/.exec(s))) return m[1];
    if ((m = /^레벨 (\d+) · (\S+) · ([\d.]+)$/.exec(s))) return `Level ${m[1]} · ${D[m[2]] || m[2]} · ${m[3]}`;
    return nick(s) || s;
  }
  const api = { T, TC, D, P, PL, CV, ADJ, ANI, miss, stats: { n: 0, ms: 0 } };
  if (typeof document === "undefined") { module.exports = api; return; }   // 시험(node)
  window.__isleEn = api;

  // ───────── 화면 글자 ─────────
  const ATTR = ["title", "aria-label", "placeholder", "alt"], back = new Map();   // back: 영어 → 마지막 한국어(게임 코드가 단추 글을 도로 읽어 견주는 곳용)
  const skip = p => p && (p.nodeName === "SCRIPT" || p.nodeName === "STYLE" || p.nodeName === "TEXTAREA" || p.lang === "ko");
  function node(t) {
    const s = t.data; if (!KO.test(s)) return; const p = t.parentNode; if (skip(p)) return;
    const v = T(s, !p ? "" : p.nodeName === "B" ? (p.parentNode && p.parentNode.nodeName === "P" ? "b" : "") : p.className === "w" || p.className === "nm" ? p.className : "");
    if (v !== s) { if (p && p.id) back.set(v, s); t.data = v; }
  }
  function attrs(e) { for (const a of ATTR) { const s = e.getAttribute(a); if (s && KO.test(s)) { const v = T(s); if (v !== s) e.setAttribute(a, v); } } }
  function tree(n) {
    if (n.nodeType === 3) { node(n); return; }
    if (n.nodeType !== 1 || skip(n)) return;
    attrs(n); if (!n.firstChild) return;
    const w = document.createTreeWalker(n, 5);   // 요소 + 글자
    for (let c; (c = w.nextNode());) if (c.nodeType === 3) node(c); else attrs(c);
  }
  const obs = new MutationObserver(list => {
    const t0 = performance.now();
    for (const r of list) {
      if (r.type === "characterData") node(r.target);
      else if (r.type === "attributes") { const s = r.target.getAttribute(r.attributeName); if (s && KO.test(s)) { const v = T(s); if (v !== s) r.target.setAttribute(r.attributeName, v); } }
      else for (const n of r.addedNodes) tree(n);
    }
    api.stats.n += list.length; api.stats.ms += performance.now() - t0;
  });
  document.documentElement.lang = "en";
  { const c = document.createElement("style"); c.textContent = CSS; document.head.appendChild(c); }
  tree(document.documentElement);
  obs.observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });

  // 게임 코드가 '지금 단추 글'을 한국어와 견주는 단추 셋: 읽을 때는 한국어로 돌려줌(안 그러면 매 장면 다시 씀)
  const tc = Object.getOwnPropertyDescriptor(Node.prototype, "textContent");
  const koRead = id => { const e = document.getElementById(id); if (e) Object.defineProperty(e, "textContent", { configurable: true, get() { const v = tc.get.call(this); return back.has(v) ? back.get(v) : v; }, set(v) { tc.set.call(this, v); } }); };
  document.addEventListener("DOMContentLoaded", () => { ["tb-use", "btn-start", "btn-again"].forEach(koRead); foot(); });

  // ───────── 그림판 글자: 지도는 화면 글자처럼, 나머지는 카드·인식표 글만 ─────────
  const C2 = CanvasRenderingContext2D.prototype;
  for (const k of ["fillText", "strokeText", "measureText"]) { const f = C2[k]; C2[k] = function (s, ...a) { return f.call(this, typeof s === "string" ? (this.canvas && this.canvas.id === "minimap" ? T(s) : TC(s)) : s, ...a); }; }

  // ───────── 보내는 글: 공유 창·복사. 링크는 영어 페이지로 ─────────
  const link = u => typeof u === "string" ? u.replace(/\/games\/eightsome(?=[?#]|$)/, "/en/eightsome") : u, lines = s => typeof s === "string" ? s.split("\n").map(x => T(link(x))).join("\n") : s;
  try { if (navigator.share) { const f = navigator.share.bind(navigator); navigator.share = o => f(o ? { ...o, ...(o.title ? { title: T(o.title) } : {}), ...(o.text ? { text: lines(o.text) } : {}), ...(o.url ? { url: link(o.url) } : {}) } : o); } } catch (e) {}
  try { const c = navigator.clipboard; if (c && c.writeText) { const f = c.writeText.bind(c); c.writeText = s => f(lines(s)); } } catch (e) {}

  document.addEventListener("click", e => { if (e.target.closest && e.target.closest('#keep [data-a="site"]')) { e.stopImmediatePropagation(); top.location.href = "/en/eightsome"; } }, true);   // '에잇섬 페이지로 가기'는 영어 페이지로

  // ───────── 첫 화면 로고: 한글 획 대신 같은 모난 획의 EIGHTSOME ─────────
  const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520.2 72" fill="none" stroke="currentColor" stroke-width="13.5" stroke-miterlimit="6" aria-hidden="true"><path transform="translate(0,0)" d="M43,6.75H6.75V65.25H43M6.75,36H37"/><path transform="translate(62,0)" d="M6.75,0V72"/><path transform="translate(88.5,0)" d="M43,20L31.5,6.75H18.5L6.75,18.5V53.5L18.5,65.25H31.5L43,53.5V39H27"/><path transform="translate(151.5,0)" d="M6.75,0V72M44,0V72M6.75,36H44"/><path transform="translate(215.2,0)" d="M0,6.75H48M24,6.75V72"/><path transform="translate(276.2,0)" d="M42,20L31,6.75H18L6.75,17V26L18,36H31.5L42.5,46.5V55L31.5,65.25H18L6,52"/><path transform="translate(338.2,0)" d="M18.5,6.75H34.5L46.25,18.5V53.5L34.5,65.25H18.5L6.75,53.5V18.5Z"/><path transform="translate(404.2,0)" d="M6.75,72V10L30,42L53.25,10V72"/><path transform="translate(477.2,0)" d="M43,6.75H6.75V65.25H43M6.75,36H37"/></svg>';

  // ───────── 첫 화면 아래 '한국어' 단추(말이 잘못 골라졌을 때 바로 되돌리게) ─────────
  function foot() { const g = document.querySelector("#start .logo"); if (g) { g.innerHTML = MARK; g.setAttribute("role", "img"); g.setAttribute("aria-label", "EIGHTSOME"); }
    const f = document.getElementById("s-foot"); if (!f) return; const b = document.createElement("button"); b.id = "s-lang"; b.type = "button"; b.lang = "ko"; b.dataset.lang = "ko"; b.textContent = "한국어"; f.appendChild(b); }
})();
