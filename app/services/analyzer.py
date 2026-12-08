import json, re, ssl, urllib.request, certifi
from app.core.config import settings

def extract_observations(text: str) -> list[dict]:
    obs = []
    pat = re.compile(
        r"(?P<name>[A-Za-z][A-Za-z0-9 ()/%._-]{1,45}?)\s{1,}(?P<value>-?\d+(?:\.\d+)?)\s*(?P<unit>mg/dL|g/dL|mmol/L|mIU/L|IU/L|%|10\^\d+/[uµ]?L|[A-Za-z/µ]+)?\s*(?:\((?P<range>[^)]+)\))?",
        re.I,
    )
    for m in pat.finditer(text):
        n = m.group("name").strip(" :-")
        if len(n) >= 2 and n.lower() not in {"page", "date", "patient", "result"}:
            obs.append({
                "test_name": n,
                "value": m.group("value"),
                "unit": (m.group("unit") or "").strip(),
                "printed_reference_range": (m.group("range") or "").strip() or None,
                "status": "uncertain",
                "note": "Verify this extracted value and its reference range against the original report.",
            })
        if len(obs) >= 60:
            break
    return obs

def _call_gemini(prompt: str) -> str:
    key = settings.gemini_api_key.strip()
    primary = (settings.gemini_model.strip() or "gemini-3.5-flash-lite").removeprefix("models/")
    models = list(dict.fromkeys([primary, "gemini-3.5-flash-lite", "gemini-3.5-flash"]))
    ctx = ssl.create_default_context(cafile=certifi.where())
    payload = json.dumps({"contents": [{"role": "user", "parts": [{"text": prompt}]}]}).encode("utf-8")
    headers = {"Content-Type": "application/json", "x-goog-api-key": key}
    last_err = None
    for m in models:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"
            req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=30, context=ctx) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            parts = data["candidates"][0]["content"]["parts"]
            return "".join(p.get("text", "") for p in parts if "text" in p)
        except Exception as e:
            last_err = e
    raise last_err

def analyze(text: str) -> dict:
    facts = extract_observations(text)
    if not settings.gemini_api_key:
        return {"mode": "extraction_only", "summary": "API key missing.", "observations": facts, "important_observations": [], "doctor_questions": [], "disclaimer": "Educational information only."}
    try:
        prompt = (
            "You are an educational medical-report explainer, not a clinician. Use only the report text below. "
            "Return valid JSON with keys summary (plain English), explanations (array of objects with test_name and explanation), "
            "important_observations (array), doctor_questions (array). Do not diagnose or infer missing values.\nREPORT TEXT:\n"
            + text[:18000]
        )
        raw = re.sub(r"^```(?:json)?|```$", "", _call_gemini(prompt).strip()).strip()
        gen = json.loads(raw)
        return {
            "mode": "gemini",
            "summary": gen.get("summary", "No summary returned."),
            "observations": facts,
            "explanations": gen.get("explanations", []),
            "important_observations": gen.get("important_observations", []),
            "doctor_questions": gen.get("doctor_questions", []),
            "disclaimer": "Educational information only; not a diagnosis or treatment recommendation.",
        }
    except Exception as exc:
        return {
            "mode": "ai_error",
            "summary": "The report was extracted, but AI explanation could not be completed. Check backend configuration and logs.",
            "observations": facts,
            "important_observations": [],
            "doctor_questions": [],
            "error": str(exc)[:240],
            "disclaimer": "Educational information only; not a diagnosis or treatment recommendation.",
        }