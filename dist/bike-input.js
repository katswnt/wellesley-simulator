// The centre strip lets a thumb pedal straight without tiny sideways drifts
// requesting full handlebar lock. Keyboard left/right still request a full turn.
export function bikeControls(right, forward, sprint) {
  const magnitude = Math.min(1,Math.abs(right));
  const deadZone = .14;
  const steer = magnitude <= deadZone ? 0 : -Math.sign(right)*(magnitude-deadZone)/(1-deadZone);
  return {forward:forward>.12,back:forward<-.12,steer,sprint};
}
