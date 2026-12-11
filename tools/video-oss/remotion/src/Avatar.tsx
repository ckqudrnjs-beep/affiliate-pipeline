// 플레이어 캐릭터 '후드' (2D 벡터, 우리 그림. 5락실 롱폼 인물이 회색 후드라 같은 차림으로 맞춤).
// 입모양: 음성 파형에서 프레임마다 뽑은 open(0~1)·round(0~1)로 그린다(raksil_play.py mouth_track).
// 표정: idle | focus | happy | shock | sad. 눈 깜빡임·숨쉬기·몸 흔들림은 프레임에서 계산(CSS 애니 없음).
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';

export type Mood = 'idle' | 'focus' | 'happy' | 'shock' | 'sad';

const SKIN = '#ffd9bf';
const SKIN_SH = '#f2bc9c';
const HOOD = '#8a8fa3';
const HOOD_DK = '#5d6175';
const HOOD_LT = '#b4b8c9';
const HAIR = '#2b2433';
const INK = '#231c2c';
const ACC = '#ff5abe';

export const Avatar: React.FC<{open: number; round: number; mood: Mood; moodAge: number; size: number}> = ({
  open,
  round,
  mood,
  moodAge,
  size,
}) => {
  const f = useCurrentFrame();
  // 깜빡임: 2.7~4초 간격(결정적), 4프레임
  const period = 97;
  const ph = (f + 31) % period;
  const blink = ph < 4 ? [1, 0.25, 0.1, 0.6][ph] : 1;
  const breathe = Math.sin(f / 22) * 3;
  const talkBob = open * 4;
  // 기분 바뀐 직후 0.3초 동안 튀는 반응
  const pop = interpolate(moodAge, [0, 4, 12], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lean = mood === 'focus' ? -4 : mood === 'shock' ? 3 : mood === 'sad' ? 2 : 0;
  const jump = mood === 'happy' || mood === 'shock' ? pop * 18 : 0;

  const eyeOpen = mood === 'shock' ? 1.25 : mood === 'happy' ? 0.35 : mood === 'focus' ? 0.75 : mood === 'sad' ? 0.7 : 1;
  const ey = Math.max(0.08, eyeOpen * blink);
  // 눈썹 각도·높이
  const brow = {
    idle: {dy: 0, rot: 0},
    focus: {dy: 6, rot: 10},
    happy: {dy: -6, rot: -4},
    shock: {dy: -16, rot: -6},
    sad: {dy: 0, rot: -16},
  }[mood];

  // 입: 기분 기본 모양 + 말할 때 열림
  const mw = 46 + (1 - round) * 22 + (mood === 'happy' ? 12 : 0);
  const mh = 6 + open * 44 + (mood === 'shock' ? 18 : 0);
  const smile = mood === 'happy' ? 10 : mood === 'sad' ? -8 : mood === 'focus' ? -2 : 3;

  return (
    <svg width={size} height={size * 1.12} viewBox="0 0 500 560" style={{overflow: 'visible'}}>
      <g transform={`translate(0 ${-jump + breathe * 0.4}) rotate(${lean} 250 520)`}>
        {/* 몸·후드 */}
        <path d="M70 560 C80 430 150 380 250 380 C350 380 420 430 430 560 Z" fill={HOOD} />
        <path d="M195 392 L250 470 L305 392" fill="none" stroke={HOOD_DK} strokeWidth={10} strokeLinecap="round" />
        <line x1={222} y1={440} x2={218} y2={520} stroke={HOOD_LT} strokeWidth={8} strokeLinecap="round" />
        <line x1={278} y1={440} x2={282} y2={520} stroke={HOOD_LT} strokeWidth={8} strokeLinecap="round" />
        <circle cx={218} cy={524} r={7} fill={HOOD_LT} />
        <circle cx={282} cy={524} r={7} fill={HOOD_LT} />
        {/* 후드 뒤판 */}
        <path d="M110 260 C100 120 180 60 250 60 C320 60 400 120 390 260 C388 330 360 385 250 400 C140 385 112 330 110 260 Z" fill={HOOD_DK} />
        <g transform={`translate(0 ${talkBob * 0.5})`}>
          {/* 목 */}
          <rect x={222} y={330} width={56} height={60} rx={20} fill={SKIN_SH} />
          {/* 얼굴 */}
          <path d="M150 220 C150 140 195 110 250 110 C305 110 350 140 350 220 C350 300 305 352 250 352 C195 352 150 300 150 220 Z" fill={SKIN} />
          {/* 볼 */}
          <ellipse cx={185} cy={262} rx={20} ry={11} fill="#ff9fb0" opacity={mood === 'happy' ? 0.75 : 0.45} />
          <ellipse cx={315} cy={262} rx={20} ry={11} fill="#ff9fb0" opacity={mood === 'happy' ? 0.75 : 0.45} />
          {/* 머리카락(앞머리) */}
          <path d="M148 214 C142 138 194 98 252 98 C312 98 358 140 352 214 C346 200 340 192 334 186 C334 200 328 208 320 212 C316 190 304 176 292 170 C294 186 288 196 280 200 C272 180 258 168 244 164 C246 180 238 192 226 198 C222 180 212 170 200 168 C202 184 196 196 186 202 C180 190 172 186 164 186 C160 196 154 206 148 214 Z" fill={HAIR} />
          {/* 눈썹 */}
          <g transform={`translate(0 ${brow.dy})`}>
            <rect x={175} y={172} width={46} height={9} rx={4.5} fill={INK} transform={`rotate(${brow.rot} 198 176)`} />
            <rect x={279} y={172} width={46} height={9} rx={4.5} fill={INK} transform={`rotate(${-brow.rot} 302 176)`} />
          </g>
          {/* 눈 */}
          {[198, 302].map((cx) => (
            <g key={cx} transform={`translate(${cx} 216) scale(1 ${ey})`}>
              {mood === 'happy' ? (
                <path d="M-20 6 Q0 -16 20 6" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
              ) : (
                <>
                  <ellipse cx={0} cy={0} rx={19} ry={24} fill={INK} />
                  <circle cx={6} cy={-8} r={7} fill="#fff" />
                  <circle cx={-6} cy={8} r={3} fill="#fff" opacity={0.7} />
                </>
              )}
            </g>
          ))}
          {/* 입 */}
          <g transform={`translate(250 ${292 + smile * 0.2})`}>
            {mh < 9 ? (
              <path
                d={`M${-mw / 2} 0 Q0 ${smile * 1.6} ${mw / 2} 0`}
                fill="none"
                stroke={INK}
                strokeWidth={7}
                strokeLinecap="round"
              />
            ) : (
              <>
                <path
                  d={`M${-mw / 2} 0 Q0 ${-smile * 0.5} ${mw / 2} 0 Q${mw * 0.42} ${mh} 0 ${mh} Q${-mw * 0.42} ${mh} ${-mw / 2} 0 Z`}
                  fill="#5b2236"
                  stroke={INK}
                  strokeWidth={5}
                  strokeLinejoin="round"
                />
                <ellipse cx={0} cy={mh * 0.72} rx={mw * 0.24} ry={Math.max(2, mh * 0.2)} fill="#ff7d96" />
              </>
            )}
          </g>
          {/* 땀(긴장·충격) */}
          {(mood === 'focus' || mood === 'shock') && (
            <path d="M352 170 C346 186 340 196 344 204 C348 212 360 210 362 200 C364 190 356 180 352 170 Z" fill="#8fd8ff" opacity={0.9} />
          )}
        </g>
        {/* 후드 앞 테두리 */}
        <path
          d="M118 270 C112 150 180 80 250 80 C320 80 388 150 382 270 C380 300 372 330 356 352 C350 300 330 150 250 140 C170 150 150 300 144 352 C128 330 120 300 118 270 Z"
          fill={HOOD}
        />
        {/* 헤드셋 */}
        <path d="M128 200 C130 90 370 90 372 200" fill="none" stroke={INK} strokeWidth={14} strokeLinecap="round" />
        <rect x={108} y={186} width={40} height={74} rx={16} fill={INK} />
        <rect x={352} y={186} width={40} height={74} rx={16} fill={INK} />
        <rect x={114} y={198} width={10} height={50} rx={5} fill={ACC} />
        <path d="M128 250 C128 300 170 318 206 314" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <circle cx={210} cy={313} r={9} fill={INK} />
      </g>
    </svg>
  );
};
