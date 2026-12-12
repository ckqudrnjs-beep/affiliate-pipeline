// 5락실 롱폼 '후드가 직접 한다' (2026-12-11 BK: 캐릭터와 목소리로 오락실 게임을 플레이하는 롱폼).
// 실제 봇 녹화 위에 플레이어 캐릭터(Avatar)가 말하고 반응한다. 입모양은 음성 파형, 표정은 대본의 mood.
// 글자: bang-motion(글자마다 올라오는 제목), 자막: herk-edit-kit(같은 상자, 바로 교체), 카메라: shotcraft punch-in.
import {loadFont} from '@remotion/fonts';
import React from 'react';
import {AbsoluteFill, Easing, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Avatar, Mood} from './Avatar';

loadFont({family: 'Pretendard', url: staticFile('fonts/Pretendard-SemiBold.woff2'), weight: '600'});
loadFont({family: 'Pretendard', url: staticFile('fonts/Pretendard-ExtraBold.woff2'), weight: '800'});
loadFont({family: 'Gowun Batang', url: staticFile('fonts/GowunBatang-Bold.ttf'), weight: '700'});

export type Seg = {
  kind: 'tease' | 'title' | 'talk' | 'round' | 'outro' | 'subscribe';
  cta?: boolean; // 구독 부탁 장면: 구독 버튼이 눌리는 그림이 붙는다 (BK 12/11)
  from: number; // 프레임
  dur: number; // 프레임
  video?: string;
  videoFrom?: number; // 녹화 안 시작 프레임
  wide?: boolean; // 16:9 게임
  title?: string;
  sub?: string;
  stats?: {t: number; text: string}[]; // 구간 안 초 → 진행 표시
  punches?: number[]; // 구간 안 초
};
export type Line = {t: number; end: number; text: string; soft?: boolean};
export type PlayProps = {
  durationInFrames: number;
  segs: Seg[];
  lines: Line[];
  mouth: number[];
  round: number[];
  moods: {t: number; mood: Mood}[];
};

export const defaultPlayProps: PlayProps = {durationInFrames: 300, segs: [], lines: [], mouth: [], round: [], moods: []};

const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Backdrop: React.FC = () => {
  const f = useCurrentFrame();
  const shift = (f * 0.6) % 80;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 70% 20%, #3b2470 0%, #1a1036 45%, #0c0820 100%)'}}>
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,90,190,.07) 2px, transparent 2px), linear-gradient(90deg, rgba(80,230,255,.06) 2px, transparent 2px)',
          backgroundSize: '80px 80px',
          backgroundPosition: `0 ${shift}px`,
          maskImage: 'linear-gradient(180deg, transparent 0%, #000 55%)',
        }}
      />
    </AbsoluteFill>
  );
};

// bang-motion 식 제목: 글자마다 아래에서 올라오며 선명해짐
const Kinetic: React.FC<{text: string; at: number; size: number; color?: string; weight?: number; outAt?: number}> = ({
  text,
  at,
  size,
  color = '#fff',
  weight = 800,
  outAt,
}) => {
  const f = useCurrentFrame();
  const chars = Array.from(text);
  const blur = interpolate(f, [at, at + 22], [10, 0], {...clamp, easing: OUT});
  const o = outAt === undefined ? 0 : interpolate(f, [outAt, outAt + 10], [0, 1], clamp);
  return (
    <div
      style={{
        fontFamily: 'Pretendard',
        fontWeight: weight,
        fontSize: size,
        color,
        letterSpacing: '-0.02em',
        lineHeight: 1.1,
        whiteSpace: 'nowrap',
        filter: `blur(${blur + o * 12}px)`,
        opacity: 1 - o,
        textShadow: '0 6px 30px rgba(0,0,0,.5)',
      }}
    >
      {chars.map((c, i) => {
        const p = interpolate(f, [at + i * 1, at + i * 1 + 22], [0, 1], {...clamp, easing: OUT});
        return (
          <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', opacity: p, transform: `translateY(${(1 - p) * 60}%) scaleY(${1 + (1 - p) * 0.45})`, transformOrigin: '50% 100%'}}>
            {c}
          </span>
        );
      })}
    </div>
  );
};

