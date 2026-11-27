#!/bin/bash
# Mac/Linux quick test: bash test_render.sh [startFrame endFrame]
cd "$(dirname "$0")"; A=${1:-0}; B=${2:-89}
npm install; mkdir -p out
npx remotion render src/index.jsx Story out/test.mp4 --gl=angle --concurrency=3 --frames=$A-$B
echo "Test done: out/test.mp4"
