import React from 'react';
import {Composition} from 'remotion';
import {Full} from './Full.jsx';
import timing from './timing.json';
export const Root = () => (
  <Composition id="Story" component={Full} width={1080} height={1920} fps={30}
    durationInFrames={Math.round(timing.duration * 30)} />
);
