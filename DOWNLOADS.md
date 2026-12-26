# Website downloads

The site reads the same-origin `/updates.json` with a five-second timeout and
no browser cache. The desktop app reads the same file to look for updates, so
keep its address and the desktop fields (`version`, `notes`, `url` and optional
`published`). Add an optional `downloads` object for the site. See
[`test/updates.sample.json`](test/updates.sample.json) for the schema.

Supported keys: `macos`, `windows`, `linux-deb`, `linux-appimage`. Omit any
unavailable key. Each entry needs an absolute `https://` installer URL.
Use `label` for the system requirements and architecture, and `size` for
optional display text. The top-level `url` supplies the HTTPS release page
for release notes, all files and `SHA256SUMS.txt`.

There is one row per available platform. The visitor's own platform comes first
and gets the orange button when it has an installer. Linux lists both formats
in one row. The version, date and sizes on the page all come from this file, so
a new release needs no change to the HTML.

With no usable installer, a failed request, or JavaScript disabled, the rows
written in `index.html` stay in place. Their buttons open the GitHub release
page, and the install warnings stay visible. The site does not probe asset
URLs: publish and verify the release page, checksums and all assets anonymously
**before** publishing the root manifest. Never use fixture URLs there.

The macOS and Windows install warnings are written twice, in `index.html` and in
`script.js`. Review both if signing or notarisation changes in a later release.

## Mac install command

`install.sh` is served at `https://re-hub-app.github.io/install.sh`. The page
shows the command in the macOS row; it is written once, in `index.html`. The
script installs or updates Re-Hub from Terminal. `curl` does not mark files as
downloaded, so macOS does not ask for Open Anyway.

It reads only `version` from `updates.json`, and expects each release to hold
`Re-Hub-<version>-macos-universal.dmg` and `SHA256SUMS.txt` under the tag
`v<version>`. Publish both before the manifest. The checksum finds a damaged
download. It is stored next to the app, so it does not prove who made it.

To try a changed script without touching the installed app:

```sh
REHUB_APP_DIR=/tmp/re-hub REHUB_BIN_DIR= REHUB_NO_OPEN=1 sh install.sh
```

## Local test

From the repo root, run the following and open `http://127.0.0.1:8105/#status`.
The version, sizes and direct links appear if the checkout has a usable
`updates.json`. Stop the server with Ctrl-C before trying the isolated preview.

```sh
python3 -m http.server 8105 --bind 127.0.0.1
```

Make an ignored copy to test both states without editing the published
manifest. With no `updates.json` in this new directory, the buttons open the
release page:

```sh
mkdir -p test/local/active
cp index.html script.js search.js styles.css test/local/active/
cp -R img fonts licenses test/local/active/
python3 -m http.server 8105 --bind 127.0.0.1 --directory test/local/active
```

While serving the copy, add the fake fixture with
`cp test/updates.sample.json test/local/active/updates.json`. Reload and
inspect the links without following the fake URLs. Test Windows, macOS,
Linux and an unknown OS by setting both the UA and the UA Client Hints
platform. Try a fixture with only an `http://` or `javascript:` entry to
check that the release page links return. Stop the server when done.