const GameBox: React.FC<{seg: Seg; full?: boolean}> = ({seg, full}) => {
  const f = useCurrentFrame(); // Sequence 안: 0부터
  const {fps} = useVideoConfig();
  const t = f / fps;
  let scale = 1 + 0.03 * (f / Math.max(1, seg.dur));
  for (const p of seg.punches ?? []) {
    const dt = t - p;
    if (dt >= 0 && dt < 0.6) scale += 0.06 * Math.exp(-dt * 9) * Math.min(1, dt * 30);
  }
  const vid = <OffthreadVideo src={staticFile(seg.video!)} trimBefore={seg.videoFrom ?? 0} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
  if (full) {
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{filter: 'blur(28px) brightness(.55)', transform: 'scale(1.15)'}}>{vid}</AbsoluteFill>
      </AbsoluteFill>
    );
  }
  const box = seg.wide ? {left: 60, top: 70, width: 1280, height: 720} : {left: 150, top: 40, width: 562, height: 1000};
  return (
    <div
      style={{
        position: 'absolute',
        ...box,
        borderRadius: 28,
        overflow: 'hidden',
        boxShadow: '0 0 0 4px rgba(255,255,255,.12), 0 0 60px rgba(255,90,190,.25), 0 30px 80px rgba(0,0,0,.5)',
      }}
    >
      <div style={{width: '100%', height: '100%', transform: `scale(${scale})`, transformOrigin: '50% 45%'}}>{vid}</div>
    </div>
  );
};

const StatChip: React.FC<{seg: Seg}> = ({seg}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const cur = [...(seg.stats ?? [])].reverse().find((s) => t >= s.t);
  if (!cur) return null;
  const pos = seg.wide ? {left: 60, top: 820} : {left: 800, top: 230};
  return (
    <div style={{position: 'absolute', ...pos, display: 'flex', gap: 14, alignItems: 'center'}}>
      <div style={{width: 18, height: 18, borderRadius: 9, background: '#ff4d6d', boxShadow: '0 0 16px #ff4d6d', opacity: Math.floor(f / 15) % 2 ? 0.4 : 1}} />
      <div style={{fontFamily: 'Pretendard', fontWeight: 800, fontSize: 54, color: '#ffd640', letterSpacing: '-0.02em'}}>{cur.text}</div>
    </div>
  );
};

const RoundHead: React.FC<{seg: Seg}> = ({seg}) => {
  const pos = seg.wide ? {left: 1380, top: 90} : {left: 800, top: 80};
  return (
    <div style={{position: 'absolute', ...pos}}>
      <Kinetic text={seg.sub ?? ''} at={0} size={40} color="#80e6ff" weight={600} />
      <div style={{height: 8}} />
      <Kinetic text={seg.title ?? ''} at={6} size={seg.wide ? 60 : 78} />
    </div>
  );
};

const Captions: React.FC<{lines: Line[]; wide: boolean; talk: boolean; segStart: number}> = ({lines, wide, talk, segStart}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  // 앞 장면에서 시작한 줄은 새 장면으로 넘어오면 자막을 끈다(장면과 자막이 어긋나지 않게)
  const cur = lines.find((l) => t >= l.t - 2 / fps && t < l.end + 0.15 && l.t >= segStart - 0.1);
  if (!cur) return null;
  const pos = talk ? {left: 160, right: 160, top: 400} : wide ? {left: 60, width: 1280, top: 900} : {left: 800, width: 1040, top: 330};
  return (
    <div style={{position: 'absolute', ...pos, display: 'flex', justifyContent: talk || wide ? 'center' : 'flex-start'}}>
      <div
        style={{
          maxWidth: '100%',
          padding: '16px 30px 20px',
          borderRadius: 20,
          background: 'rgba(12,10,24,.84)',
          border: '2.5px solid rgba(255,255,255,.36)',
          color: '#fff',
          fontFamily: cur.soft ? 'Gowun Batang' : 'Pretendard',
          fontWeight: cur.soft ? 700 : 800,
          fontSize: 50,
          lineHeight: 1.25,
          textAlign: 'center',
          letterSpacing: cur.soft ? 0 : '-0.02em',
          wordBreak: 'keep-all',
        }}
      >
        {cur.text}
      </div>
    </div>
  );
};

