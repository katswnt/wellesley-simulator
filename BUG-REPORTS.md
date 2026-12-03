# Bug reports

**Menu → Report a bug** in the game opens a form. The player describes the problem and can attach a screenshot. The browser sends it to `POST /api/bug-report`, a Vercel Function that writes one object to a **private** Vercel Blob store and returns a receipt such as `WSB-7K2M-Q9XD-4HTA-C0VN`. The player sees "received" only after that write has succeeded. If it fails, the form keeps the text and screenshot and offers Send again.

## What a report contains

- The description (5 to 2,000 characters).
- Where the explorer stood in the game: ground position in campus metres, separate camera and avatar headings in radians, camera pitch for 3D, and whether the 3D or 2D walking map was running.
- Optionally one screenshot. The browser redraws it as a JPEG no longer than 1,280 pixels on its longest side, which also drops camera metadata, and the server accepts no more than 1 MB of it.
- A random submission id, a server-derived content receipt and digest, the server's receive time, and a restore `link`.

It contains no name, email, account, cookie, IP address, user agent or device location. The Function does not read those into the record. Platform request logs are Vercel's and are outside this feature.

## One-time setup

1. `npm install` so `@vercel/blob` (already in `package.json`) is present.
2. In Vercel, open the project's **Storage** tab, create a Blob store with **Private** access, and connect it to the project for the Production and Preview environments. Vercel then adds `BLOB_READ_WRITE_TOKEN` itself.
3. Deploy. With no connected private store the Function answers 503 and players see the retry message, never a receipt.

## Reviewing a report privately

Each report is one JSON file at `bug-reports/<receipt>.json`. Private blobs cannot be fetched by URL without the store's token, so review through your Vercel login.

1. Vercel dashboard → project → **Storage** → the Blob store → browse the `bug-reports/` folder.
2. Find the file named for the receipt a player quotes (or sort by newest), and download it.
3. Read it locally. This prints the text and a link, and writes the screenshot beside the file:

```sh
node -e '
const fs=require("fs"),r=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));
console.log(r.receipt,r.receivedAt,r.mode+"\n\n"+r.description+"\n\nhttps://wellesleysimulator.katswint.com"+r.link);
if(r.screenshot)fs.writeFileSync(r.receipt+".jpg",Buffer.from(r.screenshot.data,"base64"));
' WSB-7K2M-Q9XD-4HTA-C0VN.json
```

Open the printed link on a desktop or a phone. `/?at=x,z,yaw,facing,pitch` restores the 3D camera and avatar separately; 2D links omit pitch and keep both headings. The link parser accepts only plain numbers within the playable campus outline and camera limits. Replace the host with a preview address to test a fix before it ships.

Keep downloaded reports and screenshots private. Delete them when the issue is closed. To remove one from the store, delete the file in the Blob browser.

## Limits

- Retries: the form blocks double-sending while a send is in progress. The server derives the receipt from the validated report, including its random `submissionId`, and creates its private Blob only once. If a response is lost, an identical retry verifies the existing private digest and returns the same receipt. Editing the report before retrying intentionally creates a new report.
- There is no rate limit. Add one at the platform if abuse appears.
