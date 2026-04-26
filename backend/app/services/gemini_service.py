import json
import os
from pathlib import Path
from typing import Dict, Any
from ..config import settings


def extract_with_gemini(file_path: str) -> Dict[str, Any]:
    if not settings.GEMINI_API_KEY:
        raise Exception("GEMINI_API_KEY is not configured.")

    from google import genai
    from google.genai import types

    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    # Resolve to absolute path so file reads always work
    abs_path = os.path.abspath(file_path)

    with open(abs_path, "rb") as f:
        file_bytes = f.read()

    ext = Path(abs_path).suffix.lower()
    mime_type = "image/jpeg"
    if ext == ".png":
        mime_type = "image/png"
    elif ext == ".pdf":
        mime_type = "application/pdf"

    prompt = (
        'Extract the following fields from this identity document and return ONLY valid JSON '
        'with no markdown formatting or extra text: '
        '{"name": "...", "dob": "...", "address": "...", "city": "..."}. '
        'Use exactly these 4 keys. If a field is not found, use null. '
        'For dob use format DD/MM/YYYY if possible.'
    )

    # Try gemini-2.5-flash first (avoids quota issues on 2.0-flash)
    for model_name in ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=[
                    types.Part.from_bytes(data=file_bytes, mime_type=mime_type),
                    prompt,
                ],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                )
            )
            print(f"[Gemini] Used model: {model_name}")
            break
        except Exception as e:
            print(f"[Gemini] Model {model_name} failed: {e}")
            response = None
            continue

    if response is None:
        raise Exception("All Gemini models failed.")

    text = response.text.strip()
    print(f"[Gemini] Raw response: {text[:300]}")

    # Strip markdown code fences if present
    if "```" in text:
        parts = text.split("```")
        for part in parts:
            part = part.strip()
            if part.startswith("json"):
                part = part[4:].strip()
            try:
                parsed = json.loads(part)
                return parsed
            except Exception:
                continue
    
    try:
        parsed = json.loads(text)
        return parsed
    except json.JSONDecodeError as e:
        print(f"[Gemini] Failed to parse JSON response: {e}\nResponse was: {text}")
        raise
