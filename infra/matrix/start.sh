#!/bin/bash
set -euo pipefail

DATA_DIR="${SYNAPSE_DATA_DIR:-/data}"
CONFIG="$DATA_DIR/homeserver.yaml"
LOG_CONFIG="$DATA_DIR/${SYNAPSE_SERVER_NAME:-groundwork-matrix.fly.dev}.log.config"
SERVER_NAME="${SYNAPSE_SERVER_NAME:-groundwork-matrix.fly.dev}"
PUBLIC_BASEURL="${SYNAPSE_PUBLIC_BASEURL:-https://groundwork-matrix.fly.dev}"

mkdir -p "$DATA_DIR"

if [ ! -f "$CONFIG" ]; then
  echo "Generating Synapse config for $SERVER_NAME…"
  python -m synapse.app.homeserver \
    --server-name "$SERVER_NAME" \
    --config-path "$CONFIG" \
    --generate-config \
    --report-stats=no \
    --data-dir "$DATA_DIR"
fi

python3 - <<'PY'
import os, yaml
from pathlib import Path

data = Path(os.environ.get("SYNAPSE_DATA_DIR", "/data"))
server_name = os.environ.get("SYNAPSE_SERVER_NAME", "groundwork-matrix.fly.dev")
public_base = os.environ.get("SYNAPSE_PUBLIC_BASEURL", f"https://{server_name}")
reg_secret = os.environ.get("REGISTRATION_SHARED_SECRET", "")

cfg_path = data / "homeserver.yaml"
cfg = yaml.safe_load(cfg_path.read_text()) or {}

cfg["server_name"] = server_name
cfg["public_baseurl"] = public_base
cfg["pid_file"] = str(data / "homeserver.pid")
cfg["media_store_path"] = str(data / "media_store")
cfg["log_config"] = str(data / f"{server_name}.log.config")
cfg["listeners"] = [{
    "port": 8008,
    "bind_addresses": ["::", "0.0.0.0"],
    "type": "http",
    "tls": False,
    "x_forwarded": True,
    "resources": [{"names": ["client", "federation"], "compress": False}],
}]
cfg["enable_registration"] = True
cfg["enable_registration_without_verification"] = True
cfg["registrations_require_3pid"] = []
cfg["allow_guest_access"] = False
cfg["report_stats"] = False
cfg["serve_server_wellknown"] = True
cfg["enable_metrics"] = False
if reg_secret:
    cfg["registration_shared_secret"] = reg_secret
cfg.setdefault("trusted_key_servers", [{"server_name": "matrix.org"}])
cfg_path.write_text(yaml.safe_dump(cfg, default_flow_style=False))

# Force log file under /data (generated configs often use /homeserver.log)
log_path = data / f"{server_name}.log.config"
log_cfg = {
    "version": 1,
    "formatters": {
        "precise": {
            "format": "%(asctime)s - %(name)s - %(lineno)d - %(levelname)s - %(request)s - %(message)s"
        }
    },
    "handlers": {
        "file": {
            "class": "logging.handlers.TimedRotatingFileHandler",
            "formatter": "precise",
            "filename": str(data / "homeserver.log"),
            "when": "midnight",
            "backupCount": 3,
            "encoding": "utf8",
        },
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "precise",
        },
    },
    "loggers": {
        "synapse.storage.SQL": {"level": "INFO"},
    },
    "root": {"level": "INFO", "handlers": ["console", "file"]},
    "disable_existing_loggers": False,
}
log_path.write_text(yaml.safe_dump(log_cfg, default_flow_style=False))
print("homeserver.yaml + log config ready")
PY

echo "Starting Synapse on :8008…"
exec python -m synapse.app.homeserver --config-path "$CONFIG"
