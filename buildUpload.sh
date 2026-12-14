#!/usr/bin/env bash
set -eo pipefail

ZIP_NAME="19102-osmp-ecnu.zip"

# --- upload configuration ---
REMOTE_USER="F05Admin"
REMOTE_HOST="node1.diggg.cn"
REMOTE_PORT="19998"
REMOTE_TEMP_DIR="/home/F05Admin/oneplatform/nginx/html/deploy_temp"
REMOTE_SCRIPT="/home/F05Admin/oneplatform/nginx/html/deploy_remote.sh"

# --- 代理配置（HTTP CONNECT，端口 7897） ---
PROXY_HOST="127.0.0.1"
PROXY_PORT="7897"
# 如果 nc 不支持 -X connect，可改为 socks5: nc -X 5 -x $PROXY_HOST:$PROXY_PORT %h %p
SSH_OPTS=(-o "ProxyCommand=nc -X connect -x ${PROXY_HOST}:${PROXY_PORT} %h %p")

VALID_PROJECTS=(
    "19100-sso-token-client"
    "19101-jeecg"
    "19102-osmp-ecnu"
    "19103-task3"
    "19104-volatility-surface-system"
    "19105-synthetic-risk-system"
    "19106-abm-flash-guard-system"
)

# --- 1. 拉取最近代码 ---
echo "============================================================"
echo "🚀 开始拉取最近代码"
echo "============================================================"
if ! git pull; then
    echo "❌ 错误：代码拉取失败。"
    exit 1
fi
echo "✅ 代码拉取完成"

# --- 2. 执行构建命令 ---
echo "============================================================"
echo "📦 1. 执行编译构建"
echo "============================================================"
if command -v pnpm >/dev/null 2>&1; then
    echo "💡 检测到 pnpm，正在使用 pnpm run build..."
    BUILD_CMD="pnpm run build"
else
    echo "💡 未检测到 pnpm，正在使用 npm run build..."
    BUILD_CMD="npm run build"
fi

if ! $BUILD_CMD; then
    echo "❌ 错误：编译构建失败。"
    exit 1
fi

if [ ! -d "dist" ]; then
    echo "❌ 错误：dist 目录不存在，请确认构建是否成功。"
    exit 1
fi
echo "✅ 编译构建成功"

# --- 3. 压缩 dist 目录（用 python3 zipfile 替代 zip 命令） ---
echo "============================================================"
echo "🗜️ 2. 严格压缩为 $ZIP_NAME"
echo "============================================================"
rm -f "$ZIP_NAME"

if command -v python3 >/dev/null 2>&1; then
    python3 - "$ZIP_NAME" <<'PY'
import os, sys, zipfile

zip_name = sys.argv[1]
root = "dist"

with zipfile.ZipFile(zip_name, "w", zipfile.ZIP_DEFLATED) as zf:
    for dirpath, dirnames, filenames in os.walk(root):
        for name in filenames:
            full = os.path.join(dirpath, name)
            arcname = os.path.relpath(full, ".")
            zf.write(full, arcname)
print(f"✅ 已生成 {zip_name}")
PY
else
    echo "❌ 错误：系统中未找到 python3，无法生成 zip 包。"
    exit 1
fi

if [ ! -f "$ZIP_NAME" ]; then
    echo "❌ 错误：压缩包生成失败。"
    exit 1
fi
echo "✅ 压缩完成: $ZIP_NAME"

# --- 4. 上传并触发远端部署 ---
echo "============================================================"
echo "📤 3. 上传并部署（经代理 ${PROXY_HOST}:${PROXY_PORT}）"
echo "============================================================"

MATCHED_PROJECT=""
for project in "${VALID_PROJECTS[@]}"; do
    if [[ "$ZIP_NAME" == "$project"* ]]; then
        MATCHED_PROJECT="$project"
        break
    fi
done

if [ -z "$MATCHED_PROJECT" ]; then
    echo "Error: archive name '$ZIP_NAME' does not match a valid project."
    exit 1
fi

echo "Detected Project: $MATCHED_PROJECT"
echo "[1/3] Preparing remote temporary directory..."
ssh "${SSH_OPTS[@]}" -p "$REMOTE_PORT" "$REMOTE_USER@$REMOTE_HOST" "mkdir -p $REMOTE_TEMP_DIR"

echo "[2/3] Uploading $ZIP_NAME to $REMOTE_USER@$REMOTE_HOST:$REMOTE_TEMP_DIR..."
scp "${SSH_OPTS[@]}" -P "$REMOTE_PORT" "$ZIP_NAME" "$REMOTE_USER@$REMOTE_HOST:$REMOTE_TEMP_DIR/"

echo "[3/3] Triggering remote deployment..."
ssh "${SSH_OPTS[@]}" -p "$REMOTE_PORT" "$REMOTE_USER@$REMOTE_HOST" "bash $REMOTE_SCRIPT $ZIP_NAME"

# --- 5. 收尾清理 ---
# rm -f "$ZIP_NAME"

echo "=================================================="
echo " 🎉 自动化打包、上传与部署成功！"
echo "=================================================="