#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
revision=6d8a744ed6eafd9003bcc2b052c4575de0485e1e
npm ci --no-audit --no-fund
mkdir -p model/onnx
for asset in config.json generation_config.json tokenizer.json tokenizer_config.json special_tokens_map.json onnx/encoder_model_quantized.onnx onnx/decoder_model_merged_quantized.onnx; do
  if [[ ! -s "model/$asset" ]]; then
    curl -fsSL --retry 2 --max-time 180 "https://huggingface.co/Xenova/opus-mt-ru-uk/resolve/$revision/$asset" -o "model/$asset.part"
    mv "model/$asset.part" "model/$asset"
  fi
done
sha256sum -c model.sha256
