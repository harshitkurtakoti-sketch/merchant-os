import os
import sys
import logging

sys.path.append(os.path.dirname(__file__))

from model import MerchantOSModelManager

logging.basicConfig(level=logging.INFO)

def main():
    print("==================================================")
    print("Testing Merchant OS Model Loader & LoRA Inference")
    print("==================================================")

    manager = MerchantOSModelManager.get_instance()
    print("Loading model and applying LoRA adapter...")
    manager.load_model()
    print(f"Model loaded successfully on {manager.device}!")

    test_queries = [
        "Hi",
        "Show my sales",
        "Which products are running low?"
    ]

    for q in test_queries:
        print(f"\n--- Testing Query: '{q}' ---")
        messages = [
            {
                "role": "system",
                "content": "You are MerchantOS Decision Agent, an intelligent, trusted business co-pilot and advisor for small merchants."
            },
            {
                "role": "user",
                "content": q
            }
        ]
        result = manager.generate(messages, max_new_tokens=150)
        print(f"Response: {result['response']}")
        print(f"Tokens: {result['total_tokens']} (prompt: {result['prompt_tokens']}, completion: {result['completion_tokens']})")
        print(f"Latency: {result['latency_ms']}ms")

    print("\n==================================================")
    print("All test queries executed successfully!")
    print("==================================================")

if __name__ == "__main__":
    main()
