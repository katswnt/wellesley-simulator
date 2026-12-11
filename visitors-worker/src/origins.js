// Which pages may open a socket to the room.
const production='https://wellesleysimulator.katswint.com';
// Vercel names this project's previews wellesley-simulator-<hash or branch>-<team>.vercel.app.
const preview=/^https:\/\/wellesley-simulator-[a-z0-9-]+\.vercel\.app$/;
const local=/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Local pages may connect only to a Worker that is itself running locally, under wrangler dev.
export function allowedOrigin(origin,workerUrl){
  if(!origin)return false;
  if(origin===production||preview.test(origin))return true;
  return local.test(origin)&&/^(localhost|127\.0\.0\.1)$/.test(new URL(workerUrl).hostname);
}

