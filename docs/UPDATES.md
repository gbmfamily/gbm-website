# Installing updates

Improvements to the website arrive as an **update file** ending in **`.gbm`**, for example `gbm-1.1.0.gbm`. Nobody else touches your repository: you look at what an update changes and install it yourself.

1. **Save the file** you were sent somewhere you can find it (Downloads is fine).
2. Open **https://gbmfamily.org/admin/** and **publish or undo** any edits you are in the middle of. The Updates page waits until there are none, so nothing gets lost.
3. Go to **Updates → Open an update file…** and choose the `.gbm` file.
4. **Read the notes** at the top, then check the file list:

   | Label | What it means | Ticked? |
   |---|---|---|
   | New | a file the site does not have yet | yes |
   | Update | a newer version of a file | yes |
   | Remove | a file the update retires | yes |
   | You changed this since | the file was edited after the update was made; leave it unticked to keep your version | no |
   | Your content: kept | your pages or settings; they stay as they are unless you tick them | no |
   | Already up to date | nothing to do | greyed |

5. Press **Install**. Everything you ticked is saved to GitHub as one commit, together with the new version number.
6. Wait about **2 minutes** for the green tick in the repository's **Actions** tab, then press **Ctrl+Shift+R** (Cmd+Shift+R on a Mac) on the console. The console is part of the website, so you only see a new console after this refresh.

Good to know:

- **Install updates in order.** If one needs an earlier update first, the console says so in red and will not install it.
- "You may already have it" is only a warning: installing again is a safe way to repair files.
- If GitHub says it refused a change to **workflow** files, edit your key at github.com/settings/personal-access-tokens and add **Workflows: Read and write** for this repository.
- If the Actions run fails but the install finished, it is usually GitHub having a bad moment: press **Re-run jobs** later.
- **Updates → History** shows every update installed, newest first.
- If you are asked for your content, use **Updates → Download a copy of the content** and send that file. It has no keys or passwords in it.
- A `.gbmsf` file is for the GBMSF console at gbmsf.org/admin/; this console refuses it.
