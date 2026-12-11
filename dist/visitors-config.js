// The room that shows other visitors walking the campus: the deployed Worker's wss:// address,
// ending in /room. Empty means the feature is off, the Menu control is hidden and no request is made.
// The same address must be added to connect-src in vercel.json and in index.html's policy.
export const visitorsAddress='wss://campus-visitors.katswint.workers.dev/room';
