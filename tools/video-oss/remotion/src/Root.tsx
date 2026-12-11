import {Composition} from 'remotion';
import {RaksilHook, defaultHookProps, HookProps} from './RaksilHook';
import {AvatarSheet} from './AvatarSheet';
import {PlayLong, defaultPlayProps, PlayProps, Thumb} from './PlayLong';

export const Root: React.FC = () => (
  <>
  <Composition id="PlayLong" component={PlayLong} width={1920} height={1080} fps={30} durationInFrames={300} defaultProps={defaultPlayProps} calculateMetadata={({props}: {props: PlayProps}) => ({durationInFrames: props.durationInFrames})} />
  <Composition id="Thumb" component={Thumb} width={1920} height={1080} fps={30} durationInFrames={1} defaultProps={{video: 'rec/long-tower.mp4', frame: 1180, text: '마지막 한 칸', sub: '후드가 직접 한다'}} />
  <Composition id="AvatarSheet" component={AvatarSheet} width={1920} height={1080} fps={30} durationInFrames={1} />
  <Composition
    id="RaksilHook"
    component={RaksilHook}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={defaultHookProps.durationInFrames}
    defaultProps={defaultHookProps}
    calculateMetadata={({props}: {props: HookProps}) => ({durationInFrames: props.durationInFrames})}
  />
  </>
);
