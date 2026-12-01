#!/usr/bin/env bash
set -euo pipefail
export XDG_RUNTIME_DIR
XDG_RUNTIME_DIR=$(mktemp -d)
export LIBGL_ALWAYS_SOFTWARE=1
driver_pid=''
display_pid=''
cleanup() {
  if [[ -n "$driver_pid" ]]; then kill "$driver_pid" 2>/dev/null || true; fi
  if [[ -n "$display_pid" ]]; then kill "$display_pid" 2>/dev/null || true; fi
}
trap cleanup EXIT

case "$1" in
  epiphany)
    driver=WebKitWebDriver
    export GDK_BACKEND=x11
    export GSK_RENDERER=cairo
    export WEBKIT_DISABLE_DMABUF_RENDERER=1
    export EPIPHANY_BINARY
    EPIPHANY_BINARY=$(command -v epiphany || command -v epiphany-browser)
    ;;
  cog)
    driver=WPEWebDriver
    dpkg -L cog | grep -Ei 'platform|\.so' || true
    if dpkg -L cog | grep 'headless.*\.so' >/dev/null; then
      export COG_MODULEDIR
      COG_MODULEDIR=$(dirname "$(dpkg -L cog | grep -F 'libcogplatform-headless.so')")
      printf 'Cog module directory: %s\n' "$COG_MODULEDIR"
      export COG_TEST_PLATFORM=headless
    else
      export WAYLAND_DISPLAY=wdio-wayland
      weston --backend=headless-backend.so --use-pixman --socket="$WAYLAND_DISPLAY" --idle-time=0 >weston.log 2>&1 &
      display_pid=$!
      for i in $(seq 1 60); do
        [[ -S "$XDG_RUNTIME_DIR/$WAYLAND_DISPLAY" ]] && break
        if ! kill -0 "$display_pid" 2>/dev/null; then cat weston.log; exit 1; fi
        sleep 0.25
      done
      [[ -S "$XDG_RUNTIME_DIR/$WAYLAND_DISPLAY" ]]
      if dpkg -L cog | grep 'fdo.*\.so' >/dev/null; then
        export COG_TEST_PLATFORM=fdo
      else
        export COG_TEST_PLATFORM=wl
      fi
    fi
    printf 'Cog platform: %s\n' "$COG_TEST_PLATFORM"
    ;;
  *) exit 2 ;;
esac

"$driver" --port=4444 >webdriver.log 2>&1 &
driver_pid=$!
for i in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:4444/status; then break; fi
  sleep 0.25
done
if ! node smoke.mjs "$1"; then
  cat webdriver.log
  if [[ -f weston.log ]]; then cat weston.log; fi
  exit 1
fi
