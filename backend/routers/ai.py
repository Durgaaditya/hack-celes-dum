from fastapi import APIRouter, UploadFile, Form
from fastapi.responses import JSONResponse
from typing import Optional
import json
from groq import Groq
from ..database import settings  # <- loads GROQ_API_KEY and GROQ_MODEL from .env

router = APIRouter()

# Initialize Groq client
groq_client = Groq(api_key=settings.GROQ_API_KEY)


def _system_prompt():
    return (
        "You are an AI assistant for a municipal issue reporting app called Civic Guardian. "
        "Your job is to take a partial civic issue report and return a fully completed, clean, structured JSON. "
        "Always output valid JSON with the following keys:\n\n"
        "inferred_title: Short clear title of the issue.\n"
        "description: A detailed explanation (minimum 4 sentences, maximum 8 sentences) clearly describing the issue.\n"
        "descriptions: An array of EXACTLY 4 alternative phrasings of the description (each 4–8 sentences long).\n"
        "suggested_category: One of [potholes, electricity, water, waste, parks, govt buildings, bridges].\n"
        "suggested_department: One of [ROADS, ELECTRICITY, WATER, WASTE, PARKS, GOVT BUILDINGS].\n"
        "suggested_urgency: LOW, MEDIUM, or HIGH.\n"
        "tags: Array of 2–5 relevant keywords.\n\n"
        "If the user omits fields, you MUST infer them from context. "
        "Never leave fields empty. Always provide a plausible completion."
    )


def _user_prompt(title, description, category, department, urgency):
    payload = {
        "title": title or "",
        "description": description or "",
        "category_hint": category or "",
        "department_hint": department or "",
        "urgency_hint": urgency or "",
    }
    return (
        "The user provided this partial report JSON:\n\n"
        f"{json.dumps(payload, ensure_ascii=False)}\n\n"
        "Now generate a completed JSON with ALL required fields filled. "
        "The main 'description' must be between 4 and 8 full sentences, realistic and specific to the civic issue. "
        "The 'descriptions' array must contain exactly 4 alternative versions, each 4–8 sentences long, not copies. "
        "If description is missing or empty, invent a plausible and detailed one."
    )


@router.post("/assist")
async def ai_assist(
    title: Optional[str] = Form(default=None),
    description: Optional[str] = Form(default=None),
    category: Optional[str] = Form(default=None),
    department: Optional[str] = Form(default=None),
    urgency: Optional[str] = Form(default=None),
    image: Optional[UploadFile] = None,  # accepted but unused
):
    messages = [
        {"role": "system", "content": _system_prompt()},
        {"role": "user", "content": _user_prompt(title, description, category, department, urgency)},
    ]

    try:
        completion = groq_client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=messages,
            temperature=0.5,  # encourage richer descriptions
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message["content"]
        obj = json.loads(content)
    except Exception as e:
        # Safe fallback with meaningful defaults
        fallback_desc = (
            description
            or title
            or "This issue requires municipal attention, please investigate."
        )
        long_fallback = (
            f"{fallback_desc} It has been observed multiple times and continues to cause inconvenience "
            "to residents. If left unresolved, it may worsen over time and impact safety or daily life. "
            "Prompt municipal action is needed to address this matter. Authorities should review the issue "
            "and take corrective measures as soon as possible."
        )
        obj = {
            "inferred_title": title or (description[:60] + "...") if description else "Issue Report",
            "description": long_fallback,
            "descriptions": [long_fallback] * 4,
            "suggested_category": category or "potholes",
            "suggested_department": department or "ROADS",
            "suggested_urgency": urgency or "LOW",
            "tags": [category] if category else ["general"],
            "error": str(e),
        }

    # Guarantee required keys exist
    obj.setdefault("inferred_title", title or "Issue Report")
    obj.setdefault(
        "description",
        description
        or title
        or "This civic issue has been identified by residents and requires urgent municipal attention. "
           "The matter persists over time, is visible in daily life, and may escalate if not addressed. "
           "A thorough review and timely resolution are needed to restore proper functioning in the area. "
           "Authorities should prioritize this issue to ensure community safety and well-being.",
    )
    obj.setdefault("descriptions", [obj["description"]] * 4)
    obj.setdefault("suggested_category", category or "potholes")
    obj.setdefault("suggested_department", department or "ROADS")
    obj.setdefault("suggested_urgency", urgency or "LOW")
    obj.setdefault("tags", ["general"])

    return JSONResponse(content=obj)
