"""
model.py — Merchant OS AI Model Manager
Loads Qwen2.5-0.5B-Instruct + LoRA adapter ONCE and reuses for inference.
"""

from __future__ import annotations

import os
import time
import logging
import warnings

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from peft import PeftModel

# Suppress noisy deprecation warnings from transformers / huggingface_hub
warnings.filterwarnings("ignore", message=".*torch_dtype.*", category=UserWarning)
warnings.filterwarnings("ignore", message=".*symlinks.*", category=UserWarning)
warnings.filterwarnings("ignore", message=".*HF_HUB_DISABLE_SYMLINKS.*", category=UserWarning)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("merchant_os_ai")

BASE_MODEL_NAME = "Qwen/Qwen2.5-0.5B-Instruct"

# Adapter path: <project_root>/models/merchant-os-lora
DEFAULT_ADAPTER_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "models",
    "merchant-os-lora",
)


class MerchantOSModelManager:
    """Singleton that loads the base model + LoRA adapter once and keeps them in memory."""

    _instance: MerchantOSModelManager | None = None

    def __init__(
        self,
        adapter_path: str = DEFAULT_ADAPTER_PATH,
        base_model_name: str = BASE_MODEL_NAME,
    ) -> None:
        self.adapter_path = adapter_path
        self.base_model_name = base_model_name
        self.model: AutoModelForCausalLM | PeftModel | None = None
        self.tokenizer: AutoTokenizer | None = None
        self.device: str = "cuda" if torch.cuda.is_available() else "cpu"
        self.is_loaded: bool = False
        self.load_error: str | None = None

    # ──────────────────────────────────────────────────────────────────────────

    @classmethod
    def get_instance(cls) -> MerchantOSModelManager:
        if cls._instance is None:
            cls._instance = MerchantOSModelManager()
        return cls._instance

    # ──────────────────────────────────────────────────────────────────────────

    def load_model(self) -> None:
        """Loads base model + LoRA adapter into memory. Safe to call multiple times."""
        if self.is_loaded:
            logger.info("Model already loaded — skipping.")
            return

        logger.info(f"Loading base model '{self.base_model_name}' on device '{self.device}'...")
        start = time.time()

        try:
            # ── 1. Tokenizer ────────────────────────────────────────────────
            tokenizer_source = (
                self.adapter_path
                if os.path.exists(self.adapter_path)
                else self.base_model_name
            )
            self.tokenizer = AutoTokenizer.from_pretrained(
                tokenizer_source,
                trust_remote_code=True,
                padding_side="left",
            )
            if self.tokenizer.pad_token is None:
                self.tokenizer.pad_token = self.tokenizer.eos_token

            # ── 2. Select dtype ─────────────────────────────────────────────
            if torch.cuda.is_available():
                dtype = (
                    torch.bfloat16
                    if torch.cuda.is_bf16_supported()
                    else torch.float16
                )
            else:
                dtype = torch.float32

            # ── 3. Base model ───────────────────────────────────────────────
            base_model = AutoModelForCausalLM.from_pretrained(
                self.base_model_name,
                dtype=dtype,               # replaces deprecated torch_dtype
                trust_remote_code=True,
                low_cpu_mem_usage=True,
            )

            # ── 4. Apply LoRA adapter ───────────────────────────────────────
            if os.path.exists(self.adapter_path):
                logger.info(f"Applying LoRA adapter from '{self.adapter_path}'...")
                self.model = PeftModel.from_pretrained(
                    base_model,
                    self.adapter_path,
                    dtype=dtype,
                )
            else:
                logger.warning(
                    f"LoRA adapter not found at '{self.adapter_path}'. "
                    "Using base model without adapter."
                )
                self.model = base_model

            self.model = self.model.to(self.device)
            self.model.eval()

            self.is_loaded = True
            logger.info(f"Model ready in {round(time.time() - start, 2)}s.")

        except Exception as exc:
            self.load_error = str(exc)
            logger.error(f"Model load failed: {exc}", exc_info=True)
            raise

    # ──────────────────────────────────────────────────────────────────────────

    def generate(
        self,
        messages: list[dict[str, str]],
        max_new_tokens: int = 512,
        temperature: float = 0.7,
        top_p: float = 0.9,
    ) -> dict[str, int | str]:
        """Run inference. Returns response text + token counts + latency."""
        if not self.is_loaded or self.model is None or self.tokenizer is None:
            raise RuntimeError("Model not loaded. Call load_model() first.")

        start = time.time()

        # Format using the tokenizer's Jinja chat template
        prompt_text: str = self.tokenizer.apply_chat_template(  # type: ignore[assignment]
            messages,
            tokenize=False,
            add_generation_prompt=True,
        )

        inputs = self.tokenizer(
            prompt_text,
            return_tensors="pt",
            padding=True,
        ).to(self.device)

        input_length: int = inputs.input_ids.shape[1]

        with torch.no_grad():
            outputs = self.model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                temperature=temperature if temperature > 0 else None,
                top_p=top_p if temperature > 0 else None,
                do_sample=temperature > 0,
                pad_token_id=self.tokenizer.pad_token_id,
                eos_token_id=self.tokenizer.eos_token_id,
            )

        new_tokens = outputs[0][input_length:]
        response_text = self.tokenizer.decode(new_tokens, skip_special_tokens=True).strip()

        prompt_tokens = int(input_length)
        completion_tokens = int(len(new_tokens))

        return {
            "response": response_text,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": prompt_tokens + completion_tokens,
            "latency_ms": int((time.time() - start) * 1000),
        }
