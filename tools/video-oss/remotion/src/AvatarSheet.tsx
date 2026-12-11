import {AbsoluteFill} from 'remotion';
import {Avatar, Mood} from './Avatar';

// 캐릭터 점검용 한 장: 표정 5개 + 입 열림 3단계
export const AvatarSheet: React.FC = () => {
  const moods: Mood[] = ['idle', 'focus', 'happy', 'shock', 'sad'];
  return (
    <AbsoluteFill style={{background: 'linear-gradient(160deg,#2a1d4f,#120c26)', flexDirection: 'row', flexWrap: 'wrap', padding: 30, gap: 10}}>
      {moods.map((m) => (
        <div key={m} style={{width: 360, textAlign: 'center', color: '#fff', fontSize: 30}}>
          <Avatar open={0} round={0.5} mood={m} moodAge={30} size={340} />
          <div>{m}</div>
        </div>
      ))}
      {[0.3, 0.7, 1].map((o, i) => (
        <div key={o} style={{width: 360, textAlign: 'center', color: '#fff', fontSize: 30}}>
          <Avatar open={o} round={i === 2 ? 0.9 : 0.2} mood="idle" moodAge={30} size={340} />
          <div>open {o}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
