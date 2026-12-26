#!/bin/sh
# Install or update Re-Hub on a Mac.
#
#   curl -fsSL https://re-hub-app.github.io/install.sh | sh
#
# It downloads the current release from GitHub, compares its SHA-256 checksum,
# checks that the app is complete, and puts Re-Hub.app in the Applications
# folder. It links the `researchhub` command into ~/.local/bin. It never uses
# sudo, and it does not change any macOS security setting. Your library and
# your settings are not touched.
#
# Optional settings go before sh, for example: ... | REHUB_NO_OPEN=1 sh
#   REHUB_VERSION=0.2.8   install this version instead of the current one
#   REHUB_APP_DIR=DIR     put Re-Hub.app in DIR
#   REHUB_BIN_DIR=DIR     put the researchhub link in DIR (empty: no link)
#   REHUB_NO_OPEN=1       do not open Re-Hub at the end
set -eu

site="https://re-hub-app.github.io"
releases="https://github.com/re-hub-app/re-hub-app.github.io/releases/download"
bundle_id="dev.researchhub.app"
shared_apps="/Applications"
own_apps="$HOME/Applications"

user_path="$PATH"
PATH=/usr/bin:/bin:/usr/sbin:/sbin

say() { printf '%s\n' "$*"; }
fail() { printf 'error: %s\n' "$*" >&2; exit 1; }

# get SECONDS URL FILE
get() {
  curl --fail --silent --show-error --location --proto '=https' --retry 2 \
    --max-time "$1" --output "$3" -- "$2"
}

work=""
mounted=""
app=""
old=""
new=""
cleanup() {
  put_back
  if [ -n "$mounted" ]; then
    hdiutil detach "$work/image" -force >/dev/null 2>&1 || diskutil eject "$work/image" >/dev/null 2>&1 || true
  fi
  [ -z "$new" ] || rm -rf "$new"
  [ -z "$work" ] || rm -rf "$work"
}

# If a swap stopped half way, the previous version comes back.
put_back() {
  if [ -n "$old" ] && [ -e "$old" ] && [ ! -e "$app" ]; then mv "$old" "$app"; fi
}

