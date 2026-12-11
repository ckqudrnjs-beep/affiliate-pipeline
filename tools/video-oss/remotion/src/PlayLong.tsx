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
  kind: 'tease' | 'title' | 'talk' | 'round' | 'outro';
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
  const big = !seg || seg.kind === 'talk' || seg.kind === 'title' || seg.kind === 'outro';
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
          {(s.kind === 'title' || s.kind === 'outro' || s.kind === 'talk') && s.title && (
            <AbsoluteFill style={{alignItems: 'center', paddingTop: 110}}>
              <Kinetic text={s.title} at={4} size={120} outAt={s.dur - 10} />
              {s.sub && (
                <div style={{marginTop: 22}}>
                  <Kinetic text={s.sub} at={14} size={52} color="#80e6ff" weight={600} outAt={s.dur - 10} />
                </div>
              )}
            </AbsoluteFill>
          )}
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
export type ThumbProps = {video: string; frame: number; text: string; sub: string};
export const Thumb: React.FC<ThumbProps> = ({video, frame, text, sub}) => (
  <AbsoluteFill style={{background: 'radial-gradient(ellipse at 70% 30%, #4a2a8a, #120a2a 70%)'}}>
    <div style={{position: 'absolute', left: 90, top: 40, width: 562, height: 1000, borderRadius: 30, overflow: 'hidden', transform: 'rotate(-4deg)', boxShadow: '0 0 0 6px #fff, 0 30px 80px rgba(0,0,0,.6)'}}>
      <OffthreadVideo src={staticFile(video)} trimBefore={frame} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    </div>
    <div style={{position: 'absolute', left: 1180, top: 330}}>
      <Avatar open={0.9} round={0.8} mood="shock" moodAge={4} size={700} />
    </div>
    <div style={{position: 'absolute', left: 700, top: 70, fontFamily: 'Pretendard', fontWeight: 800, fontSize: 190, lineHeight: 1, color: '#ffd640', letterSpacing: '-0.04em', textShadow: '0 10px 0 #2a0f45, 0 0 40px rgba(0,0,0,.6)', WebkitTextStroke: '6px #2a0f45'}}>{text}</div>
    <div style={{position: 'absolute', left: 710, top: 290, fontFamily: 'Pretendard', fontWeight: 800, fontSize: 72, color: '#fff', textShadow: '0 6px 0 #2a0f45'}}>{sub}</div>
  </AbsoluteFill>
);