// 구독 부탁 (BK 12/11: 롱폼은 구독 부탁을 강하게). 빨간 구독 버튼이 튀어나오고, 손가락이 눌러
// '구독중' + 알림 종이 흔들린다. 유튜브 로고·상표는 쓰지 않는다.
const SubscribeCard: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = interpolate(f, [0.5 * fps, 0.5 * fps + 12], [0, 1], {...clamp, easing: OUT});
  const out = interpolate(f, [dur - 10, dur], [1, 0], clamp);
  const press = 1.9 * fps;
  const done = f >= press;
  const squash = interpolate(f, [press - 4, press, press + 6], [1, 0.9, 1], clamp);
  const pulse = done ? 1 : 1 + 0.05 * Math.sin(((f - 0.5 * fps) / fps) * Math.PI * 3);
  const hand = interpolate(f, [1.0 * fps, press], [0, 1], {...clamp, easing: OUT});
  const handOut = interpolate(f, [press + 8, press + 20], [0, 1], clamp);
  const ring = done ? Math.sin((f - press) * 0.9) * 22 * Math.exp(-(f - press) / 18) : 0;
  const burst = interpolate(f, [press, press + 16], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 1290, top: 560, width: 560, height: 300, opacity: out}}>
      <div
        style={{
          position: 'absolute', left: 0, top: 60, display: 'flex', alignItems: 'center', gap: 22,
          transform: `scale(${pop * squash * pulse})`, transformOrigin: '50% 50%',
        }}
      >
        <div
          style={{
            padding: '22px 54px 26px', borderRadius: 999, fontFamily: 'Pretendard', fontWeight: 800, fontSize: 64,
            color: done ? '#d9d4e8' : '#fff', background: done ? '#3a3350' : '#ff2d55',
            boxShadow: done ? 'none' : '0 0 0 6px rgba(255,45,85,.25), 0 16px 40px rgba(255,45,85,.45)',
          }}
        >
          {done ? '구독중' : '구독'}
        </div>
        <svg width={78} height={84} viewBox="0 0 24 26" style={{transform: `rotate(${ring}deg)`, transformOrigin: '50% 8%', opacity: done ? 1 : 0.4}}>
          <path d="M12 2c-.8 0-1.4.6-1.4 1.4v.7C7.6 4.8 5.6 7.4 5.6 10.5v5.2L3.4 18.4v1.2h17.2v-1.2l-2.2-2.7v-5.2c0-3.1-2-5.7-5-6.4v-.7C13.4 2.6 12.8 2 12 2z" fill="#ffd84a" />
          <circle cx={12} cy={22.4} r={2.4} fill="#ffd84a" />
        </svg>
      </div>
      {/* 눌렀을 때 퍼지는 빛 */}
      {done && (
        <div
          style={{
            position: 'absolute', left: 150 - 160 * burst, top: 110 - 160 * burst, width: 320 * burst, height: 320 * burst,
            borderRadius: '50%', border: '6px solid #ffd84a', opacity: 1 - burst,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute', width: 80, height: 96,
          left: interpolate(hand, [0, 1], [420, 170]) + handOut * 60,
          top: interpolate(hand, [0, 1], [300, 130]) + (f >= press - 3 && f < press + 4 ? 10 : 0) + handOut * 60,
          opacity: hand * (1 - handOut),
        }}
      >
        <svg width={80} height={96} viewBox="0 0 20 24" style={{filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.5))'}}>
          <path d="M3 1.5v17.5l4.6-4.3 3 7.3 3.3-1.4-3-7.2h6.3z" fill="#fff" stroke="#111" strokeWidth={1.3} strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
};

const Player: React.FC<{p: PlayProps; seg: Seg | undefined}> = ({p, seg}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  let mood: Mood = 'idle';
  let since = 0;
  for (const m of p.moods) if (t >= m.t) {
    mood = m.mood;
    since = m.t;
  }
  const open = p.mouth[f] ?? 0;
  const round = p.round[f] ?? 0.5;
  const big = !seg || seg.kind === 'talk' || seg.kind === 'title' || seg.kind === 'outro' || seg.kind === 'subscribe';
  const wide = seg?.wide;
  const size = big ? 560 : wide ? 430 : 540;
  const pos = big ? {left: 1920 / 2 - size / 2, top: 1080 - size * 1.12 + 40} : wide ? {left: 1420, top: 1080 - size * 1.12 + 30} : {left: 1260, top: 1080 - size * 1.12 + 30};
  return (
    <div style={{position: 'absolute', ...pos, filter: 'drop-shadow(0 20px 40px rgba(0,0,0,.5))'}}>
      <Avatar open={open} round={round} mood={mood} moodAge={f - since * fps} size={size} />
      {!big && (
        <div style={{position: 'absolute', left: size * 0.5 - 70, top: size * 1.12 - 120, width: 140, textAlign: 'center', padding: '6px 0 8px', borderRadius: 14, background: '#ff5abe', color: '#fff', fontFamily: 'Pretendard', fontWeight: 800, fontSize: 34}}>
          후드
        </div>
      )}
    </div>
  );
};

export const PlayLong: React.FC<PlayProps> = (p) => {
  const f = useCurrentFrame();
  const seg = p.segs.find((s) => f >= s.from && f < s.from + s.dur);
  return (
    <AbsoluteFill style={{background: '#0c0820'}}>
      <Backdrop />
      {p.segs.map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={s.dur} layout="none">
          {s.video && (s.kind === 'round' || s.kind === 'tease' ? <GameBox seg={s} /> : <GameBox seg={s} full />)}
          {(s.kind === 'round' || s.kind === 'tease') && <RoundHead seg={s} />}
          {s.kind === 'round' && <StatChip seg={s} />}
          {(s.kind === 'title' || s.kind === 'outro' || s.kind === 'talk' || s.kind === 'subscribe') && s.title && (
            <AbsoluteFill style={{alignItems: 'center', paddingTop: 110}}>
              <Kinetic text={s.title} at={4} size={120} outAt={s.dur - 10} />
              {s.sub && (
                <div style={{marginTop: 22}}>
                  <Kinetic text={s.sub} at={14} size={52} color="#80e6ff" weight={600} outAt={s.dur - 10} />
                </div>
              )}
            </AbsoluteFill>
          )}
          {(s.cta || s.kind === 'subscribe') && <SubscribeCard dur={s.dur} />}
          {/* 장면 사이 짧은 페이드(검정) */}
          <AbsoluteFill style={{background: '#000', opacity: interpolate(f - s.from, [0, 6, s.dur - 6, s.dur], [1, 0, 0, 1], clamp) * (i === 0 ? 0 : 1)}} />
        </Sequence>
      ))}
      <Player p={p} seg={seg} />
      <Captions lines={p.lines} wide={!!seg?.wide} talk={!seg || (seg.kind !== 'round' && seg.kind !== 'tease')} segStart={(seg?.from ?? 0) / 30} />
    </AbsoluteFill>
  );
};

