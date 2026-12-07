#!/bin/bash
for f in wsl-key.sh wsl-local-exercise.sh deploy.sh wsl-verify.sh wsl-fmt-fix.sh wsl-gnomcp.sh wsl-gnodev.sh; do
  bash -n "/mnt/c/Users/Dravel/Music/upatu-pool/scripts/$f" && echo "OK $f" || echo "FAIL $f"
done
