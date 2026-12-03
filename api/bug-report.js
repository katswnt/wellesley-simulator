import {get,put} from '@vercel/blob';
import {handleReport} from './_report.js';

// POST only: Vercel answers any other method on this route with 405.
// Blob access uses the BLOB_READ_WRITE_TOKEN that Vercel adds when the private store is connected.
export function POST(request){
  return handleReport(request,{put,get});
}
