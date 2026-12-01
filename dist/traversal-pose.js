// Apply traversal poses on top of the student's walking and airborne clip.
export function poseTraversal(avatar, mode, amount, time) {
  const b = avatar.bones;
  if (mode === 'charge') {
    const crouch = amount * .38;
    b.hips.position.y -= crouch;
    b.torso.rotation.x += .42*amount;
    for (const side of ['L','R']) {
      b['thigh'+side].rotation.x -= 1.0*amount;
      b['shin'+side].rotation.x += 1.6*amount;
      b['uArm'+side].rotation.x += .85*amount;
    }
  } else if (mode === 'ledge' || mode === 'climb') {
    const reach = mode === 'ledge' ? 1 : 1-amount;
    const lift = mode === 'climb' ? Math.sin(Math.PI*amount) : 0;
    b.hips.position.y += lift*.07;
    for (const side of ['L','R']) {
      const s = side === 'L' ? 1 : -1;
      b['uArm'+side].rotation.set(-2.8*reach-.3,0,s*.12);
      b['fArm'+side].rotation.set(-.3-.45*lift,0,0);
      b['thigh'+side].rotation.set(-.18-(side==='L'?1:.35)*lift,0,s*.05);
      b['shin'+side].rotation.set(.35+.9*lift,0,0);
    }
    b.head.rotation.x = -.25*reach;
  } else if (mode === 'wall-run') {
    const step = Math.sin(time*13);
    b.torso.rotation.x = .24;
    for (const side of ['L','R']) {
      const s = side==='L' ? 1 : -1;
      b['uArm'+side].rotation.set(-2+s*step*.6,0,s*.2);
      b['fArm'+side].rotation.x=-.8;
      b['thigh'+side].rotation.x=-.56-s*step*.72;
      b['shin'+side].rotation.x=.85+Math.max(0,s*step)*.7;
    }
  } else return;
  avatar.body.updateMatrixWorld(true);
}
