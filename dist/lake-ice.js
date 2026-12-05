// The deep-winter illustration leaves open water along mainland and island shores.
export const iceMargin=Object.freeze({open:2.5,solid:7});

// Sample the same stationary edge on the lake surface and on the diver's ceiling.
export const iceCoverageShader=`
uniform sampler2D iceSheet;
uniform vec4 iceBounds;
float iceCoverage(vec2 p){
  float grain=sin(p.x*.41+p.y*.23)*sin(p.x*.17-p.y*.37);
  float cover=texture2D(iceSheet,(p-iceBounds.xy)/iceBounds.zw).r+.09*grain;
  return smoothstep(.34,.60,cover);
}
`;
