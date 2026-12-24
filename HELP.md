# When something goes wrong

Tell Claude what you see. It can read this page too.

| Problem | Fix |
|---|---|
| The reel will not download | Screen record it on your phone, send the video to your computer and give Claude its location. |
| It worked before and now downloads fail | Run `node setup.mjs --update` to get the newest downloader. |
| The Code tab says Git is required | Windows: install [Git for Windows](https://git-scm.com/downloads/win), then close and reopen Claude. Mac: open Terminal, run `xcode-select --install`, click Install, then close and reopen Claude. |
| "node is not recognized" after installing Node.js | Close the Claude app completely and open it again. |
| "running scripts is disabled on this system" | Tell Claude. It can run the same command another way. Do not change Windows settings. |
| Claude seems stuck | Look for a button asking you to allow something, or a Windows window asking **Yes** or **No**. |
| iPhone photos do not show | Claude runs `node scripts/photos.mjs`, which turns HEIC photos into JPG. |
| Setup stops on a download | Check your internet, then run `node setup.mjs` again. A work or school computer may block downloads. |
| Mac: hearing the words in a reel fails | Run `xcode-select --install` once, then try again. |
| Faces are cut off | Tell Claude which shot, for example "shot 4 cuts her head". |
| You reached your Claude usage limit | Wait for it to reset. Your files stay in the folder. |