// 썸네일 한 장: 게임 장면 + 놀란 후드 + 큰 글자(4~6자, 홍보 문구 없음: BK 12/11)
export type ThumbProps = {video: string; frame: number; text: string; sub: string; badge?: string; size?: number};
export const Thumb: React.FC<ThumbProps> = ({video, frame, text, sub, badge, size = 190}) => (
  <AbsoluteFill style={{background: 'radial-gradient(ellipse at 70% 30%, #4a2a8a, #120a2a 70%)'}}>
    <div style={{position: 'absolute', left: 90, top: 40, width: 562, height: 1000, borderRadius: 30, overflow: 'hidden', transform: 'rotate(-4deg)', boxShadow: '0 0 0 6px #fff, 0 30px 80px rgba(0,0,0,.6)'}}>
      <OffthreadVideo src={staticFile(video)} trimBefore={frame} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    </div>
    <div style={{position: 'absolute', left: 1180, top: 330}}>
      <Avatar open={0.9} round={0.8} mood="shock" moodAge={4} size={700} />
    </div>
    {/* 글자 줄바꿈은 \n, 두 줄이면 아래 줄을 흰색으로 */}
    <div style={{position: 'absolute', left: 690, top: 50, fontFamily: 'Pretendard', fontWeight: 800, fontSize: size, lineHeight: 1.02, letterSpacing: '-0.04em', textShadow: '0 10px 0 #2a0f45, 0 0 40px rgba(0,0,0,.6)', WebkitTextStroke: '6px #2a0f45'}}>
      {text.split('\n').map((l, i) => <div key={i} style={{color: i === 0 ? '#ffd640' : '#ffffff'}}>{l}</div>)}
    </div>
    <div style={{position: 'absolute', left: 700, top: 70 + size * 1.02 * text.split('\n').length + 20, fontFamily: 'Pretendard', fontWeight: 800, fontSize: 68, color: '#80e6ff', textShadow: '0 6px 0 #2a0f45'}}>{sub}</div>
    {badge && (
      <div style={{position: 'absolute', left: 30, top: 820, padding: '14px 34px 18px', borderRadius: 18, background: '#ff2d55', color: '#fff', fontFamily: 'Pretendard', fontWeight: 800, fontSize: 64, transform: 'rotate(-6deg)', boxShadow: '0 12px 30px rgba(0,0,0,.5)'}}>{badge}</div>
    )}
  </AbsoluteFill>
);