# Everything runs from main, called on the last line, so a download of this
# script that stops half way runs nothing.
main() {
  [ "$(uname -s)" = Darwin ] || fail "this installer is for macOS. Other systems: $site/#status"
  [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 11 ] || fail "Re-Hub needs macOS 11 or newer."

  work="$(mktemp -d "${TMPDIR:-/tmp}/re-hub-install.XXXXXX")"
  trap cleanup EXIT
  trap 'exit 130' INT TERM HUP

  choose_folder
  app="$dir/Re-Hub.app"
  old="$dir/.Re-Hub.app.old"
  put_back
  if pgrep -f "^$app/Contents/MacOS/researchhub\$" >/dev/null 2>&1; then
    fail "Re-Hub is open. Quit it, then run this again. Nothing was changed."
  fi
  if [ -e "$app" ] && [ ! -w "$app/Contents/MacOS" ]; then
    fail "$app belongs to another account on this Mac. Update it from that account."
  fi

  # The version is the only thing read from the site. Where the files come from
  # is fixed above.
  version="${REHUB_VERSION:-}"
  if [ -z "$version" ]; then
    get 20 "$site/updates.json" "$work/updates.json" || fail "could not read $site/updates.json"
    version="$(tr ',{' '\n\n' < "$work/updates.json" | sed -n 's/^ *"version" *: *"\([^"]*\)".*/\1/p' | head -n 1)"
  fi
  printf '%s' "$version" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || fail "unexpected version: $version"

  file="Re-Hub-$version-macos-universal.dmg"
  say "Downloading Re-Hub $version"
  get 600 "$releases/v$version/$file" "$work/$file" || fail "could not download $file"
  get 60 "$releases/v$version/SHA256SUMS.txt" "$work/SHA256SUMS.txt" || fail "could not download the checksums"
  want="$(awk -v f="$file" '$2 == f || $2 == "*" f { print $1 }' "$work/SHA256SUMS.txt" | head -n 1)"
  have="$(shasum -a 256 "$work/$file" | cut -d' ' -f1)"
  if [ -z "$want" ] || [ "$want" != "$have" ]; then
    fail "the checksum of $file does not match. Nothing was installed."
  fi

  # Copy next to the target first, check the copy, then swap it in.
  open_image || fail "could not open $file"
  mounted=1
  rm -rf "$old" || fail "could not remove $old. Delete it, then run this again."
  new="$dir/.Re-Hub.app.new"
  rm -rf "$new"
  ditto "$work/image/Re-Hub.app" "$new" || fail "could not write to $dir"
  codesign --verify --deep --strict "$new" 2>/dev/null || fail "the app is damaged. Nothing was installed."
  [ "$(defaults read "$new/Contents/Info" CFBundleIdentifier)" = "$bundle_id" ] \
    || fail "this is not Re-Hub. Nothing was installed."
  swap_in
  say "Installed Re-Hub $version in $dir"

  for other in "$shared_apps/Re-Hub.app" "$own_apps/Re-Hub.app"; do
    if [ "$other" != "$app" ] && [ -e "$other" ]; then
      say "note: there is another copy at $other. Keep only one, so you do not open the old one by mistake."
    fi
  done

  bin="${REHUB_BIN_DIR-$HOME/.local/bin}"
  [ -z "$bin" ] || link_command

  # curl does not mark files as downloaded, so macOS opens this copy without
  # asking. Some terminals mark everything they write; say so instead of
  # removing the mark.
  if xattr -p com.apple.quarantine "$app" >/dev/null 2>&1; then
    say "macOS will block the first launch. Open Re-Hub once, then choose Open Anyway in"
    say "System Settings, under Privacy & Security."
  elif [ -z "${REHUB_NO_OPEN:-}" ]; then
    open "$app" || say "Open Re-Hub from $dir."
  fi
}

# Update the copy that is already there. A first copy goes to /Applications, or
# to ~/Applications for an account that cannot write there.
choose_folder() {
  dir="${REHUB_APP_DIR:-}"
  if [ -n "$dir" ]; then :
  elif [ -e "$own_apps/Re-Hub.app" ] && [ ! -e "$shared_apps/Re-Hub.app" ]; then dir="$own_apps"
  elif [ -w "$shared_apps" ]; then dir="$shared_apps"
  else dir="$own_apps"
  fi
  mkdir -p "$dir" || fail "could not create $dir"
}

# hdiutil is deprecated since macOS 27; diskutil can do this on newer systems.
open_image() {
  mkdir "$work/image"
  hdiutil attach -quiet -nobrowse -readonly -noautoopen -mountpoint "$work/image" "$work/$file" 2>/dev/null \
    || diskutil image attach --readOnly --mountOptions nobrowse --mountPoint "$work/image" "$work/$file" >/dev/null 2>&1
}

swap_in() {
  if [ -e "$app" ] && ! mv "$app" "$old"; then
    say "macOS may have stopped this terminal from changing apps. If so, allow it in System"
    say "Settings, under Privacy & Security, App Management."
    fail "could not replace $app. The version you had is still there."
  fi
  mv "$new" "$app" || fail "could not install to $dir. Nothing was changed."
  rm -rf "$old" || say "note: could not delete the previous version at $old"
}

# Link the command, unless something else already has that name.
link_command() {
  link="$bin/researchhub"
  if [ -e "$link" ] && [ ! -L "$link" ]; then
    say "Left $link as it is: this installer did not make it."
    return 0
  fi
  case "$(readlink "$link" 2>/dev/null || true)" in
    ""|*/Re-Hub.app/Contents/MacOS/researchhub) ;;
    *) say "Left $link as it is: it points somewhere else."; return 0 ;;
  esac
  if ! { mkdir -p "$bin" && ln -sfn "$app/Contents/MacOS/researchhub" "$link"; }; then
    say "note: could not write $link"
    return 0
  fi
  case ":$user_path:" in
    *":$bin:"*) say "The researchhub command is ready: $link" ;;
    *) say "To use the researchhub command, add this line to ~/.zprofile:"
       say "  export PATH=\"$bin:\$PATH\"" ;;
  esac
}

main "$@"
