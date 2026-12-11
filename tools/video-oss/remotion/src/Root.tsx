import {Composition} from 'remotion';
import {RaksilHook, defaultHookProps, HookProps} from './RaksilHook';

export const Root: React.FC = () => (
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
);
